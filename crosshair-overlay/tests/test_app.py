import sys

import pytest
from PySide6.QtCore import QEvent, QMimeData, QObject, QPointF, Qt, QUrl
from PySide6.QtGui import QColor, QGuiApplication, QImage, QMouseEvent
from PySide6.QtTest import QTest

from crosshair_overlay import drawing, editor, model, prompts, render, system, theme
from crosshair_overlay.app import Application
from crosshair_overlay.overlay import Motion
from crosshair_overlay.presets import PRESETS
from crosshair_overlay.state import State
from crosshair_overlay.widgets import ColorPopup, NumberEdit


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


def test_layers_cover_every_parameter(app):
    assert app.window.editor.layers.setters.keys() == model.FIELDS.keys() - {"draw_cells"}


def test_browsing_changes_nothing(app):
    """Загрузка любого прицела в конструктор не должна порождать правки."""
    for name in PRESETS:
        app.window.gallery.choose(name)
        assert app.state.selected == name and app.overlay.ch == PRESETS[name]
        assert app.window.editor.open(name)
        assert app.state.draft.ch == PRESETS[name] and not app.state.draft.changed
        assert not app.window.editor.past
    assert not app.state.user


def test_editing_and_saving(app):
    page = app.window.editor
    app.window._edit("Точка")
    assert not app.overlay.isVisible()  # холст не должен быть закрыт прицелом
    page.layers.setters["rays_on"](True)
    page.layers.setters["rays_length"](25)
    assert app.state.draft.ch["rays_length"] == 25 and not app.state.user
    page.try_switch.setChecked(True)
    assert app.overlay.ch["rays_length"] == 25
    page.save()
    assert app.state.selected == "Точка (копия)" and app.state.current["rays_length"] == 25
    app.window.open_page("gallery")
    assert not app.state.try_draft and app.overlay.ch == app.state.current
    QTest.qWait(700)
    assert State.load(app.path).current["rays_length"] == 25


def test_undo_and_redo(app):
    page = app.window.editor
    start = page.draft.ch
    for value in (10, 11, 12):  # движение ползунка — один шаг
        page.apply({"rays_length": value}, "rays_length")
    page.apply({"dot_on": True}, "dot_on")
    assert len(page.past) == 2
    page.undo()
    assert page.draft.ch["rays_length"] == 12 and not page.draft.ch["dot_on"]
    page.undo()
    assert page.draft.ch == start and not page.undo_button.isEnabled()
    page.redo()
    page.redo()
    assert page.draft.ch["dot_on"] and not page.redo_button.isEnabled()


def _at(canvas, x, y):
    """Точка холста в середине пикселя экрана (x, y) относительно центра."""
    o, ratio = canvas._origin(), canvas.devicePixelRatioF()
    return QPointF((o.x() + (x + 0.5) * canvas.zoom) / ratio,
                   (o.y() + (y + 0.5) * canvas.zoom) / ratio).toPoint()


def test_drawing_with_the_mouse(app):
    app.window.open_page("editor")
    page, canvas = app.window.editor, app.window.editor.canvas
    QTest.qWait(50)
    canvas.symmetry = "quad"
    left, right = Qt.MouseButton.LeftButton, Qt.MouseButton.RightButton
    QTest.mouseClick(canvas, left, pos=_at(canvas, 4, 2))
    painted = drawing.parse(page.draft.ch["draw_cells"])
    assert set(painted) == {(4, 2), (-5, 2), (4, -3), (-5, -3)} and page.draft.ch["draw_on"]
    QTest.mouseClick(canvas, right, pos=_at(canvas, -5, 2))
    assert page.draft.ch["draw_cells"] == "" and len(page.past) == 2

    canvas.symmetry, canvas.tool, canvas.tone = "none", "line", "2"
    QTest.mousePress(canvas, left, pos=_at(canvas, 0, 0))
    canvas.drag(canvas.cell(QPointF(_at(canvas, 5, 0))))
    canvas.drag(canvas.cell(QPointF(_at(canvas, 0, 3))))
    QTest.mouseRelease(canvas, left, pos=_at(canvas, 0, 3))
    assert drawing.parse(page.draft.ch["draw_cells"]) == dict.fromkeys(
        [(0, 0), (0, 1), (0, 2), (0, 3)], "2")


