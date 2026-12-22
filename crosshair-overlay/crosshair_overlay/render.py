"""Отрисовка прицела. Используется оверлеем, предпросмотром и миниатюрами."""

from __future__ import annotations

import math
import os
from dataclasses import dataclass
from functools import lru_cache

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import (QColor, QImage, QImageReader, QPainter, QPainterPath,
                           QPainterPathStroker, QPen, QTransform)

from . import drawing

GLOW_STEPS = 8


@dataclass(frozen=True)
class Frame:
    """Состояние прицела в момент времени."""

    time: float = 0.0     # секунды с начала анимации
    spread: float = 0.0   # 0..1, расхождение при стрельбе
    ads: bool = False     # удерживается прицеливание


class _Metrics:
    """Масштабирование и привязка размеров к пикселям.

    Окно оверлея имеет четный размер, его центр лежит на границе пикселей.
    Линия нечетной толщины там размывается, поэтому для нечетной базовой толщины
    центр сдвигается на половину пикселя, а остальные размеры получают ту же четность.
    """

    def __init__(self, ch: dict):
        self.k = ch["scale"] / 100
        self.snap = ch["pixel_snap"]
        self.odd = 0
        if self.snap and ch["draw_on"]:
            # Рисунок задает четность сам: его центр выбран явно.
            self.odd = self._round(self.k) % 2 if ch["draw_center"] == "pixel" else 0
        elif self.snap:
            for on, key in (("rays_on", "rays_thickness"), ("dot_on", "dot_size"),
                            ("outer_on", "outer_thickness"), ("ring_on", None)):
                if ch[on]:
                    if key:
                        self.odd = self._round(ch[key] * self.k) % 2
                    break

    @staticmethod
    def _round(v: float) -> int:
        return max(1, math.floor(v + 0.5))

    def across(self, v: float) -> float:
        """Размер, симметричный относительно центра."""
        v *= self.k
        if not self.snap:
            return v
        r = self._round(v)
        return r if r % 2 == self.odd else r + 1

    def size(self, v: float) -> float:
        """Длина, не связанная с центром; ноль остается нулем."""
        v *= self.k
        return self._round(v) if self.snap and v > 0 else v

    def away(self, v: float) -> float:
        """Расстояние от центра."""
        v *= self.k
        return math.floor(v + 0.5) + self.odd / 2 if self.snap else v

    def edge(self, v: float) -> float:
        """Граница клетки рисунка."""
        v *= self.k
        return math.floor(v - self.odd / 2 + 0.5) + self.odd / 2 if self.snap else v

    @property
    def shift(self) -> float:
        return self.odd / 2


def _rays(m: _Metrics, ch: dict, name: str, spread: float) -> QPainterPath:
    path = QPainterPath()
    count = ch[f"{name}_count"]
    width = m.across(ch[f"{name}_thickness"])
    gap = m.away(ch[f"{name}_gap"] + spread)
    shape = ch[f"{name}_shape"]
    hidden = set()
    if name == "rays":
        hidden = {a for a, k in ((0, "hide_top"), (90, "hide_right"),
                                 (180, "hide_bottom"), (270, "hide_left")) if ch[k]}
    for i in range(count):
        angle = 360 * i / count
        if angle in hidden:
            continue
        share = ch[f"{name}_alt"] / 100 if i % 2 else 1
        length = m.size(ch[f"{name}_length"] * share)
        if length <= 0:
            continue
        near, far, half = -gap, -(gap + length), width / 2
        ray = QPainterPath()
        if shape == "round":
            r = min(half, length / 2)
            ray.addRoundedRect(QRectF(-half, far, width, length), r, r)
        elif shape == "rect":
            ray.addRect(QRectF(-half, far, width, length))
        else:
            tip, base = (near, far) if shape == "taper" else (far, near)
            ray.moveTo(0, tip)
            ray.lineTo(half, base)
            ray.lineTo(-half, base)
            ray.closeSubpath()
        path.addPath(QTransform().rotate(angle + ch[f"{name}_rotation"]).map(ray))
    path.setFillRule(Qt.FillRule.WindingFill)
    # Лучи без отступа перекрываются в центре: объединение дает единый контур.
    return path.simplified()


