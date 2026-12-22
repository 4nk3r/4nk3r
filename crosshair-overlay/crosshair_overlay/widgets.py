"""Элементы управления, общие для всех разделов."""

from __future__ import annotations

from PySide6.QtCore import (QEasingCurve, QEvent, QObject, QPoint, QPointF, QRect, QRectF, QSize,
                            Qt, QTimer, QVariantAnimation, Signal)
from PySide6.QtGui import (QColor, QFontMetrics, QImage, QLinearGradient, QPainter, QPainterPath,
                           QPen, QPixmap, QRegularExpressionValidator)
from PySide6.QtWidgets import (QAbstractButton, QAbstractSpinBox, QButtonGroup, QComboBox,
                               QDialog, QDoubleSpinBox, QFileDialog, QFrame, QGridLayout,
                               QHBoxLayout, QLabel, QLineEdit, QPushButton, QSizePolicy, QSlider,
                               QSpinBox, QStyle, QStyleOptionComboBox, QVBoxLayout, QWidget)

from . import model, render, theme
from .overlay import FRAME_MS, Motion
from .scenes import scene

SWATCHES = ("#00ff66", "#00e5ff", "#3d7bff", "#b14dff", "#ff00d4", "#ff2d55",
            "#ff8a00", "#ffe600", "#9dff00", "#ffffff", "#8b93a5", "#101010")


def label(text: str, name: str = "", wrap: bool = False) -> QLabel:
    item = QLabel(text)
    item.setObjectName(name)
    item.setWordWrap(wrap)
    return item


def button(text: str, slot=None, icon: str = "", name: str = "", tip: str = "") -> QPushButton:
    item = QPushButton(f" {text}" if icon and text else text)
    item.setObjectName(name)
    item.setCursor(Qt.CursorShape.PointingHandCursor)
    theme.paint_accent(item)
    if icon:
        item.setIcon(theme.icon(icon, theme.on_accent if name == "primary" else theme.TEXT))
        item.setIconSize(QSize(18, 18))
    if tip:
        item.setToolTip(tip)
        item.setAccessibleName(tip)
    if slot:
        item.clicked.connect(lambda _=False: slot())
    return item


def combo(choices, value=None) -> "Combo":
    item = Combo()
    for key, text in choices:
        item.addItem(text, key)
    if value is not None:
        item.setCurrentIndex(max(item.findData(value), 0))
    return item