def test_zoom_keeps_the_point_under_the_cursor(app):
    app.window.open_page("editor")
    canvas = app.window.editor.canvas
    QTest.qWait(50)
    at = QPointF(_at(canvas, 7, -4))
    for step in (1, 1, -1, -1, -1):
        canvas.step_zoom(step, at)
        x, y = canvas.screen_pixel(at)
        assert abs(x - 7) <= 1 and abs(y + 4) <= 1
    canvas.recenter()
    assert canvas.pan == QPointF(0, 0)


def test_unsaved_draft_is_guarded(app, monkeypatch):
    page = app.window.editor
    page.apply({"dot_on": True})
    answers = []
    monkeypatch.setattr(editor, "confirm", lambda *a: answers.append(1) or False)
    assert not page.open("Точка") and not page.start("empty") and len(answers) == 2
    assert page.draft.ch["dot_on"]
    monkeypatch.setattr(editor, "confirm", lambda *a: True)
    assert page.start("empty") and not page.draft.ch["dot_on"]


def test_slider_scale_round_trip():
    guard = QObject()
    for field in model.FIELDS.values():
        if field.kind in ("int", "float"):
            edit = NumberEdit(field, guard)
            assert edit.to_value(0) == pytest.approx(field.lo)
            assert edit.to_value(edit.STEPS) == pytest.approx(field.hi)
            for value in (field.lo, field.default, field.hi):
                edit.set_value(value)
                assert edit.spin.value() == pytest.approx(value)
                assert edit.to_value(edit.slider.value()) == pytest.approx(
                    value, abs=max(field.step * 3, 1))


def test_games_page(app):
    page = app.window.games
    page.title.setText(" DayZ ")
    page.add()
    page.title.setText("  ")
    page.add()
    assert app.state.rules == [{"title": "DayZ", "preset": app.state.selected}]
    page._assign(app.state.rules[0], "Точка")
    assert app.state.active("DayZ") == "Точка"
    page._remove(app.state.rules[0])
    assert not app.state.rules


def test_color_popup(app):
    popup = ColorPopup(app.window, "#ff0000", True)
    seen = []
    popup.picked.connect(seen.append)
    popup._choose("#808080")
    for text in ("00ff0", "00ff00"):  # неполный код пропускается
        popup.hex.setText(text)
        popup._typed(text)
    popup._finish("")
    assert seen == ["#808080", "#00ff00", ""]


def _picture():
    image = QImage(200, 200, QImage.Format.Format_RGB32)
    image.fill(QColor("black"))
    for i in range(40, 160):
        for j in range(95, 105):
            image.setPixelColor(i, j, QColor("#ff2020"))
            image.setPixelColor(j, i, QColor("#ff2020"))
    return image


def test_generation_from_text(app):
    page = app.window.generate
    app.window.open_page("generate")
    assert not app.overlay.isVisible()  # прицел не должен закрывать текст
    page.request.setText("зеленая точка")
    page._copy_prompt()
    assert "зеленая точка" in QGuiApplication.clipboard().text()
    QGuiApplication.clipboard().setText(f"[{prompts.EXAMPLES[0]}, {prompts.EXAMPLES[1]}]")
    page._paste()
    assert len(page.found) == 2 and not page.variants.isHidden()
    page.variants.setCurrentIndex(1)
    page.name.setText("Ромб ИИ")
    page.save()
    assert app.state.selected == "Ромб ИИ" and app.state.current["draw_on"]
    page.save_all()
    assert list(app.state.user) == ["Ромб ИИ", "Неоновый круг", "Пиксельный ромб"]
    page.inbox.setPlainText("ничего")
    page.save()  # ввод еще не обработан: старый результат сохраняться не должен
    assert len(app.state.user) == 3 and not page.save_button.isEnabled()