def _polygon(sides: int, radius: float, start: float) -> list[QPointF]:
    return [QPointF(radius * math.sin(math.radians(start + 360 * i / sides)),
                    -radius * math.cos(math.radians(start + 360 * i / sides)))
            for i in range(sides)]


def _stroke(path: QPainterPath, width: float) -> QPainterPath:
    s = QPainterPathStroker()
    s.setWidth(width)
    s.setCapStyle(Qt.PenCapStyle.FlatCap)
    s.setJoinStyle(Qt.PenJoinStyle.MiterJoin)
    s.setMiterLimit(4)
    return s.createStroke(path).simplified()


def _dot(m: _Metrics, ch: dict) -> QPainterPath:
    path = QPainterPath()
    size = m.across(ch["dot_size"])
    half = size / 2
    shape = ch["dot_shape"]
    if shape == "circle":
        path.addEllipse(QPointF(0, 0), half, half)
    elif shape == "square":
        path.addRect(QRectF(-half, -half, size, size))
    elif shape in ("diamond", "triangle"):
        path.addPolygon(_polygon(4 if shape == "diamond" else 3, half, 0))
        path.closeSubpath()
    elif shape == "cross":
        w = min(m.across(ch["dot_stroke"]), size)
        path.addRect(QRectF(-w / 2, -half, w, size))
        path.addRect(QRectF(-half, -w / 2, size, w))
        path.setFillRule(Qt.FillRule.WindingFill)
        path = path.simplified()
    else:  # шеврон: вершина указывает точно в центр
        w = m.size(ch["dot_stroke"])
        path.addPolygon([QPointF(0, 0), QPointF(half, half), QPointF(half, half + w * 1.4),
                         QPointF(0, w * 1.4), QPointF(-half, half + w * 1.4),
                         QPointF(-half, half)])
        path.closeSubpath()
    return QTransform().rotate(ch["dot_rotation"]).map(path)


def _ring(m: _Metrics, ch: dict, spread: float) -> QPainterPath:
    width = m.size(ch["ring_thickness"])
    radius = (ch["ring_radius"] + spread) * m.k
    if m.snap:
        radius = m.across((2 * radius + width) / m.k) / 2 - width / 2
    radius = max(radius, width / 2)
    fill = ch["ring_fill"] / 100
    shape = ch["ring_shape"]
    path = QPainterPath()
    if shape == "circle":
        box = QRectF(-radius, -radius, 2 * radius, 2 * radius)
        if fill >= 1:
            path.addEllipse(box)
        else:
            step = 360 / ch["ring_segments"]
            for i in range(ch["ring_segments"]):
                start = 90 - i * step + step * fill / 2
                path.arcMoveTo(box, start)
                path.arcTo(box, start, -step * fill)
    else:
        sides, start = {"triangle": (3, 0), "square": (4, 45),
                        "diamond": (4, 0), "hexagon": (6, 0)}[shape]
        if shape == "square":
            radius *= math.sqrt(2)  # радиус квадрата — половина его стороны
        pts = _polygon(sides, radius, start)
        if fill >= 1:
            path.addPolygon(pts)
            path.closeSubpath()
        else:
            for i, corner in enumerate(pts):
                before, after = pts[i - 1], pts[(i + 1) % sides]
                path.moveTo(corner + (before - corner) * (fill / 2))
                path.lineTo(corner)
                path.lineTo(corner + (after - corner) * (fill / 2))
    return QTransform().rotate(ch["ring_rotation"]).map(_stroke(path, width))


def _ticks(m: _Metrics, ch: dict) -> QPainterPath:
    path = QPainterPath()
    thickness = m.size(ch["ticks_thickness"])
    for i in range(ch["ticks_count"]):
        width = m.across(ch["ticks_width"] * (ch["ticks_shrink"] / 100) ** i)
        top = m.away(ch["ticks_spacing"] * (i + 1)) - (0 if m.snap else thickness / 2)
        path.addRect(QRectF(-width / 2, top, width, thickness))
    path.setFillRule(Qt.FillRule.WindingFill)
    return path


