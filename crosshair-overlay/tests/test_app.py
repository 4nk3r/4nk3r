import sys

import pytest
from PySide6.QtCore import QEvent, QPointF, Qt
from PySide6.QtGui import QGuiApplication, QMouseEvent
from PySide6.QtTest import QTest

from crosshair_overlay import model, render, system
from crosshair_overlay.app import Application
from crosshair_overlay.overlay import Motion
from crosshair_overlay.presets import PRESETS
from crosshair_overlay.state import State


@pytest.fixture
def app(tmp_path, monkeypatch):
    # Тест не должен зависеть от того, какое окно сейчас активно.
    monkeypatch.setattr(system, "foreground_title", lambda: None)
    a = Application(tmp_path / "settings.json")
    a.start()
    QTest.qWait(50)
    yield a
    a.watcher.stop()
    a.saver.stop()
    a.hotkeys.clear()
    a.overlay.hide()
    a.window.hide_on_close = True
    a.window.hide()


def test_form_covers_every_parameter(app):
    assert app.window.form.setters.keys() == model.FIELDS.keys()


def test_browsing_presets_changes_nothing(app):
    """Загрузка формы не должна порождать правки."""
    for row in range(app.window.list.count()):
        app.window.list.setCurrentRow(row)
        assert app.state.selected == list(PRESETS)[row]
        assert app.overlay.ch == PRESETS[app.state.selected]
    assert not app.state.user


def test_editing_updates_overlay_and_file(app):
    app.window.form.setters["rays_length"](25)
    assert app.state.selected in app.state.user
    assert app.overlay.ch["rays_length"] == 25
    app.window.form.setters["dot_on"](True)
    assert app.overlay.ch["dot_on"] and len(app.state.user) == 1
    QTest.qWait(700)
    assert State.load(app.path).current["rays_length"] == 25


def test_overlay_is_centered_and_passive(app):
    screen = QGuiApplication.primaryScreen()
    _, _, width, height = system.screen_rect(screen)
    app.state.edit("offset_x", 30)
    app.state.edit("offset_y", -10)
    app.refresh()
    QTest.qWait(100)
    g, ratio = app.overlay.geometry(), app.overlay.devicePixelRatioF()
    assert g.width() * ratio == pytest.approx(2 * app.overlay.half, abs=1)
    assert g.x() + app.overlay.half == width // 2 + 30
    assert g.y() + app.overlay.half == height // 2 - 10
    assert app.overlay.windowFlags() & Qt.WindowType.WindowTransparentForInput


def test_toggle_and_cycle(app):
    app.on_hotkey("toggle")
    assert not app.overlay.isVisible() and not app.window.visible_box.isChecked()
    app.on_hotkey("toggle")
    assert app.overlay.isVisible()
    app.on_hotkey("next")
    assert app.state.selected == list(PRESETS)[1] == app.window.list.currentItem().text()


def test_code_through_clipboard(app):
    app.state.select("Дробовик")
    app.window._copy_code()
    app.window._paste_code()
    assert app.state.selected == "Импорт" and app.state.current == PRESETS["Дробовик"]
    QGuiApplication.clipboard().setText("мусор")
    app.window._paste_code()
    assert len(app.state.user) == 1


def test_timer_runs_only_when_needed(app):
    app.state.select("Точка")
    app.refresh()
    assert not app.overlay.ticker.isActive()
    app.state.select("Спектр")
    app.refresh()
    assert app.overlay.ticker.isActive()
    app.state.visible = False
    app.refresh()
    assert not app.overlay.ticker.isActive()


def test_preview_reacts_to_mouse(app):
    app.state.select("Динамический")
    app.window.reload()
    preview = app.window.preview
    at = QPointF(50, 50)
    for kind, held in ((QEvent.Type.MouseButtonPress, Qt.MouseButton.LeftButton),
                       (QEvent.Type.MouseButtonRelease, Qt.MouseButton.NoButton)):
        QGuiApplication.sendEvent(preview, QMouseEvent(
            kind, at, at, Qt.MouseButton.LeftButton, held, Qt.KeyboardModifier.NoModifier))
        QTest.qWait(500)
        assert preview.frame.spread == (1 if held == Qt.MouseButton.LeftButton else 0)


def test_motion_timing():
    ch = model.make(fire_on=True, fire_attack=100, fire_recover=200)
    m = Motion()
    m.last = 0
    assert m.advance(ch, True, False, 0.05).spread == pytest.approx(0.5)
    assert m.advance(ch, True, False, 1).spread == 1
    assert m.advance(ch, False, False, 1.1).spread == pytest.approx(0.5)
    assert m.advance(ch, False, True, 2) == render.Frame()


@pytest.mark.parametrize("text, expected", [
    ("Ctrl+F9", (2, 0x78)), ("F6", (0, 0x75)), ("Ctrl+Alt+X", (3, 0x58)),
    ("Alt+PgUp", (1, 0x21)), ("Ctrl+Shift+5", (6, 0x35)),
    ("A", None), ("Shift+A", None), ("", None), ("Ctrl+K, Ctrl+C", None), ("Ctrl+Ö", None),
])
def test_hotkey_parsing(text, expected):
    assert system.parse_hotkey(text) == expected


@pytest.mark.skipif(sys.platform != "win32", reason="Windows API")
def test_windows_layer(app):
    import ctypes

    user32 = ctypes.windll.user32
    hwnd = int(app.overlay.winId())
    style = user32.GetWindowLongW(hwnd, -20)
    for name, bit in (("TOPMOST", 0x8), ("TRANSPARENT", 0x20), ("LAYERED", 0x80000),
                      ("NOACTIVATE", 0x08000000)):
        assert style & bit, name
    assert app.hotkeys.register(app.state.hotkeys) == []
    before = app.state.selected
    number = next(n for n, a in app.hotkeys._actions.items() if a == "next")
    user32.PostThreadMessageW(ctypes.windll.kernel32.GetCurrentThreadId(),
                              system.WM_HOTKEY, number, 0)
    QTest.qWait(200)
    assert app.state.selected != before
    assert system.mouse_buttons() == (False, False)
