"""Состояние приложения: прицелы, правила для игр, клавиши. Хранится в JSON."""

from __future__ import annotations

import json
import os
import random
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from . import model
from .presets import PRESETS

DEFAULT_HOTKEYS = {
    "toggle": "Ctrl+F9",
    "previous": "Ctrl+F10",
    "next": "Ctrl+F11",
    "settings": "Ctrl+F8",
}
RANDOM_NAME = "Случайный"
NEW_NAME = "Мой прицел"
MAX_NAME = 60


@dataclass
class Draft:
    """Прицел в работе. Существует отдельно от сохраненных, пока не сохранен."""

    ch: dict[str, Any]
    name: str
    source: str = ""  # имя изменяемого пользовательского прицела; пусто — новый
    changed: bool = False


class State:
    """Сохраненные прицелы меняются только через черновик конструктора."""

    def __init__(self) -> None:
        self.user: dict[str, dict[str, Any]] = {}
        self.selected = next(iter(PRESETS))
        self.visible = True
        self.only_in_games = False
        self.screen = ""  # имя монитора; пусто — основной
        self.rules: list[dict[str, str]] = []  # {"title": ..., "preset": ...}
        self.hotkeys = dict(DEFAULT_HOTKEYS)
        self.draft = Draft(model.make(rays_on=False), NEW_NAME)
        self.try_draft = False  # показывать на экране черновик вместо выбранного прицела

    # --- прицелы ---

    def names(self) -> list[str]:
        return [*PRESETS, *self.user]

    def get(self, name: str) -> dict[str, Any]:
        return self.user[name] if name in self.user else PRESETS[name]

    @property
    def current(self) -> dict[str, Any]:
        return self.get(self.selected)

    def select(self, name: str) -> None:
        self.get(name)
        self.selected = name

    def cycle(self, step: int) -> None:
        names = self.names()
        self.selected = names[(names.index(self.selected) + step) % len(names)]

    def unique(self, base: str) -> str:
        base = base.strip()[:MAX_NAME] or "Прицел"
        name, n, taken = base, 2, set(self.names())
        while name in taken:
            name, n = f"{base} {n}", n + 1
        return name

    def add(self, base: str, ch: dict[str, Any]) -> str:
        name = self.unique(base)
        self.user[name] = model.normalize(ch)
        self.selected = name
        return name

    def open_draft(self, name: str) -> None:
        """Взять прицел в конструктор. Стандартный будет сохранен под новым именем."""
        ch = dict(self.get(name))
        if name in self.user:
            self.draft = Draft(ch, name, source=name)
        else:
            self.draft = Draft(ch, self.unique(f"{name} (копия)"))

    def save_draft(self) -> str:
        """Сохранить черновик и выбрать его. Возвращает имя, под которым он сохранен."""
        d = self.draft
        if d.source in self.user:
            self.user[d.source] = model.normalize(d.ch)
            self.selected = d.source
            if d.name.strip() != d.source:
                self.rename(d.name)
        else:
            self.add(d.name, d.ch)
        d.name = d.source = self.selected
        d.changed = False
        return self.selected

    def duplicate(self) -> str:
        return self.add(f"{self.selected} (копия)", self.current)

    def rename(self, new: str) -> bool:
        new = new.strip()[:MAX_NAME]
        if self.selected not in self.user or not new or new in self.names():
            return False
        old = self.selected
        self.user = {new if k == old else k: v for k, v in self.user.items()}
        for rule in self.rules:
            if rule["preset"] == old:
                rule["preset"] = new
        if self.draft.source == old:
            self.draft.source = self.draft.name = new
        self.selected = new
        return True

    def delete(self) -> bool:
        if self.selected not in self.user:
            return False
        names = self.names()
        index = names.index(self.selected)
        del self.user[self.selected]
        self.rules = [r for r in self.rules if r["preset"] != self.selected]
        if self.draft.source == self.selected:
            self.draft.source, self.draft.changed = "", True
        self.selected = names[index - 1]
        return True

    def randomize(self, rng: random.Random | None = None) -> str:
        """Новый случайный прицел; уже выбранный случайный заменяется на месте."""
        ch = model.randomize(rng)
        if self.selected in self.user and self.selected.startswith(RANDOM_NAME):
            self.user[self.selected] = ch
            return self.selected
        return self.add(RANDOM_NAME, ch)

    # --- выбор для игры ---

    def active(self, title: str | None) -> str | None:
        """Прицел для активного окна; None — не показывать.

        title=None означает, что активно окно самого приложения либо
        определение заголовков недоступно.
        """
        if not self.visible:
            return None
        if title is None:
            return self.selected
        folded = title.casefold()
        for rule in self.rules:
            if rule["title"].casefold() in folded:
                return rule["preset"]
        return None if self.only_in_games else self.selected

    def shown(self, title: str | None, editing: bool) -> dict[str, Any] | None:
        """Что показать на экране с учетом открытого конструктора."""
        if self.visible and self.try_draft:
            return self.draft.ch
        if editing and title is None:
            return None
        name = self.active(title)
        return self.get(name) if name else None

    # --- хранение ---

    def to_dict(self) -> dict[str, Any]:
        return {
            "version": 1,
            "selected": self.selected,
            "visible": self.visible,
            "only_in_games": self.only_in_games,
            "screen": self.screen,
            "rules": self.rules,
            "hotkeys": self.hotkeys,
            "draft": {"name": self.draft.name, "source": self.draft.source,
                      "changed": self.draft.changed, "crosshair": model.diff(self.draft.ch)},
            "crosshairs": {n: model.diff(c) for n, c in self.user.items()},
        }

    @classmethod
    def from_dict(cls, data: Any) -> "State":
        s = cls()
        if not isinstance(data, dict):
            return s
        crosshairs = data.get("crosshairs")
        if isinstance(crosshairs, dict):
            for name, ch in crosshairs.items():
                if name.strip() and name not in PRESETS:
                    s.user[name] = model.normalize(ch)
        if data.get("selected") in s.names():
            s.selected = data["selected"]
        for key in ("visible", "only_in_games"):
            if isinstance(data.get(key), bool):
                setattr(s, key, data[key])
        if isinstance(data.get("screen"), str):
            s.screen = data["screen"]
        rules = data.get("rules")
        for rule in rules if isinstance(rules, list) else ():
            if (isinstance(rule, dict) and isinstance(rule.get("title"), str)
                    and rule["title"].strip() and rule.get("preset") in s.names()):
                s.rules.append({"title": rule["title"], "preset": rule["preset"]})
        hotkeys = data.get("hotkeys")
        if isinstance(hotkeys, dict):
            for action in s.hotkeys:
                if isinstance(hotkeys.get(action), str):
                    s.hotkeys[action] = hotkeys[action]
        draft = data.get("draft")
        if isinstance(draft, dict) and isinstance(draft.get("name"), str):
            s.draft = Draft(model.normalize(draft.get("crosshair")), draft["name"][:MAX_NAME],
                            changed=draft.get("changed") is True)
            if isinstance(draft.get("source"), str) and draft["source"] in s.user:
                s.draft.source = draft["source"]
        return s

    @classmethod
    def load(cls, path: Path) -> "State":
        try:
            return cls.from_dict(json.loads(path.read_text(encoding="utf-8")))
        except FileNotFoundError:
            return cls()
        except (ValueError, RecursionError):
            # Поврежденный файл сохраняется рядом, чтобы его можно было восстановить.
            os.replace(path, path.with_suffix(".damaged.json"))
            return cls()

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.to_dict(), ensure_ascii=False, indent=2),
                       encoding="utf-8")
        os.replace(tmp, path)
