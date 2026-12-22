import json
import random

from crosshair_overlay.presets import PRESETS
from crosshair_overlay.state import State


def test_editing_a_builtin_creates_a_copy():
    s = State()
    original = dict(s.current)
    assert s.edit("rays_length", 20) is True
    assert s.selected == "Классический крест (копия)" and s.current["rays_length"] == 20
    assert PRESETS["Классический крест"] == original
    assert s.edit("rays_length", 21) is False and len(s.user) == 1


def test_unchanged_value_does_not_copy():
    s = State()
    assert s.edit("rays_length", s.current["rays_length"]) is False and not s.user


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
    s.edit("color", "#123456")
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
            "crosshairs": {"Точка": {}, "A": 7, "": {}}, "screen": 3}
    s = State.from_dict(json.loads(json.dumps(data)))
    assert list(s.user) == ["A"] and not s.rules and s.visible is True
    assert s.hotkeys == State().hotkeys and s.screen == ""
