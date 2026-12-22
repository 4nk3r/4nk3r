"""Прозрачное окно с прицелом поверх игры."""

from __future__ import annotations

from PySide6.QtCore import QElapsedTimer, Qt, QTimer
from PySide6.QtGui import QGuiApplication, QPainter
from PySide6.QtWidgets import QWidget

from . import render, system

FRAME_MS = 16
WATCH_MS = 500


class Motion:
    """Переводит время и кнопки мыши в кадры анимации."""

    def __init__(self) -> None:
        self.clock = QElapsedTimer()
        self.clock.start()
        self.last = 0.0
        self.spread = 0.0

    def step(self, ch: dict, fire: bool, ads: bool) -> render.Frame:
        return self.advance(ch, fire, ads, self.clock.elapsed() / 1000)

    def advance(self, ch: dict, fire: bool, ads: bool, now: float) -> render.Frame:
        dt, self.last = max(now - self.last, 0) * 1000, now
        if not ch["fire_on"]:
            self.spread = 0.0
        elif fire:
            self.spread = min(1.0, self.spread + dt / ch["fire_attack"])
        else:
            self.spread = max(0.0, self.spread - dt / ch["fire_recover"])
        return render.Frame(now if render.is_animated(ch) else 0.0, self.spread,
                            ads and ch["ads"] != "none")


class Overlay(QWidget):
    def __init__(self) -> None:
        super().__init__(None, Qt.WindowType.Tool
                         | Qt.WindowType.FramelessWindowHint
                         | Qt.WindowType.WindowStaysOnTopHint
                         | Qt.WindowType.NoDropShadowWindowHint
                         | Qt.WindowType.WindowTransparentForInput
                         | Qt.WindowType.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        self.setAttribute(Qt.WidgetAttribute.WA_ShowWithoutActivating)
        self.setAttribute(Qt.WidgetAttribute.WA_QuitOnClose, False)
        self.setWindowTitle("Crosshair Overlay")
        self.ch: dict | None = None
        self.half = 1
        self.screen_name = ""
        self.motion = Motion()
        self.frame = render.Frame()
        self.ticker = QTimer(self, interval=FRAME_MS, timerType=Qt.TimerType.PreciseTimer)
        self.ticker.timeout.connect(self._tick)

    def show_crosshair(self, ch: dict | None, screen_name: str) -> None:
        """Показать прицел; None — скрыть. Повторный вызов обновляет положение."""
        changed = ch != self.ch
        self.screen_name = screen_name
        if ch is None:
            self.ch = None
            self.ticker.stop()
            self.hide()
            return
        if changed:
            self.ch = dict(ch)
            self.half = render.extent(ch)
            self.frame = render.Frame()
        if not self.isVisible():
            self.show()
            system.never_activate(self)
        self._place()
        if render.is_animated(ch) or ch["fire_on"] or ch["ads"] != "none":
            if not self.ticker.isActive():
                self.ticker.start()
        else:
            self.ticker.stop()
        if changed:
            self.update()

    def _place(self) -> None:
        screens = QGuiApplication.screens()
        screen = next((s for s in screens if s.name() == self.screen_name),
                      QGuiApplication.primaryScreen())
        if screen is None:
            return
        left, top, width, height = system.screen_rect(screen)
        system.place_on_top(self, left + width // 2 + self.ch["offset_x"] - self.half,
                            top + height // 2 + self.ch["offset_y"] - self.half,
                            2 * self.half)

    def _tick(self) -> None:
        fire = ads = False
        if self.ch["fire_on"] or self.ch["ads"] != "none":
            fire, ads = system.mouse_buttons()
        frame = self.motion.step(self.ch, fire, ads)
        if frame != self.frame:
            self.frame = frame
            self.update()

    def paintEvent(self, _event) -> None:
        if self.ch is None:
            return
        p = QPainter(self)
        # Рисование в физических пикселях: масштаб Windows не должен размывать прицел.
        ratio = self.devicePixelRatioF()
        p.scale(1 / ratio, 1 / ratio)
        p.translate(self.half, self.half)
        render.draw(p, self.ch, self.frame)
