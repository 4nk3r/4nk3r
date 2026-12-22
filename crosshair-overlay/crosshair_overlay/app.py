"""Запуск приложения и связь его частей."""

from __future__ import annotations

import sys
from pathlib import Path

from PySide6.QtCore import QLockFile, QObject, QStandardPaths, QTimer
from PySide6.QtGui import QAction, QIcon
from PySide6.QtWidgets import QApplication, QMenu, QMessageBox, QSystemTrayIcon

from . import system, theme
from .overlay import WATCH_MS, Overlay
from .state import State
from .ui import SettingsWindow
from .widgets import thumbnail


class Application(QObject):
    def __init__(self, path: Path) -> None:
        super().__init__()
        self.path = path
        self.state = State.load(path)
        self.overlay = Overlay()
        self.window = SettingsWindow(self.state, path.parent / "images")
        self.window.changed.connect(self.on_changed)
        self.window.hotkeys_changed.connect(self.bind_hotkeys)
        self.window.quit_requested.connect(self.quit)

        self.saver = QTimer(self, singleShot=True, interval=500)
        self.saver.timeout.connect(self.save)
        # Активное окно меняется без уведомлений; кроме того, игра может встать выше.
        self.watcher = QTimer(self, interval=WATCH_MS)
        self.watcher.timeout.connect(self.refresh)

        self.hotkeys = system.Hotkeys(self.on_hotkey)
        QApplication.instance().installNativeEventFilter(self.hotkeys)

        self.tray = None
        if QSystemTrayIcon.isSystemTrayAvailable():
            menu = QMenu()
            for text, slot in (("Настройки", self.show_window),
                               ("Показать или скрыть прицел", self.toggle),
                               ("Выход", self.quit)):
                action = QAction(text, menu)
                action.triggered.connect(lambda _=False, s=slot: s())
                menu.addAction(action)
            self.menu = menu
            self.tray = QSystemTrayIcon(self)
            self.tray.setContextMenu(menu)
            self.tray.setToolTip("Crosshair Overlay")
            self.tray.activated.connect(
                lambda reason: self.show_window()
                if reason == QSystemTrayIcon.ActivationReason.DoubleClick else None)
        self.window.hide_on_close = self.tray is not None

    def start(self) -> None:
        self.bind_hotkeys()
        self.update_icon()
        if self.tray:
            self.tray.show()
        self.window.show()
        self.refresh()
        self.watcher.start()

    def refresh(self) -> None:
        ch = self.state.shown(system.foreground_title(), self.window.editing)
        self.overlay.show_crosshair(ch, self.state.screen)

    def on_changed(self) -> None:
        self.refresh()
        self.update_icon()
        self.saver.start()

    def update_icon(self) -> None:
        icon = QIcon(thumbnail(self.state.current, 64))
        self.window.setWindowIcon(icon)
        if self.tray:
            self.tray.setIcon(icon)

    def bind_hotkeys(self) -> None:
        self.window.show_hotkey_errors(self.hotkeys.register(self.state.hotkeys))

    def on_hotkey(self, action: str) -> None:
        if action == "toggle":
            self.toggle()
        elif action == "settings":
            self.show_window()
        else:
            self.state.cycle(1 if action == "next" else -1)
            self.window.reload()

    def toggle(self) -> None:
        self.state.visible = not self.state.visible
        self.window.reload()

    def show_window(self) -> None:
        self.window.showNormal()
        self.window.raise_()
        self.window.activateWindow()

    def save(self) -> None:
        try:
            self.state.save(self.path)
        except OSError as exc:
            self.window.show_message(f"Настройки не сохранены: {exc}")

    def quit(self) -> None:
        self.watcher.stop()
        self.saver.stop()
        self.save()
        self.hotkeys.clear()
        self.overlay.hide()
        if self.tray:
            self.tray.hide()
        QApplication.quit()


def main() -> int:
    qt = QApplication(sys.argv)
    qt.setApplicationName("CrosshairOverlay")
    qt.setQuitOnLastWindowClosed(False)
    theme.setup(qt)
    folder = Path(QStandardPaths.writableLocation(
        QStandardPaths.StandardLocation.AppConfigLocation))
    folder.mkdir(parents=True, exist_ok=True)
    lock = QLockFile(str(folder / "app.lock"))
    lock.setStaleLockTime(0)
    if not lock.tryLock(100):
        QMessageBox.warning(None, "Crosshair Overlay", "Приложение уже запущено.")
        return 1
    app = Application(folder / "settings.json")
    app.start()
    code = qt.exec()
    lock.unlock()
    return code
