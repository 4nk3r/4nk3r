"""Преобразование картинки в прицел: удаление фона, кадрирование, перевод в клетки."""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import dataclass

from PySide6.QtCore import QRect, QSize, Qt
from PySide6.QtGui import QImage, QImageReader, QPainter

from . import drawing, model

SURVEY = 192       # сторона уменьшенной копии для поиска фона и границ
SAMPLES = 3        # отсчетов на клетку по каждой оси
MAX_SOURCE = 8192
MAX_PICTURE = 384  # сторона сохраняемой картинки
FARTHEST = 441     # расстояние между черным и белым
RGB = tuple[float, float, float]


@dataclass(frozen=True)
class Options:
    size: int = 32               # наибольшая сторона прицела в пикселях
    tolerance: int = 22          # какие цвета считать фоном, % наибольшего различия
    centering: str = "content"   # content | image
    symmetry: str = "none"
    outline: bool = True


class Source:
    """Загруженная картинка вместе с найденным фоном."""

    def __init__(self, image: QImage) -> None:
        if image.isNull():
            raise ValueError("Картинка не прочитана.")
        self.image = image.convertToFormat(QImage.Format.Format_RGBA8888)
        self.small = self._scaled(self.image, SURVEY)
        pixels = _pixels(self.small)
        clear = sum(p[3] < 128 for p in pixels)
        self.has_alpha = clear > len(pixels) * 0.02
        self.background = [] if self.has_alpha else _background(self.small, pixels)

    @staticmethod
    def _scaled(image: QImage, side: int) -> QImage:
        if max(image.width(), image.height()) <= side:
            return image
        return image.scaled(side, side, Qt.AspectRatioMode.KeepAspectRatio,
                            Qt.TransformationMode.SmoothTransformation)

    def opacity(self, p: tuple[int, int, int, int], tolerance: int) -> float:
        """0 — фон, 1 — прицел; между ними узкий переход на границе."""
        if self.has_alpha:
            return p[3] / 255
        limit = tolerance / 100 * FARTHEST
        return min(max((self.distance(p)[0] - limit) / 40 + 0.5, 0.0), 1.0) * p[3] / 255

    def distance(self, p: tuple) -> tuple[float, RGB]:
        """Отличие от ближайшего цвета фона и сам этот цвет."""
        return min((math.dist(p[:3], b), b) for b in self.background)

    def region(self, options: Options) -> tuple[float, float, float, float]:
        """Область прицела в долях картинки: левый, верхний, правый, нижний край."""
        w, h = self.small.width(), self.small.height()
        inside = [divmod(i, w) for i, p in enumerate(_pixels(self.small))
                  if self.opacity(p, options.tolerance) >= 0.5]
        if not inside:
            raise ValueError("Прицел не отделяется от фона. Измените чувствительность.")
        top, bottom = min(y for y, _ in inside) / h, (max(y for y, _ in inside) + 1) / h
        left, right = min(x for _, x in inside) / w, (max(x for _, x in inside) + 1) / w
        if options.centering == "image":
            dx, dy = max(0.5 - left, right - 0.5), max(0.5 - top, bottom - 0.5)
            left, right, top, bottom = 0.5 - dx, 0.5 + dx, 0.5 - dy, 0.5 + dy
        return left, top, right, bottom

    def crop(self, options: Options) -> QImage:
        left, top, right, bottom = self.region(options)
        w, h = self.image.width(), self.image.height()
        x, y = round(left * w), round(top * h)
        return self.image.copy(QRect(x, y, max(1, round(right * w) - x),
                                     max(1, round(bottom * h) - y)))


def read_file(path: str) -> QImage:
    reader = QImageReader(path)
    reader.setAutoTransform(True)
    size = reader.size()
    if size.isValid() and max(size.width(), size.height()) > MAX_SOURCE:
        raise ValueError(f"Картинка больше {MAX_SOURCE} px по стороне.")
    image = reader.read()
    if image.isNull():
        raise ValueError("Файл не удалось прочитать как картинку.")
    return image


def _pixels(image: QImage) -> list[tuple[int, int, int, int]]:
    data = bytes(image.constBits())
    stride, row = image.bytesPerLine(), image.width() * 4
    return [tuple(data[i:i + 4]) for y in range(image.height())
            for i in range(y * stride, y * stride + row, 4)]


