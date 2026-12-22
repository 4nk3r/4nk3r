"""Оформление: палитра, стили и значки. Акцентный цвет следует за выбранным прицелом."""

from __future__ import annotations

from functools import lru_cache

from PySide6.QtCore import QByteArray, QRectF, Qt
from PySide6.QtGui import QColor, QFont, QIcon, QPainter, QPalette, QPixmap
from PySide6.QtSvg import QSvgRenderer

BG = "#12151c"
NAV = "#0d1016"
PANEL = "#1a1e28"
RAISED = "#242a37"
HOVER = "#2e3545"
LINE = "#2b3140"
TEXT = "#eef1f7"
MUTED = "#98a1b5"
FAINT = "#667085"
DANGER = "#ff6b6b"

accent = "#00ff66"
on_accent = "#0b0d12"

_STYLE = """
* { font-size: 13px; color: %TEXT%; outline: 0; }
QWidget#root, QDialog { background: %BG%; }
QWidget#nav { background: %NAV%; }
QWidget#clear, QScrollArea, QScrollArea > QWidget > QWidget#clear { background: transparent; border: 0; }
QFrame#panel { background: %PANEL%; border-radius: 12px; }
QFrame#popup { background: %PANEL%; border: 1px solid %HOVER%; border-radius: 10px; }
QLabel { background: transparent; }
QLabel#h1 { font-size: 24px; font-weight: 700; }
QLabel#h2 { font-size: 15px; font-weight: 600; }
QLabel#brand { font-size: 15px; font-weight: 700; }
QLabel#muted { color: %MUTED%; }
QLabel#toast { background: %TEXT%; color: %BG%; border-radius: 9px; padding: 10px 16px; font-weight: 600; }
QToolTip { background: %RAISED%; color: %TEXT%; border: 1px solid %HOVER%; padding: 5px; }

QPushButton { background: %RAISED%; border: 1px solid transparent; border-radius: 8px;
              padding: 8px 14px; font-weight: 600; }
QPushButton:hover { background: %HOVER%; }
QPushButton:pressed { background: %LINE%; }
QPushButton:focus { border-color: %MUTED%; }
QPushButton:disabled { color: %FAINT%; background: %PANEL%; }
QPushButton#danger:hover { background: %DANGER%; color: %BG%; }
QPushButton#icon { padding: 0; min-width: 34px; max-width: 34px; min-height: 34px; max-height: 34px; }
QPushButton#nav { background: transparent; color: %MUTED%; text-align: left; padding: 11px 12px;
                  border-radius: 9px; }
QPushButton#nav:hover { background: %PANEL%; color: %TEXT%; }
QPushButton#nav:checked { background: %RAISED%; color: %TEXT%; }
QPushButton#nav:focus { border-color: %HOVER%; }
QPushButton#chip { background: transparent; color: %MUTED%; padding: 6px 11px; border-radius: 7px; }
QPushButton#chip:hover { color: %TEXT%; background: %RAISED%; }
QPushButton#chip:checked { color: %TEXT%; background: %HOVER%; }
QPushButton#chip:focus { border-color: %MUTED%; }
QPushButton#tool { padding: 0; min-width: 38px; max-width: 38px; min-height: 38px; max-height: 38px;
                   background: transparent; }
QPushButton#tool:hover { background: %RAISED%; }

QLineEdit, QSpinBox, QDoubleSpinBox, QComboBox, QPlainTextEdit { background: %NAV%; border: 1px solid %LINE%;
    border-radius: 7px; padding: 6px 8px; selection-background-color: %FAINT%;
    selection-color: %TEXT%; }
QLineEdit:hover, QSpinBox:hover, QDoubleSpinBox:hover, QComboBox:hover { border-color: %HOVER%; }
QPlainTextEdit { font-family: Consolas, "DejaVu Sans Mono", monospace; font-size: 12px; }
QLineEdit:focus, QPlainTextEdit:focus, QSpinBox:focus, QDoubleSpinBox:focus, QComboBox:focus { border-color: %MUTED%; }
QLineEdit#title { font-size: 18px; font-weight: 700; background: transparent; border-color: transparent;
                  padding: 5px 8px; }
QLineEdit#title:hover { border-color: %LINE%; }
QLineEdit#title:focus { background: %NAV%; border-color: %MUTED%; }
QComboBox::drop-down { border: 0; width: 24px; }
QComboBox::down-arrow { image: none; width: 0; height: 0; }
QComboBox QAbstractItemView, QMenu { background: %PANEL%; border: 1px solid %HOVER%; padding: 4px;
    selection-background-color: %HOVER%; selection-color: %TEXT%; }
QMenu::item { padding: 7px 18px; border-radius: 5px; }
QMenu::item:selected { background: %HOVER%; }


QScrollBar:vertical { width: 10px; background: transparent; margin: 0; }
QScrollBar::handle:vertical { background: %HOVER%; border-radius: 3px; min-height: 36px; margin: 0 2px; }
QScrollBar::handle:vertical:hover { background: %FAINT%; }
QScrollBar::add-line, QScrollBar::sub-line { height: 0; }
QScrollBar::add-page, QScrollBar::sub-page { background: transparent; }
"""


def accent_for(color: str) -> str:
    """Читаемый на темном фоне оттенок цвета прицела."""
    c = QColor(color)
    if c.hslSaturationF() < 0.15 or c.lightnessF() < 0.06:
        return "#dfe5f2"
    return QColor.fromHslF(max(c.hslHueF(), 0), min(c.hslSaturationF(), 0.95),
                           min(max(c.lightnessF(), 0.56), 0.74)).name()