def test_generation_from_clipboard_image(app):
    page = app.window.generate
    QGuiApplication.clipboard().setImage(_picture())
    page._paste()
    assert page.source is not None and page.chosen.ch["draw_on"]
    page.modes.items["picture"].click()
    preview = page.chosen.ch["image_path"]
    page.save()
    path = app.state.current["image_path"]
    assert path != preview and app.state.current["image_on"]
    page.picture_size.set_value(100)
    assert page.chosen.ch["image_size"] == 100
    assert app.state.current["image_path"] == path and not render.load_image(path).isNull()


def test_generation_from_files(app, tmp_path):
    page = app.window.generate
    _picture().save(str(tmp_path / "крест.png"))
    (tmp_path / "a.svg").write_text('<svg viewBox="0 0 9 9"><circle cx="4" cy="4" r="3" '
                                    'fill="lime"/></svg>', encoding="utf-8")
    (tmp_path / "a.json").write_text(prompts.EXAMPLES[0], encoding="utf-8")
    mime = QMimeData()
    mime.setUrls([QUrl.fromLocalFile(str(tmp_path / "крест.png"))])
    page.inbox.insertFromMimeData(mime)
    assert page.chosen.name == "крест"
    page.open_file(str(tmp_path / "a.svg"))
    assert page.source is not None and page.chosen.ch["color"] == "#00ff00"
    page.open_file(str(tmp_path / "a.json"))
    assert page.source is None and page.chosen.name == "Неоновый круг"
    page.open_file(str(tmp_path / "missing.png"))
    page.clear()
    assert page.chosen is None


def test_generated_crosshair_opens_in_the_constructor(app):
    page = app.window.generate
    page.set_text(prompts.EXAMPLES[1])
    page.construct_button.click()
    assert app.window.stack.currentWidget() is app.window.editor
    assert app.state.draft.name == "Пиксельный ромб"
    assert app.state.draft.changed and not app.state.user


@pytest.mark.parametrize("color", ["#000000", "#ffffff", "#0000ff", "#ffff00", "#400000"])
def test_accent_is_readable(color):
    accent = QColor(theme.accent_for(color))
    assert accent.lightnessF() > 0.5
    assert abs(QColor(theme.readable_on(accent.name())).lightnessF() - accent.lightnessF()) > 0.3


def test_overlay_is_centered_and_passive(app):
    screen = QGuiApplication.primaryScreen()
    _, _, width, height = system.screen_rect(screen)
    app.state.add("Смещенный", model.make(offset_x=30, offset_y=-10))
    app.refresh()
    QTest.qWait(100)
    g, ratio = app.overlay.geometry(), app.overlay.devicePixelRatioF()
    assert g.width() * ratio == pytest.approx(2 * app.overlay.half, abs=1)
    assert g.x() + app.overlay.half == width // 2 + 30
    assert g.y() + app.overlay.half == height // 2 - 10
    assert app.overlay.windowFlags() & Qt.WindowType.WindowTransparentForInput


def test_toggle_and_cycle(app):
    app.on_hotkey("toggle")
    assert not app.overlay.isVisible() and not app.window.visible_switch.isChecked()
    app.on_hotkey("toggle")
    assert app.overlay.isVisible()
    app.on_hotkey("next")
    assert app.state.selected == list(PRESETS)[1]
    assert [c.name for c in app.window.gallery.grid.cards if c.selected] == [app.state.selected]


def test_code_through_clipboard(app):
    app.state.select("Дробовик")
    app.window.gallery._copy()
    app.window.gallery._paste()
    assert app.state.selected == "Импорт" and app.state.current == PRESETS["Дробовик"]
    QGuiApplication.clipboard().setText("мусор")
    app.window.gallery._paste()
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
    preview = app.window.gallery.preview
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