def _background(image: QImage, pixels: list) -> list[RGB]:
    """Цвета фона по краю картинки. Их бывает два: нарисованная «шахматка» прозрачности."""
    w, h = image.width(), image.height()
    edge = [p for i, p in enumerate(pixels)
            if i % w in (0, w - 1) or i // w in (0, h - 1)]
    groups = Counter(tuple(v // 24 for v in p[:3]) for p in edge)
    chosen = [g for g, n in groups.most_common(3) if n >= len(edge) * 0.15]
    chosen = chosen or [groups.most_common(1)[0][0]]
    out = []
    for g in chosen:
        members = [p[:3] for p in edge if tuple(v // 24 for v in p[:3]) == g]
        out.append(tuple(sum(c) / len(members) for c in zip(*members)))
    return out


def _palette(colors: list[RGB], background: list[RGB]) -> list[RGB]:
    """До четырех различимых цветов, от частого к редкому."""
    counts = Counter(tuple(int(v) // 16 * 16 + 8 for v in c) for c in colors)
    centers: list[RGB] = []
    for c, _ in counts.most_common():
        if len(centers) < len(drawing.COLORS) and all(math.dist(c, o) > 90 for o in centers):
            centers.append(c)
    for _ in range(4):
        groups: list[list[RGB]] = [[] for _ in centers]
        for c in colors:
            groups[_nearest(c, centers)].append(c)
        centers = [tuple(sum(v) / len(g) for v in zip(*g)) if g else o
                   for g, o in zip(groups, centers)]
    sizes = Counter(_nearest(c, centers) for c in colors)
    # Редкий цвет между двумя частыми или между частым и фоном — след сглаживания на стыке.
    ranked = [(centers[i], n) for i, n in sizes.most_common()]
    centers = []
    for c, n in ranked:
        others = centers + background
        if n >= len(colors) * 0.15 or not any(_between(c, a, b) for a in centers
                                              for b in others if a is not b):
            centers.append(c)
    sizes = Counter(_nearest(c, centers) for c in colors)
    order = sorted(range(len(centers)), key=lambda i: -sizes[i])
    # Темный цвет обычно обводка: основным становится самый частый из остальных.
    order.sort(key=lambda i: max(centers[i]) < 70)
    return [centers[i] for i in order if sizes[i]]


def _between(c: RGB, a: RGB, b: RGB) -> bool:
    length = math.dist(a, b)
    t = sum((v - p) * (q - p) for v, p, q in zip(c, a, b)) / length ** 2 if length else 0
    return 0.15 < t < 0.85 and math.dist(c, [p + t * (q - p) for p, q in zip(a, b)]) < 45


def _nearest(color: RGB, centers: list[RGB]) -> int:
    return min(range(len(centers)), key=lambda i: math.dist(color, centers[i]))


def _hex(color: RGB) -> str:
    return "#%02x%02x%02x" % tuple(min(max(round(v), 0), 255) for v in color)


def native_size(source: Source, options: Options = Options()) -> int:
    """Собственный размер маленькой картинки: пиксельную графику незачем масштабировать."""
    crop = source.crop(options)
    side = max(crop.width(), crop.height())
    return side if 5 <= side <= drawing.GRID - 1 else Options.size


def to_pixels(source: Source, options: Options) -> dict:
    """Прицел с рисунком по клеткам."""
    crop = source.crop(options)
    size = min(max(options.size, 3), drawing.GRID)
    k = size / max(crop.width(), crop.height())

    def side(v: int) -> int:
        n = max(1, round(v * k))
        return n if n % 2 == size % 2 else n + 1 if n < size else n - 1

    w, h = side(crop.width()), side(crop.height())
    target = QSize(w * SAMPLES, h * SAMPLES)
    shrinking = crop.width() > target.width() or crop.height() > target.height()
    fine = crop.scaled(target, Qt.AspectRatioMode.IgnoreAspectRatio,
                       Qt.TransformationMode.SmoothTransformation if shrinking
                       else Qt.TransformationMode.FastTransformation)
    pixels = _pixels(fine.convertToFormat(QImage.Format.Format_RGBA8888))
    colors: dict[drawing.Cell, RGB] = {}
    for y in range(h):
        for x in range(w):
            block = [pixels[(y * SAMPLES + j) * w * SAMPLES + x * SAMPLES + i]
                     for j in range(SAMPLES) for i in range(SAMPLES)]
            weights = [source.opacity(p, options.tolerance) for p in block]
            total = sum(weights)
            if total >= len(block) * 0.45:
                # Цвет берется по самым непохожим на фон отсчетам: остальные с ним смешаны.
                strength = [p[3] if source.has_alpha else source.distance(p)[0] for p in block]
                best = [p for p, s in zip(block, strength) if s >= 0.85 * max(strength)]
                colors[(x - w // 2, y - h // 2)] = tuple(
                    sum(p[c] for p in best) / len(best) for c in range(3))
    if not colors:
        raise ValueError("Линии слишком тонкие для этого размера. Увеличьте размер.")
    palette = _palette(list(colors.values()), source.background)
    pixel = size % 2 == 1
    painted = {c: str(_nearest(rgb, palette)) for c, rgb in colors.items()}
    painted = symmetrize(painted, options.symmetry, pixel)
    tones = dict(zip(("color", "draw_c1", "draw_c2", "draw_c3"), map(_hex, palette)))
    return model.make(rays_on=False, draw_on=True, draw_cells=drawing.pack(painted),
                      draw_center="pixel" if pixel else "gap", outline_on=options.outline,
                      **tones)


def symmetrize(painted: dict, symmetry: str, pixel: bool) -> dict:
    """Сделать рисунок симметричным: спорные клетки решает большинство отражений."""
    if symmetry == "none":
        return painted
    out, done = {}, set()
    for cell in painted:
        if cell in done:
            continue
        orbit = drawing.mirror([cell], symmetry, pixel)
        done |= orbit
        tones = [painted[c] for c in orbit if c in painted]
        if 2 * len(tones) >= len(orbit):
            out |= dict.fromkeys(orbit, Counter(tones).most_common(1)[0][0])
    return out


def _matte(source: Source, image: QImage, tolerance: int) -> QImage:
    """Сделать фон прозрачным. На границе из цвета вычитается фон, иначе останется кайма."""
    w, h, reach = image.width(), image.height(), 2
    pixels = _pixels(image)
    limit = tolerance / 100 * FARTHEST
    far = [source.distance(p) for p in pixels]

    # Строки масок — целые числа: расширение области сводится к сдвигам.
    everything = (1 << w) - 1
    figure = [sum(1 << x for x in range(w) if far[y * w + x][0] > limit) for y in range(h)]

    def spread(rows: list[int]) -> list[int]:
        wide = []
        for row in rows:
            for _ in range(reach):
                row |= (row << 1 | row >> 1) & everything
            wide.append(row)
        out = []
        for y in range(h):
            joined = 0
            for row in wide[max(y - reach, 0):y + reach + 1]:
                joined |= row
            out.append(joined)
        return out

    near_figure = spread(figure)
    near_ground = spread([~row & everything for row in figure])
    data = bytearray()
    for y in range(h):
        border = near_figure[y] & near_ground[y]
        for x in range(w):
            i = y * w + x
            p, inside = pixels[i], figure[y] >> x & 1
            color, alpha = p[:3], float(inside)
            if border >> x & 1:
                ground = far[i][1]
                pure = max((j * w + k for j in range(max(y - reach, 0), min(y + reach + 1, h))
                            for k in range(max(x - reach, 0), min(x + reach + 1, w))),
                           key=lambda n: far[n][0])
                pure = pixels[pure][:3]
                length = math.dist(pure, ground)
                t = sum((v - g) * (f - g) for v, g, f in zip(p, ground, pure)) / length ** 2
                t = min(max(t, 0.0), 1.0)
                if math.dist(color, [g + t * (f - g) for g, f in zip(ground, pure)]) < 45:
                    color, alpha = pure, t if t > 0.06 else 0.0
            data += bytes((*color, round(255 * alpha)))
    return QImage(bytes(data), w, h, w * 4, QImage.Format.Format_RGBA8888).copy()


def to_picture(source: Source, options: Options) -> tuple[QImage, dict]:
    """Картинка с прозрачным фоном и прицел, который ее показывает; путь задает вызывающий."""
    crop = source.crop(options)
    size = options.size + options.size % 2
    side = min(2 * size, MAX_PICTURE)  # запас вдвое: уменьшение при показе сглаживает края
    if max(crop.width(), crop.height()) > side:
        crop = crop.scaled(side, side, Qt.AspectRatioMode.KeepAspectRatio,
                           Qt.TransformationMode.SmoothTransformation)
    crop = crop.convertToFormat(QImage.Format.Format_RGBA8888)
    if not source.has_alpha:
        crop = _matte(source, crop, options.tolerance)
    square = max(crop.width(), crop.height())
    image = QImage(square, square, QImage.Format.Format_ARGB32_Premultiplied)
    image.fill(0)
    p = QPainter(image)
    p.drawImage((square - crop.width()) // 2, (square - crop.height()) // 2, crop)
    p.end()
    return image, model.make(rays_on=False, image_on=True, image_size=size)
