import json
import random

from crosshair_overlay.presets import PRESETS
from crosshair_overlay.state import State


def test_builtin_opens_as_a_copy():
    s = State()
    original = dict(s.current)
    s.open_draft(s.selected)
    s.draft.ch["rays_length"] = 20
    assert not s.user and PRESETS[s.selected] == original
    assert s.save_draft() == "Классический крест (копия)" == s.selected
    assert s.current["rays_length"] == 20 and PRESETS["Классический крест"] == original


def test_own_crosshair_changes_only_on_save():
    s = State()
    name = s.duplicate()
    s.rules = [{"title": "a", "preset": name}]
    s.open_draft(name)
    s.draft.ch["rays_length"] = 30
    assert s.get(name)["rays_length"] == 8
    s.draft.name = "Новое имя"
    assert s.save_draft() == "Новое имя" and list(s.user) == ["Новое имя"]
    assert s.current["rays_length"] == 30 and s.rules[0]["preset"] == "Новое имя"
    s.draft.ch["rays_length"] = 31  # после сохранения черновик снова независим
    assert s.current["rays_length"] == 30


def test_draft_with_taken_name():
    s = State()
    s.draft.name = "Точка"
    assert s.save_draft() == "Точка 2"
    s.draft.name = "Дробовик"
    assert s.save_draft() == "Точка 2" == s.draft.name


def test_draft_outlives_its_source():
    s = State()
    s.open_draft(s.duplicate())
    s.rename("Другое")
    assert s.draft.source == s.draft.name == "Другое"
    s.delete()
    assert s.draft.source == "" and s.draft.changed
    assert s.save_draft() == "Другое"


def test_what_is_shown():
    s = State()
    s.draft.ch["color"] = "#123456"
    assert s.shown(None, False) == s.current
    assert s.shown(None, True) is None and s.shown("Игра", True) == s.current
    s.try_draft = True
    assert s.shown(None, True) is s.draft.ch and s.shown("Игра", False) is s.draft.ch
    s.visible = False
    assert s.shown(None, True) is None


def test_cycle_wraps():
    s = State()
    s.cycle(-1)
    assert s.selected == list(PRESETS)[-1]
    s.cycle(1)
    assert s.selected == list(PRESETS)[0]


def test_rename_and_delete_update_rules():
    s = State()
    s.duplicate()
    s.rules.append({"title": "game", "preset": s.selected})
    assert not s.rename("Точка") and not s.rename("  ")
    assert s.rename("Мой") and s.rules[0]["preset"] == "Мой"
    assert s.delete() and not s.rules and s.selected == list(PRESETS)[-1]
    assert not s.delete() and not s.rename("X")


def test_random_replaces_itself():
    s = State()
    s.randomize(random.Random(1))
    first = dict(s.current)
    s.randomize(random.Random(2))
    assert len(s.user) == 1 and s.current != first


def test_active_rules():
    s = State()
    s.rules = [{"title": "strike", "preset": "Точка"}]
    assert s.active("Counter-STRIKE 2") == "Точка"
    assert s.active("Блокнот") == s.selected
    s.only_in_games = True
    assert s.active("Блокнот") is None and s.active("") is None
    assert s.active(None) == s.selected
    s.visible = False
    assert s.active("Counter-Strike 2") is None


def test_save_and_load(tmp_path):
    path = tmp_path / "sub" / "settings.json"
    s = State()
    s.draft.ch["color"] = "#123456"
    s.save_draft()
    s.draft.ch["draw_cells"], s.draft.changed = "0..1", True
    s.rules = [{"title": "a", "preset": s.selected}]
    s.hotkeys["next"] = ""
    s.save(path)
    assert State.load(path).to_dict() == s.to_dict()
    assert [p.name for p in path.parent.iterdir()] == ["settings.json"]


def test_damaged_file_is_kept(tmp_path):
    path = tmp_path / "settings.json"
    path.write_text("{oops", encoding="utf-8")
    assert State.load(path).to_dict() == State().to_dict()
    assert (tmp_path / "settings.damaged.json").read_text(encoding="utf-8") == "{oops"


def test_foreign_data_is_filtered():
    data = {"selected": [], "visible": "no", "rules": [1, {"title": " ", "preset": "Точка"},
            {"title": "x", "preset": "нет"}], "hotkeys": {"next": 5, "evil": "A"},
            "crosshairs": {"Точка": {}, "A": 7, "": {}}, "screen": 3,
            "draft": {"name": "D", "source": "нет", "crosshair": 5}}
    s = State.from_dict(json.loads(json.dumps(data)))
    assert list(s.user) == ["A"] and not s.rules and s.visible is True
    assert s.hotkeys == State().hotkeys and s.screen == ""
    assert s.draft.name == "D" and s.draft.source == ""