@lru_cache(maxsize=64)
def _contours(cells: str) -> tuple[list, ...]:
    painted = drawing.parse(cells)
    return tuple(drawing.contours(c for c, tone in painted.items() if tone == color)
                 for color in drawing.COLORS)


def _drawing(m: _Metrics, ch: dict) -> list[QPainterPath]:
    """Фигуры рисунка по одной на цвет."""
    start = 0.5 if ch["draw_center"] == "pixel" else 0
    paths = []
    for loops in _contours(ch["draw_cells"]):
        path = QPainterPath()
        for loop in loops:
            path.addPolygon([QPointF(m.edge(x - start), m.edge(y - start)) for x, y in loop])
            path.closeSubpath()
        paths.append(path)
    return paths


def _layers(ch: dict, m: _Metrics, frame: Frame) -> list[tuple[QPainterPath, str, float]]:
    spread = ch["fire_spread"] * frame.spread if ch["fire_on"] else 0
    only_dot = frame.ads and ch["ads"] == "dot"
    out = []

    def add(name, path):
        if not path.isEmpty():
            out.append((path, ch[f"{name}_color"], ch[f"{name}_opacity"] / 100))

    if not only_dot:
        if ch["ticks_on"]:
            add("ticks", _ticks(m, ch))
        if ch["ring_on"]:
            add("ring", _ring(m, ch, spread))
        if ch["outer_on"]:
            add("outer", _rays(m, ch, "outer", spread))
        if ch["rays_on"]:
            add("rays", _rays(m, ch, "rays", spread))
    if ch["dot_on"]:
        add("dot", _dot(m, ch))
    if ch["draw_on"] and not only_dot:
        tones = ("", ch["draw_c1"], ch["draw_c2"], ch["draw_c3"])
        out += [(path, tone, ch["draw_opacity"] / 100)
                for path, tone in zip(_drawing(m, ch), tones) if not path.isEmpty()]
    return out


@lru_cache(maxsize=16)
def _read_image(path: str, _mtime: int) -> QImage:
    reader = QImageReader(path)
    reader.setAutoTransform(True)
    return reader.read()


def load_image(path: str) -> QImage:
    """Изображение с диска; пустое, если файл недоступен или не распознан."""
    try:
        return _read_image(path, os.stat(path).st_mtime_ns)
    except (OSError, ValueError):
        return QImage()


def _image_rect(ch: dict, image: QImage) -> QRectF:
    side = ch["image_size"] * ch["scale"] / 100
    k = side / max(image.width(), image.height(), 1)
    w, h = image.width() * k, image.height() * k
    return QRectF(-w / 2, -h / 2, w, h)


def extent(ch: dict) -> int:
    """Полуразмер области, вмещающей прицел при любой фазе анимации."""
    m = _Metrics(ch)
    boxes = [p.boundingRect() for p, _, _ in _layers(ch, m, Frame(spread=1))]
    if ch["image_on"]:
        boxes.append(_image_rect(ch, load_image(ch["image_path"])))
    radius = max((math.hypot(max(abs(b.left()), abs(b.right())),
                             max(abs(b.top()), abs(b.bottom()))) for b in boxes), default=0)
    margin = 2.0
    if ch["outline_on"]:
        margin += 2 * ch["outline_size"] * m.k
    if ch["glow_on"]:
        margin += ch["glow_size"] * m.k
    radius += margin
    if ch["anim"] == "pulse":
        radius *= 1 + ch["anim_amount"] / 100
    return math.ceil(radius) + 1


def _with_alpha(color: QColor, alpha: float) -> QColor:
    c = QColor(color)
    c.setAlphaF(min(max(alpha, 0.0), 1.0))
    return c


