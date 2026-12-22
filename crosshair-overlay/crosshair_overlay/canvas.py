"""Холст конструктора: разметка, рисование по клеткам, масштаб и сдвиг."""

from __future__ import annotations

import math

from PySide6.QtCore import QLineF, QPointF, QRect, QRectF, Qt, Signal
from PySide6.QtGui import QColor, QFont, QFontMetrics, QPainter, QPen, QPolygonF, QTransform
from PySide6.QtWidgets import QFrame, QHBoxLayout, QSizePolicy, QWidget

from . import drawing, model, render, theme
from .scenes import scene
from .widgets import button, label, render_image

ZOOMS = (1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32)
RULER = 24
MARKS = (("grid", "Сетка"), ("axes", "Оси"), ("rings", "Кольца"), ("diagonals", "Диагонали"),
         ("rulers", "Линейки"))
TOOLS = (("brush", "Кисть", "B"), ("eraser", "Ластик", "E"), ("line", "Линия", "L"),
         ("box", "Рамка", "R"), ("ellipse", "Эллипс", "O"), ("fill", "Заливка", "F"))


class Canvas(QWidget):
    drawn = Signal(str)      # завершено действие, передаются новые клетки

    def __init__(self) -> None:
        super().__init__()
        self.setMinimumSize(320, 280)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)
        self.setMouseTracking(True)
        self.setCursor(Qt.CursorShape.CrossCursor)
        self.ch = model.make()
        self.tool, self.tone, self.symmetry = "brush", "0", "none"
        self.marks = {"grid", "axes", "rings", "rulers"}
        self.backdrop = "dark"
        self.zoom = 10
        self.pan = QPointF(0, 0)
        self.hover: QPointF | None = None
        self.stroke: dict | None = None  # {start, last, base, work, erase}
        self.pan_from: tuple[QPointF, QPointF] | None = None
        self._image = None

        self.controls = QFrame(self)
        self.controls.setObjectName("panel")
        self.controls.setCursor(Qt.CursorShape.ArrowCursor)
        row = QHBoxLayout(self.controls)
        row.setContentsMargins(4, 4, 4, 4)
        row.setSpacing(2)
        row.addWidget(button("", lambda: self.step_zoom(-1), "minus", "icon", "Отдалить"))
        self.zoom_note = label(f"{self.zoom}x")
        self.zoom_note.setFixedWidth(34)
        self.zoom_note.setAlignment(Qt.AlignmentFlag.AlignCenter)
        row.addWidget(self.zoom_note)
        row.addWidget(button("", lambda: self.step_zoom(1), "plus", "icon", "Приблизить"))
        row.addWidget(button("", self.recenter, "center", "icon",
                             "Вернуть центр. Сдвиг холста: средняя кнопка мыши."))

    # --- содержимое ---

    def set_crosshair(self, ch: dict) -> None:
        self.ch = dict(ch)
        self._image = None
        self.update()

    @property
    def pixel_center(self) -> bool:
        return self.ch["draw_center"] == "pixel"

    def _working(self) -> dict:
        """Прицел с учетом незавершенного действия."""
        if self.stroke is None:
            return self.ch
        return self.ch | {"draw_on": True, "draw_cells": drawing.pack(self.stroke["work"])}

    def _target(self) -> dict:
        """Прицел, каким он станет при рисовании: включение слоя меняет сетку клеток."""
        return self.ch | {"draw_on": True}

    # --- координаты; единица — физический пиксель экрана ---

    def _origin(self) -> QPointF:
        ratio = self.devicePixelRatioF()
        inset = RULER if "rulers" in self.marks else 0
        return QPointF(round((self.width() + inset) * ratio / 2 + self.pan.x()),
                       round((self.height() + inset) * ratio / 2 + self.pan.y()))

    def screen_pixel(self, pos: QPointF) -> tuple[int, int]:
        """Пиксель экрана относительно центра окна прицела."""
        o = self._origin()
        ratio = self.devicePixelRatioF()
        return (math.floor((pos.x() * ratio - o.x()) / self.zoom),
                math.floor((pos.y() * ratio - o.y()) / self.zoom))

    def cell(self, pos: QPointF) -> tuple[int, int]:
        return render.cell_at(self._target(), *self.screen_pixel(pos))

    def set_zoom(self, zoom: int, pivot: QPointF | None = None) -> None:
        if zoom == self.zoom:
            return
        if pivot is not None:
            # Точка под курсором остается на месте.
            o = self._origin()
            at = pivot * self.devicePixelRatioF()
            self.pan += (at - o) * (1 - zoom / self.zoom)
        else:
            self.pan *= zoom / self.zoom
        self.zoom = zoom
        self._limit_pan()
        self.zoom_note.setText(f"{zoom}x")
        self.update()

    def step_zoom(self, step: int, pivot: QPointF | None = None) -> None:
        i = min(max(ZOOMS.index(self.zoom) + step, 0), len(ZOOMS) - 1)
        self.set_zoom(ZOOMS[i], pivot)

    def recenter(self) -> None:
        self.pan = QPointF(0, 0)
        self.update()

    def _limit_pan(self) -> None:
        reach = max(render.extent(self.ch), drawing.HALF * self.ch["scale"] / 100) * self.zoom
        self.pan = QPointF(min(max(self.pan.x(), -reach), reach),
                           min(max(self.pan.y(), -reach), reach))

    # --- рисование ---

    def _brush_cells(self, a, b) -> list:
        return {"line": drawing.line, "box": drawing.box,
                "ellipse": drawing.ellipse}.get(self.tool, drawing.line)(a, b)

    def _put(self, work: dict, cells, erase: bool) -> None:
        for c in drawing.mirror(cells, self.symmetry, self.pixel_center):
            if erase:
                work.pop(c, None)
            else:
                work[c] = self.tone

    def begin(self, cell, erase: bool) -> None:
        base = drawing.parse(self.ch["draw_cells"])
        erase = erase or self.tool == "eraser"
        self.stroke = {"start": cell, "last": cell, "base": base, "work": dict(base),
                       "erase": erase}
        if self.tool == "fill":
            self._put(self.stroke["work"], drawing.fill(base, cell, self.pixel_center), erase)
        else:
            self._put(self.stroke["work"], self._brush_cells(cell, cell), erase)
        self._image = None
        self.update()

    def drag(self, cell) -> None:
        s = self.stroke
        if s is None or cell == s["last"] or self.tool == "fill":
            return
        if self.tool in ("brush", "eraser"):
            self._put(s["work"], drawing.line(s["last"], cell), s["erase"])
        else:
            # Далекий курсор не должен порождать фигуру из миллионов клеток.
            reach = 2 * drawing.GRID
            cell = tuple(min(max(v, -reach), reach) for v in cell)
            s["work"] = dict(s["base"])
            self._put(s["work"], self._brush_cells(s["start"], cell), s["erase"])
        s["last"] = cell
        self._image = None
        self.update()

    def finish(self) -> None:
        s, self.stroke = self.stroke, None
        self._image = None
        self.update()
        if s and s["work"] != s["base"]:
            self.drawn.emit(drawing.pack(s["work"]))

    def cancel(self) -> None:
        self.stroke = None
        self._image = None
        self.update()

    # --- события ---

    def mousePressEvent(self, event) -> None:
        if event.button() == Qt.MouseButton.MiddleButton:
            self.pan_from = (event.position(), QPointF(self.pan))
        elif self.stroke is None and event.button() in (Qt.MouseButton.LeftButton,
                                                         Qt.MouseButton.RightButton):
            self.begin(self.cell(event.position()),
                       event.button() == Qt.MouseButton.RightButton)

    def mouseMoveEvent(self, event) -> None:
        self.hover = event.position()
        if self.pan_from:
            start, pan = self.pan_from
            self.pan = pan + (event.position() - start) * self.devicePixelRatioF()
            self._limit_pan()
        elif self.stroke:
            self.drag(self.cell(event.position()))
        self.update()

    def mouseReleaseEvent(self, event) -> None:
        if event.button() == Qt.MouseButton.MiddleButton:
            self.pan_from = None
        elif not event.buttons() & (Qt.MouseButton.LeftButton | Qt.MouseButton.RightButton):
            self.finish()

    def leaveEvent(self, _event) -> None:
        self.hover = None
        self.update()

    def wheelEvent(self, event) -> None:
        if event.angleDelta().y():
            self.step_zoom(1 if event.angleDelta().y() > 0 else -1, event.position())

    def resizeEvent(self, _event) -> None:
        size = self.controls.sizeHint()
        self.controls.setGeometry(self.width() - size.width() - 10,
                                  self.height() - size.height() - 10,
                                  size.width(), size.height())

    def coordinates(self) -> str:
        """Положение курсора относительно центра прицела."""
        x, y = self.screen_pixel(self.hover)
        shift = render.center_shift(self._target())
        dx, dy = x + 0.5 - shift, y + 0.5 - shift
        return f"x {dx:g}   y {-dy:g}   до центра {math.hypot(dx, dy):.1f} px"

    # --- изображение ---

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        ratio = self.devicePixelRatioF()
        w, h = round(self.width() * ratio), round(self.height() * ratio)
        p.drawPixmap(self.rect(), scene(self.backdrop, w, h))
        p.scale(1 / ratio, 1 / ratio)
        light = self.backdrop in ("light", "snow", "forest")
        ink = QColor("#0b1020") if light else QColor("#ffffff")
        o, z = self._origin(), self.zoom
        ch = self._working()
        shift = render.center_shift(ch) * z

        if self._image is None:
            half = render.extent(ch)
            self._image = render_image(ch, 2 * half, 2 * half)
        half = self._image.width() // 2
        if "grid" in self.marks:
            self._paint_grid(p, o, w, h, ink, shift > 0)
        p.drawImage(QRect(int(o.x()) - half * z, int(o.y()) - half * z,
                          2 * half * z, 2 * half * z), self._image)
        center = o + QPointF(shift, shift)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        self._paint_guides(p, center, w, h, ink)
        self._paint_limits(p, center)
        self._paint_hover(p, center)
        if "rulers" in self.marks:
            self._paint_rulers(p, center, w, h, ratio)
        if self.hover is not None:
            self._paint_coordinates(p, h, ratio)

    @staticmethod
    def _tint(color: QColor, alpha: int) -> QColor:
        c = QColor(color)
        c.setAlpha(alpha)
        return c

    def _paint_grid(self, p, o, w, h, ink, odd: bool) -> None:
        """Линии по границам пикселей; каждая пятая и десятая от центра заметнее."""
        z = self.zoom
        groups = {1: [], 5: [], 10: []}
        for vertical, start, size in ((True, o.x(), w), (False, o.y(), h)):
            for i in range(math.ceil(-start / z), math.floor((size - start) / z) + 1):
                # При центре-пикселе отсчет вправо идет от его правой границы.
                n = abs(i - 1 if odd and i > 0 else i)
                level = 10 if n % 10 == 0 else 5 if n % 5 == 0 else 1
                if level * z < 6:
                    continue
                at = start + i * z + 0.5
                groups[level].append(QLineF(at, 0, at, h) if vertical else QLineF(0, at, w, at))
        for level, alpha in ((1, 20), (5, 38), (10, 66)):
            p.setPen(QPen(self._tint(ink, alpha), 1))
            p.drawLines(groups[level])

    def _paint_guides(self, p, c, w, h, ink) -> None:
        z, ratio = self.zoom, self.devicePixelRatioF()
        accent = QColor(theme.accent)
        if "diagonals" in self.marks:
            p.setPen(QPen(self._tint(ink, 70), 1, Qt.PenStyle.DashLine))
            far = w + h
            p.drawLine(QLineF(c.x() - far, c.y() - far, c.x() + far, c.y() + far))
            p.drawLine(QLineF(c.x() - far, c.y() + far, c.x() + far, c.y() - far))
        if "rings" in self.marks:
            step = next((s for s in (5, 10, 20, 50, 100) if s * z >= 44 * ratio), 100)
            font = QFont(self.font())
            font.setPixelSize(round(10 * ratio))
            p.setFont(font)
            p.setBrush(Qt.BrushStyle.NoBrush)
            for i in range(1, int(max(w, h) / (step * z)) + 1):
                r = i * step * z
                p.setPen(QPen(self._tint(ink, 72), 1, Qt.PenStyle.DotLine))
                p.drawEllipse(c, r, r)
                p.setPen(self._tint(ink, 170))
                d = r * math.sqrt(0.5)
                p.drawText(c + QPointF(d + 4, -d - 2), str(i * step))
        if "axes" in self.marks:
            x, y = math.floor(c.x()), math.floor(c.y())
            for area in (QRect(x, 0, 1, h), QRect(0, y, w, 1)):
                p.fillRect(area, self._tint(accent, 190))

    def _cell_transform(self, center: QPointF) -> QTransform:
        """Из координат рисунка в координаты холста."""
        k = self.zoom * self.ch["scale"] / 100
        return (QTransform().translate(center.x(), center.y())
                .rotate(self.ch["rotation"]).scale(k, k))

    def _paint_limits(self, p, center) -> None:
        """Граница области, доступной для рисования."""
        size = drawing.GRID if self.pixel_center else drawing.GRID - 1
        area = self._cell_transform(center).map(self._cell_polygon(-size / 2, -size / 2, size))
        p.setPen(QPen(self._tint(QColor(theme.accent), 90), 1, Qt.PenStyle.DashLine))
        p.setBrush(Qt.BrushStyle.NoBrush)
        p.drawPolygon(area)

    @staticmethod
    def _cell_polygon(x: float, y: float, side: float = 1):
        return QPolygonF([QPointF(x, y), QPointF(x + side, y), QPointF(x + side, y + side),
                          QPointF(x, y + side)])

    def _paint_hover(self, p, center) -> None:
        if self.hover is None or self.pan_from:
            return
        start = 0.5 if self.pixel_center else 0
        to_view = self._cell_transform(center)
        for outline, width in ((QColor(0, 0, 0, 170), 3), (QColor("#ffffff"), 1)):
            p.setPen(QPen(outline, width))
            p.setBrush(Qt.BrushStyle.NoBrush)
            for x, y in drawing.mirror([self.cell(self.hover)], self.symmetry,
                                       self.pixel_center):
                p.drawPolygon(to_view.map(self._cell_polygon(x - start, y - start)))

    def _paint_coordinates(self, p, h, ratio) -> None:
        font = QFont(self.font())
        font.setPixelSize(round(12 * ratio))
        p.setFont(font)
        text = self.coordinates()
        inset = RULER if "rulers" in self.marks else 0
        width = QFontMetrics(font).horizontalAdvance(text) + 20 * ratio
        box = QRectF((inset + 10) * ratio, h - 38 * ratio, width, 28 * ratio)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        p.setPen(Qt.PenStyle.NoPen)
        p.setBrush(QColor(theme.PANEL))
        p.drawRoundedRect(box, 8 * ratio, 8 * ratio)
        p.setPen(QColor(theme.TEXT))
        p.drawText(box, Qt.AlignmentFlag.AlignCenter, text)

    def _paint_rulers(self, p, c, w, h, ratio) -> None:
        """Расстояние от центра в пикселях экрана."""
        size, z = round(RULER * ratio), self.zoom
        p.setRenderHint(QPainter.RenderHint.Antialiasing, False)
        p.fillRect(0, 0, w, size, QColor(theme.NAV))
        p.fillRect(0, 0, size, h, QColor(theme.NAV))
        font = QFont(self.font())
        font.setPixelSize(round(9.5 * ratio))
        p.setFont(font)
        major = next((s for s in (5, 10, 20, 50, 100) if s * z >= 34 * ratio), 200)
        minor = 1 if z >= 6 * ratio else major // 5
        for horizontal, start, length in ((True, c.x(), w), (False, c.y(), h)):
            first = math.ceil((size - start) / z / minor)
            for i in range(first, math.floor((length - start) / z / minor) + 1):
                n = i * minor
                at = round(start + n * z)
                big = n % major == 0
                tick = size * (0.42 if big else 0.2)
                p.setPen(QColor(theme.MUTED if big else theme.FAINT))
                if horizontal:
                    p.drawLine(QLineF(at, size - tick, at, size))
                else:
                    p.drawLine(QLineF(size - tick, at, size, at))
                if big:
                    p.setPen(QColor(theme.TEXT if n == 0 else theme.MUTED))
                    if horizontal:
                        box = QRectF(at - 24 * ratio, 0, 48 * ratio, size * 0.62)
                        p.drawText(box, Qt.AlignmentFlag.AlignCenter, str(abs(n)))
                    else:
                        p.save()
                        p.translate(0, at)
                        p.rotate(-90)
                        p.drawText(QRectF(-24 * ratio, 0, 48 * ratio, size * 0.62),
                                   Qt.AlignmentFlag.AlignCenter, str(abs(n)))
                        p.restore()
        if self.hover is not None:
            p.setPen(QPen(QColor(theme.accent), max(1, round(ratio))))
            x, y = self.hover.x() * ratio, self.hover.y() * ratio
            p.drawLine(QLineF(x, 0, x, size))
            p.drawLine(QLineF(0, y, size, y))
        p.fillRect(0, 0, size, size, QColor(theme.PANEL))