def readable_on(color: str) -> str:
    c = QColor(color)
    luma = 0.299 * c.redF() + 0.587 * c.greenF() + 0.114 * c.blueF()
    return "#0b0d12" if luma > 0.45 else "#ffffff"


def _accent_style(name: str) -> str:
    """Стиль кнопок акцентного цвета. Хранится на самих кнопках: смена общего стиля
    приложения пересчитывает каждое окно целиком и заметно задерживает выбор прицела."""
    if name == "tool":
        return f"QPushButton:checked {{ background: {accent}; }}"
    return (f"QPushButton {{ background: {accent}; color: {on_accent}; }}"
            f"QPushButton:hover {{ background: {QColor(accent).lighter(112).name()}; }}"
            f"QPushButton:focus {{ border-color: {TEXT}; }}"
            f"QPushButton:disabled {{ background: {RAISED}; color: {FAINT}; }}")


def paint_accent(widget) -> None:
    if widget.objectName() in ("primary", "tool"):
        widget.setStyleSheet(_accent_style(widget.objectName()))


def setup(app) -> None:
    app.setStyle("Fusion")
    app.styleHints().setColorScheme(Qt.ColorScheme.Dark)  # темный заголовок окна
    font = QFont()
    font.setFamilies(["Segoe UI Variable Text", "Segoe UI", "Inter", "Noto Sans"])
    app.setFont(font)
    pal = QPalette()
    role = QPalette.ColorRole
    for r, c in ((role.Window, BG), (role.Base, NAV), (role.Button, RAISED),
                 (role.WindowText, TEXT), (role.Text, TEXT), (role.ButtonText, TEXT),
                 (role.PlaceholderText, FAINT)):
        pal.setColor(r, QColor(c))
    app.setPalette(pal)
    style = _STYLE
    for name, value in (("BG", BG), ("NAV", NAV), ("PANEL", PANEL), ("RAISED", RAISED),
                        ("HOVER", HOVER), ("LINE", LINE), ("TEXT", TEXT), ("MUTED", MUTED),
                        ("FAINT", FAINT), ("DANGER", DANGER)):
        style = style.replace(f"%{name}%", value)
    app.setStyleSheet(style)


def set_accent(app, color: str) -> None:
    global accent, on_accent
    new = accent_for(color)
    if new == accent:
        return
    accent, on_accent = new, readable_on(new)
    for widget in app.allWidgets():
        paint_accent(widget)
        if widget.isVisible():
            widget.update()


_ICONS = {
    "gallery": '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    "editor": '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/>',
    "games": '<path d="M7 7h10a5 5 0 0 1 4.8 6.3l-.7 2.6a2.8 2.8 0 0 1-4.8 1.1L14.500 15h-5l-1.800 2a2.800 2.800 0 0 1-4.800-1.100l-.7-2.600A5 5 0 0 1 7 7z"/><path d="M8 10v3M6.500 11.500h3M15.500 11.500h.01M18 11.500h.01"/>',
    "settings": '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    "dice": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01"/>',
    "copy": '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V5a1 1 0 0 1 1-1h10v1"/>',
    "paste": '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 3h6v4H9z"/>',
    "trash": '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "minus": '<path d="M5 12h14"/>',
    "generate": '<path d="M11 4l1.7 5.300L18 11l-5.300 1.700L11 18l-1.700-5.300L4 11l5.300-1.700z"/><path d="M19 3v4M17 5h4M19 17v4M17 19h4"/>',
    "file": '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
    "undo": '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 0 1 5 5v1"/>',
    "redo": '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 0 0-5 5v1"/>',
    "brush": '<path d="M4 20l1-5L16 4l4 4L9 19z"/>',
    "eraser": '<path d="M9 19l-5-5L14 4l6 6-9 9z"/><path d="M9 9l6 6M8 19h12"/>',
    "line": '<path d="M5 19L19 5"/>',
    "box": '<rect x="4" y="4" width="16" height="16" rx="1"/>',
    "ellipse": '<circle cx="12" cy="12" r="8"/>',
    "fill": '<path d="M5 12l7-7 7 7-7 7z"/><path d="M5 12h14M20 17v3"/>',
    "center": '<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    "down": '<path d="M6 9l6 6 6-6"/>',
    "right": '<path d="M9 6l6 6-6 6"/>',
    "edit": '<path d="M4 20h16M6 16l1-4 8-8 3 3-8 8z"/>',
}


@lru_cache(maxsize=256)
def pixmap(name: str, color: str, size: int, ratio: float = 2.0) -> QPixmap:
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" '
           f'stroke="{color}" stroke-width="1.9" stroke-linecap="round" '
           f'stroke-linejoin="round">{_ICONS[name]}</svg>')
    pix = QPixmap(round(size * ratio), round(size * ratio))
    pix.fill(Qt.GlobalColor.transparent)
    p = QPainter(pix)
    QSvgRenderer(QByteArray(svg.encode())).render(p, QRectF(0, 0, pix.width(), pix.height()))
    p.end()
    pix.setDevicePixelRatio(ratio)
    return pix


def icon(name: str, color: str = TEXT, active: str = "") -> QIcon:
    """Значок; active — цвет для включенного состояния кнопки."""
    result = QIcon(pixmap(name, color, 20))
    result.addPixmap(pixmap(name, FAINT, 20), QIcon.Mode.Disabled)
    if active:
        result.addPixmap(pixmap(name, active, 20), QIcon.Mode.Normal, QIcon.State.On)
    return result