def render_image(ch: dict, w: int, h: int, frame: render.Frame = render.Frame()) -> QImage:
    """Прицел в центре прозрачного изображения четного размера."""
    image = QImage(w, h, QImage.Format.Format_ARGB32_Premultiplied)
    image.fill(0)
    p = QPainter(image)
    p.translate(w // 2, h // 2)
    render.draw(p, ch, frame)
    p.end()
    return image


def thumbnail(ch: dict, side: int) -> QPixmap:
    """Квадратный значок прицела. Очень крупный прицел обрезается, иначе он не виден."""
    pix = QPixmap(side, side)
    pix.fill(Qt.GlobalColor.transparent)
    p = QPainter(pix)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    p.setPen(Qt.PenStyle.NoPen)
    p.setBrush(QColor(theme.RAISED))
    p.drawRoundedRect(pix.rect(), side * 0.22, side * 0.22)
    p.translate(side // 2, side // 2)
    k = min(2.0, max(0.5, side / 2 / render.extent(ch)))
    p.scale(k, k)
    render.draw(p, ch)
    p.end()
    return pix


class WheelGuard(QObject):
    """Прокрутка раздела не должна менять значения под курсором."""

    def eventFilter(self, obj, event):
        if event.type() == QEvent.Type.Wheel and not obj.hasFocus():
            event.ignore()
            return True
        return False


class Combo(QComboBox):
    """Список со стрелкой: стиль удаляет стандартную."""

    def __init__(self) -> None:
        super().__init__()
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setFocusPolicy(Qt.FocusPolicy.StrongFocus)

    def paintEvent(self, event) -> None:
        super().paintEvent(event)
        option = QStyleOptionComboBox()
        self.initStyleOption(option)
        area = self.style().subControlRect(QStyle.ComplexControl.CC_ComboBox, option,
                                           QStyle.SubControl.SC_ComboBoxArrow, self)
        p = QPainter(self)
        p.drawPixmap(area.center().x() - 7, self.height() // 2 - 7,
                     theme.pixmap("down", theme.MUTED, 14))


class Switch(QAbstractButton):
    def __init__(self, text: str = "") -> None:
        super().__init__()
        self.setText(text)
        self.setAccessibleName(text)
        self.setCheckable(True)
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setSizePolicy(QSizePolicy.Policy.Expanding if text else QSizePolicy.Policy.Fixed,
                           QSizePolicy.Policy.Fixed)
        self.at = 0.0
        self.slide = QVariantAnimation(self, duration=130)
        self.slide.setEasingCurve(QEasingCurve.Type.OutCubic)
        self.slide.valueChanged.connect(self._moved)
        self.toggled.connect(self._toggled)

    def _moved(self, value) -> None:
        self.at = value
        self.update()

    def _toggled(self, on: bool) -> None:
        self.slide.stop()
        if self.isVisible():
            self.slide.setStartValue(self.at)
            self.slide.setEndValue(float(on))
            self.slide.start()
        else:
            self._moved(float(on))

    def sizeHint(self) -> QSize:
        width = QFontMetrics(self.font()).horizontalAdvance(self.text())
        return QSize(38 + (width + 12 if self.text() else 0), 28)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        track = QRectF(self.width() - 37, self.height() / 2 - 10, 36, 20)
        if self.hasFocus():
            p.setPen(QPen(QColor(theme.TEXT), 1))
        else:
            p.setPen(Qt.PenStyle.NoPen)
        off, on = QColor(theme.HOVER), QColor(theme.accent)
        mix = [a + (b - a) * self.at for a, b in zip(off.getRgbF()[:3], on.getRgbF()[:3])]
        p.setBrush(QColor.fromRgbF(*mix))
        p.drawRoundedRect(track, 10, 10)
        p.setPen(Qt.PenStyle.NoPen)
        p.setBrush(QColor(theme.on_accent if self.at > 0.5 else theme.TEXT))
        p.drawEllipse(QPointF(track.left() + 10 + 16 * self.at, track.center().y()), 7, 7)
        if self.text():
            p.setPen(QColor(theme.TEXT if self.isEnabled() else theme.FAINT))
            p.drawText(self.rect().adjusted(0, 0, -44, 0),
                       Qt.AlignmentFlag.AlignVCenter | Qt.AlignmentFlag.AlignLeft, self.text())


class Chips(QWidget):
    """Ряд взаимоисключающих кнопок."""

    changed = Signal(object)

    def __init__(self, choices, value) -> None:
        super().__init__()
        row = QHBoxLayout(self)
        row.setContentsMargins(0, 0, 0, 0)
        row.setSpacing(2)
        self.group = QButtonGroup(self)
        self.items = {}
        for key, text in choices:
            item = button(text, lambda k=key: self.changed.emit(k), name="chip")
            item.setCheckable(True)
            self.group.addButton(item)
            self.items[key] = item
            row.addWidget(item)
        row.addStretch(1)
        self.items[value].setChecked(True)


class Slider(QSlider):
    """Ползунок акцентного цвета; нажатие на дорожку сразу переносит ручку."""

    def __init__(self) -> None:
        super().__init__(Qt.Orientation.Horizontal)
        self.setFixedHeight(22)
        self.setMinimumWidth(80)
        self.setCursor(Qt.CursorShape.PointingHandCursor)

    def _jump(self, event) -> None:
        share = (event.position().x() - 8) / max(self.width() - 16, 1)
        self.setValue(round(self.minimum() + min(max(share, 0), 1)
                            * (self.maximum() - self.minimum())))

    def mousePressEvent(self, event) -> None:
        if event.button() == Qt.MouseButton.LeftButton:
            self._jump(event)

    def mouseMoveEvent(self, event) -> None:
        if event.buttons() & Qt.MouseButton.LeftButton:
            self._jump(event)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        p.setPen(Qt.PenStyle.NoPen)
        y = self.height() / 2
        share = (self.value() - self.minimum()) / max(self.maximum() - self.minimum(), 1)
        x = 8 + share * (self.width() - 16)
        p.setBrush(QColor(theme.HOVER))
        p.drawRoundedRect(QRectF(1, y - 2, self.width() - 2, 4), 2, 2)
        p.setBrush(QColor(theme.accent))
        p.drawRoundedRect(QRectF(1, y - 2, x, 4), 2, 2)
        p.setBrush(QColor(theme.accent if self.hasFocus() or self.underMouse() else theme.TEXT))
        p.drawEllipse(QPointF(x, y), 7, 7)


class NumberEdit(QWidget):
    """Ползунок и поле. Для широких диапазонов ход ползунка нелинейный."""

    changed = Signal(object)
    STEPS = 1000

    def __init__(self, field: model.Field, guard: QObject) -> None:
        super().__init__()
        self.field = field
        self.power = 1 if field.unit != "px" or field.hi < 40 else 2 if field.lo >= 0 else 3
        self.slider = Slider()
        self.slider.setRange(0, self.STEPS)
        self.slider.setPageStep(self.STEPS // 20)
        self.spin = QSpinBox() if field.kind == "int" else QDoubleSpinBox()
        if field.kind == "float":
            self.spin.setDecimals(2 if field.step < 0.1 else 1)
        self.spin.setRange(field.lo, field.hi)
        self.spin.setSingleStep(field.step)
        self.spin.setKeyboardTracking(False)
        self.spin.setButtonSymbols(QAbstractSpinBox.ButtonSymbols.NoButtons)
        self.spin.setAlignment(Qt.AlignmentFlag.AlignRight)
        self.spin.setFixedWidth(78)
        if field.unit:
            self.spin.setSuffix(f" {field.unit}")
        row = QHBoxLayout(self)
        row.setContentsMargins(0, 0, 0, 0)
        row.setSpacing(10)
        row.addWidget(self.slider, 1)
        row.addWidget(self.spin)
        for item in (self.slider, self.spin):
            item.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
            item.installEventFilter(guard)
            item.setAccessibleName(field.label)
        self.sliding = False
        self.slider.valueChanged.connect(self._slid)
        self.spin.valueChanged.connect(self._typed)
        self._follow(self.spin.value())

    def to_value(self, position: int) -> float:
        lo, hi, t = self.field.lo, self.field.hi, position / self.STEPS
        if self.power == 3:
            t = 2 * t - 1
            value = hi * abs(t) ** 3 * (1 if t >= 0 else -1)
        else:
            value = lo + (hi - lo) * t ** self.power
        return round(value / self.field.step) * self.field.step

    def to_position(self, value: float) -> int:
        lo, hi = self.field.lo, self.field.hi
        if self.power == 3:
            t = (1 + (abs(value) / hi) ** (1 / 3) * (1 if value >= 0 else -1)) / 2
        else:
            t = ((value - lo) / (hi - lo)) ** (1 / self.power)
        return round(t * self.STEPS)

    def _slid(self, position: int) -> None:
        self.sliding = True
        value = self.to_value(position)
        self.spin.setValue(round(value) if self.field.kind == "int" else value)
        self.sliding = False

    def _typed(self, value) -> None:
        if not self.sliding:
            self._follow(value)
        self.changed.emit(value)

    def _follow(self, value) -> None:
        self.slider.blockSignals(True)
        self.slider.setValue(self.to_position(value))
        self.slider.blockSignals(False)

    def set_value(self, value) -> None:
        self.spin.setValue(value)


class _Shade(QWidget):
    """Поле насыщенности и яркости либо полоса оттенков."""

    moved = Signal(float, float)

    def __init__(self, hue_bar: bool) -> None:
        super().__init__()
        self.hue_bar = hue_bar
        self.setFixedHeight(14 if hue_bar else 140)
        self.setCursor(Qt.CursorShape.CrossCursor)
        self.h, self.x, self.y = 0.0, 0.0, 0.0

    def place(self, h: float, x: float, y: float) -> None:
        self.h, self.x, self.y = h, x, y
        self.update()

    def _move(self, event) -> None:
        pos = event.position()
        self.moved.emit(min(max(pos.x() / self.width(), 0), 1),
                        min(max(pos.y() / self.height(), 0), 1))

    def mousePressEvent(self, event) -> None:
        self._move(event)

    def mouseMoveEvent(self, event) -> None:
        self._move(event)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        clip = QPainterPath()
        clip.addRoundedRect(QRectF(self.rect()), 6, 6)
        p.setClipPath(clip)
        across = QLinearGradient(0, 0, self.width(), 0)
        if self.hue_bar:
            for i in range(7):
                across.setColorAt(i / 6, QColor.fromHsvF(i / 6 % 1, 1, 1))
            p.fillRect(self.rect(), across)
        else:
            across.setColorAt(0, QColor("white"))
            across.setColorAt(1, QColor.fromHsvF(self.h, 1, 1))
            p.fillRect(self.rect(), across)
            down = QLinearGradient(0, 0, 0, self.height())
            down.setColorAt(0, QColor(0, 0, 0, 0))
            down.setColorAt(1, QColor(0, 0, 0))
            p.fillRect(self.rect(), down)
        p.setClipping(False)
        at = QPointF(min(max(self.x * self.width(), 6), self.width() - 6),
                     self.height() / 2 if self.hue_bar
                     else min(max(self.y * self.height(), 6), self.height() - 6))
        p.setBrush(Qt.BrushStyle.NoBrush)
        p.setPen(QPen(QColor(0, 0, 0, 160), 4))
        p.drawEllipse(at, 5, 5)
        p.setPen(QPen(QColor("white"), 2))
        p.drawEllipse(at, 5, 5)


class ColorPopup(QFrame):
    picked = Signal(str)

    def __init__(self, parent: QWidget, value: str, optional: bool) -> None:
        super().__init__(parent, Qt.WindowType.Popup | Qt.WindowType.FramelessWindowHint
                         | Qt.WindowType.NoDropShadowWindowHint)
        self.setObjectName("popup")
        self.setFixedWidth(252)
        self.setAttribute(Qt.WidgetAttribute.WA_DeleteOnClose)
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        c = QColor(value or "#00ff66")
        self.h, self.s, self.v = max(c.hsvHueF(), 0), c.hsvSaturationF(), c.valueF()
        column = QVBoxLayout(self)
        column.setContentsMargins(12, 12, 12, 12)
        column.setSpacing(10)
        self.square, self.bar = _Shade(False), _Shade(True)
        self.square.moved.connect(lambda x, y: self._set(self.h, x, 1 - y))
        self.bar.moved.connect(lambda x, _y: self._set(min(x, 0.9999), self.s, self.v))
        column.addWidget(self.square)
        column.addWidget(self.bar)
        grid = QGridLayout()
        grid.setSpacing(6)
        for i, color in enumerate(SWATCHES):
            item = QPushButton()
            item.setFixedHeight(22)
            item.setCursor(Qt.CursorShape.PointingHandCursor)
            item.setAccessibleName(color)
            item.setStyleSheet(f"background:{color};border:1px solid {theme.HOVER};"
                               "border-radius:5px;padding:0")
            item.clicked.connect(lambda _=False, v=color: self._choose(v))
            grid.addWidget(item, i // 6, i % 6)
        column.addLayout(grid)
        row = QHBoxLayout()
        self.hex = QLineEdit()
        self.hex.setValidator(QRegularExpressionValidator("#?[0-9a-fA-F]{6}", self))
        self.hex.textEdited.connect(self._typed)
        row.addWidget(self.hex, 1)
        if optional:
            row.addWidget(button("Основной", lambda: self._finish(""),
                                 tip="Использовать основной цвет прицела"))
        column.addLayout(row)
        self._show()

    def _show(self, text: bool = True) -> None:
        self.square.place(self.h, self.s, 1 - self.v)
        self.bar.place(self.h, self.h, 0)
        if text:
            self.hex.setText(QColor.fromHsvF(self.h, self.s, self.v).name())

    def _set(self, h: float, s: float, v: float) -> None:
        self.h, self.s, self.v = h, s, v
        self._show()
        self.picked.emit(QColor.fromHsvF(h, s, v).name())

    def _choose(self, value: str, text: bool = True) -> None:
        c = QColor(value)
        # У серых нет оттенка: полоса остается на прежнем месте.
        self.h = c.hsvHueF() if c.hsvHueF() >= 0 else self.h
        self.s, self.v = c.hsvSaturationF(), c.valueF()
        self._show(text)
        self.picked.emit(c.name())

    def _typed(self, text: str) -> None:
        if self.hex.hasAcceptableInput():
            self._choose("#" + text.lstrip("#"), text=False)

    def _finish(self, value: str) -> None:
        self.picked.emit(value)
        self.close()

    def open_under(self, anchor: QWidget) -> None:
        self.adjustSize()
        spot = anchor.mapToGlobal(QPoint(0, anchor.height() + 4))
        area = anchor.screen().availableGeometry()
        if spot.y() + self.height() > area.bottom():
            spot.setY(anchor.mapToGlobal(QPoint(0, 0)).y() - self.height() - 4)
        spot.setX(max(area.left(), min(spot.x(), area.right() - self.width())))
        self.move(spot)
        self.show()


class ColorEdit(QAbstractButton):
    changed = Signal(object)

    def __init__(self, field: model.Field) -> None:
        super().__init__()
        self.field = field
        self.value = field.default
        self.main = "#ffffff"  # чем закрасить образец, когда цвет не задан
        self.setMinimumHeight(32)
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setAccessibleName(field.label)
        self.clicked.connect(self._open)

    def _open(self) -> None:
        popup = ColorPopup(self, self.value or self.main, self.field.optional)
        popup.picked.connect(self._apply)
        popup.open_under(self)

    def _apply(self, value: str) -> None:
        self.set_value(value)
        self.changed.emit(value)

    def set_value(self, value: str) -> None:
        self.value = value
        self.update()

    def set_main(self, color: str) -> None:
        self.main = color
        self.update()

    def sizeHint(self) -> QSize:
        return QSize(136, 32)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        lit = self.hasFocus() or self.underMouse()
        p.setPen(QPen(QColor(theme.accent if self.hasFocus() else theme.HOVER if lit
                             else theme.LINE), 1))
        p.setBrush(QColor(theme.NAV))
        p.drawRoundedRect(QRectF(self.rect()).adjusted(0.5, 0.5, -0.5, -0.5), 7, 7)
        p.setPen(QPen(QColor(theme.HOVER), 1))
        p.setBrush(QColor(self.value or self.main))
        p.drawRoundedRect(QRectF(7.5, self.height() / 2 - 8, 26, 16), 4, 4)
        p.setPen(QColor(theme.TEXT if self.value else theme.MUTED))
        p.drawText(self.rect().adjusted(42, 0, -6, 0), Qt.AlignmentFlag.AlignVCenter,
                   self.value.upper() or "Основной")


class FileEdit(QWidget):
    changed = Signal(object)

    def __init__(self) -> None:
        super().__init__()
        row = QHBoxLayout(self)
        row.setContentsMargins(0, 0, 0, 0)
        self.line = QLineEdit(readOnly=True, placeholderText="Не выбран")
        row.addWidget(self.line, 1)
        row.addWidget(button("Выбрать", self._browse))

    def _browse(self) -> None:
        path, _ = QFileDialog.getOpenFileName(
            self, "Изображение прицела", self.line.text(),
            "Изображения (*.png *.jpg *.jpeg *.bmp *.gif *.webp *.svg *.ico)")
        if not path:
            return
        if render.load_image(path).isNull():
            confirm(self, "Файл не удалось прочитать", "Выберите другое изображение.", "Закрыть",
                    cancel=False)
            return
        self.line.setText(path)
        self.changed.emit(path)

    def set_value(self, value: str) -> None:
        self.line.setText(value)


class Preview(QWidget):
    """Прицел на сцене. Кнопки мыши имитируют стрельбу и прицеливание."""

    def __init__(self, zoom: int = 2, backdrop: str = "dusk") -> None:
        super().__init__()
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)
        self.ch = model.make()
        self.zoom = zoom
        self.backdrop = backdrop
        self.fire = self.ads = False
        self.motion = Motion()
        self.frame = render.Frame()
        self.timer = QTimer(self, interval=FRAME_MS)
        self.timer.timeout.connect(self._tick)

    def set_crosshair(self, ch: dict) -> None:
        self.ch = dict(ch)
        self._sync()
        self.update()

    def set_backdrop(self, name: str) -> None:
        self.backdrop = name
        self.update()

    def _sync(self) -> None:
        if render.is_live(self.ch) and self.isVisible():
            if not self.timer.isActive():
                self.timer.start()
        else:
            self.timer.stop()
            self.frame = render.Frame()

    def showEvent(self, _event) -> None:
        self._sync()

    def hideEvent(self, _event) -> None:
        self._sync()

    def _tick(self) -> None:
        frame = self.motion.step(self.ch, self.fire, self.ads)
        if frame != self.frame:
            self.frame = frame
            self.update()

    def _button(self, event, down: bool) -> None:
        if event.button() == Qt.MouseButton.LeftButton:
            self.fire = down
        elif event.button() == Qt.MouseButton.RightButton:
            self.ads = down

    def mousePressEvent(self, event) -> None:
        self._button(event, True)

    def mouseReleaseEvent(self, event) -> None:
        self._button(event, False)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        paint_card(p, self, self.rect(), self.backdrop, self.ch, self.zoom, self.frame)


def paint_card(p: QPainter, widget: QWidget, area: QRect, backdrop: str, ch: dict, zoom: int,
               frame: render.Frame = render.Frame(), radius: float = 10) -> None:
    """Скругленная сцена с прицелом, увеличенным без сглаживания пикселей."""
    p.save()
    clip = QPainterPath()
    clip.addRoundedRect(QRectF(area), radius, radius)
    p.setClipPath(clip)
    ratio = widget.devicePixelRatioF()
    w, h = round(area.width() * ratio), round(area.height() * ratio)
    p.drawPixmap(area, scene(backdrop, w, h))
    half_w = min(w // zoom // 2 + 1, render.extent(ch))
    half_h = min(h // zoom // 2 + 1, render.extent(ch))
    image = render_image(ch, 2 * half_w, 2 * half_h, frame)
    p.translate(area.topLeft())
    p.scale(1 / ratio, 1 / ratio)
    p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform, False)
    p.drawImage(QRect(w // 2 - half_w * zoom, h // 2 - half_h * zoom,
                      2 * half_w * zoom, 2 * half_h * zoom), image)
    p.restore()


class Toast(QLabel):
    """Короткое сообщение внизу окна."""

    def __init__(self, parent: QWidget) -> None:
        super().__init__(parent)
        self.setObjectName("toast")
        self.setAttribute(Qt.WidgetAttribute.WA_TransparentForMouseEvents)
        self.timer = QTimer(self, singleShot=True)
        self.timer.timeout.connect(self.hide)
        self.hide()

    def say(self, text: str) -> None:
        self.setText(text)
        self.setWordWrap(False)
        self.adjustSize()
        room = self.parentWidget().width() - 60
        if self.width() > room:
            self.setWordWrap(True)
            self.setFixedWidth(room)
            self.adjustSize()
        self.move((self.parentWidget().width() - self.width()) // 2,
                  self.parentWidget().height() - self.height() - 26)
        self.show()
        self.raise_()
        self.timer.start(1800 + 45 * len(text))


def _dialog(parent: QWidget, title: str, body: QWidget, accept: str, cancel: bool) -> QDialog:
    dialog = QDialog(parent.window())
    dialog.setWindowTitle(title)
    dialog.setMinimumWidth(380)
    column = QVBoxLayout(dialog)
    column.setContentsMargins(22, 20, 22, 18)
    column.setSpacing(14)
    column.addWidget(label(title, "h2"))
    column.addWidget(body)
    row = QHBoxLayout()
    row.addStretch(1)
    if cancel:
        row.addWidget(button("Отмена", dialog.reject))
    ok = button(accept, dialog.accept, name="primary")
    ok.setDefault(True)
    row.addWidget(ok)
    column.addLayout(row)
    return dialog


def confirm(parent: QWidget, title: str, text: str, accept: str, cancel: bool = True) -> bool:
    body = label(text, "muted", wrap=True)
    return _dialog(parent, title, body, accept, cancel).exec() == QDialog.DialogCode.Accepted


def ask_text(parent: QWidget, title: str, value: str, accept: str) -> str | None:
    line = QLineEdit(value)
    line.selectAll()
    dialog = _dialog(parent, title, line, accept, True)
    line.setFocus()
    return line.text().strip() if dialog.exec() == QDialog.DialogCode.Accepted else None