def draw(p: QPainter, ch: dict, frame: Frame = Frame()) -> None:
    """Нарисовать прицел с центром в начале координат рисовальщика."""
    if frame.ads and ch["ads"] == "hide":
        return
    m = _Metrics(ch)
    wave = math.sin(2 * math.pi * ch["anim_speed"] * frame.time)
    main = QColor(ch["color"])
    opacity = ch["opacity"] / 100
    turn = ch["rotation"]
    zoom = 1.0
    hue = None
    if ch["anim"] == "pulse":
        zoom = 1 + ch["anim_amount"] / 100 * wave
    elif ch["anim"] == "spin":
        turn += 360 * ch["anim_speed"] * frame.time
    elif ch["anim"] == "fade":
        opacity *= 1 - ch["anim_amount"] / 100 * (1 - wave) / 2
    elif ch["anim"] == "rainbow":
        hue = (max(main.hueF(), 0) + ch["anim_speed"] * frame.time) % 1
        main = QColor.fromHsvF(hue, 1, 1)

    p.save()
    p.setRenderHint(QPainter.RenderHint.Antialiasing, ch["antialias"])
    p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform, ch["antialias"])
    p.translate(m.shift, m.shift)
    p.rotate(turn)
    p.scale(zoom, zoom)

    if ch["image_on"] and not (frame.ads and ch["ads"] == "dot"):
        image = load_image(ch["image_path"])
        if not image.isNull():
            p.setOpacity(opacity * ch["image_opacity"] / 100)
            p.drawImage(_image_rect(ch, image), image)
            p.setOpacity(1)

    firing = ch["fire_on"] and frame.spread > 0 and ch["fire_color"]
    layers = []
    for path, own, alpha in _layers(ch, m, frame):
        color = QColor(ch["fire_color"] if firing else own) if firing or own else main
        layers.append((path, color, alpha * opacity))

    if ch["glow_on"]:
        # Вложенные обводки суммируются: чем ближе к линии, тем плотнее.
        size = ch["glow_size"] * m.k
        for path, color, alpha in layers:
            tint = QColor(ch["glow_color"]) if ch["glow_color"] else color
            step = 1 - (1 - 0.95 * alpha * ch["glow_opacity"] / 100) ** (1 / GLOW_STEPS)
            p.setBrush(Qt.BrushStyle.NoBrush)
            for i in range(GLOW_STEPS):
                p.setPen(QPen(_with_alpha(tint, step), 2 * size * (i + 1) / GLOW_STEPS,
                              Qt.PenStyle.SolidLine, Qt.PenCapStyle.RoundCap,
                              Qt.PenJoinStyle.RoundJoin))
                p.drawPath(path)

    p.setPen(Qt.PenStyle.NoPen)
    if ch["outline_on"]:
        size = m.size(ch["outline_size"])
        for path, _, alpha in layers:
            # Контур вырезается по фигуре, чтобы не просвечивать сквозь нее.
            edge = _stroke(path, 2 * size).united(path).subtracted(path)
            p.fillPath(edge, _with_alpha(QColor(ch["outline_color"]),
                                         alpha * ch["outline_opacity"] / 100))
    for path, color, alpha in layers:
        p.fillPath(path, _with_alpha(color, alpha))
    p.restore()


def is_animated(ch: dict) -> bool:
    return ch["anim"] != "none"


def is_live(ch: dict) -> bool:
    """Меняется ли прицел со временем или от кнопок мыши."""
    return is_animated(ch) or ch["fire_on"] or ch["ads"] != "none"


def center_shift(ch: dict) -> float:
    """Смещение центра прицела от границы пикселей: 0 или 0.5."""
    return _Metrics(ch).shift


def cell_at(ch: dict, x: int, y: int) -> tuple[int, int]:
    """Клетка рисунка под пикселем экрана; координаты пикселя — от центра окна."""
    m = _Metrics(ch)
    back = QTransform().rotate(-ch["rotation"])
    p = back.map(QPointF(x + 0.5 - m.shift, y + 0.5 - m.shift)) / m.k
    start = 0.5 if ch["draw_center"] == "pixel" else 0
    return math.floor(p.x() + start + 1e-6), math.floor(p.y() + start + 1e-6)
