"""Раздел «Конструктор»: черновик, холст с разметкой, параметры слоев."""

from __future__ import annotations

import time

from PySide6.QtCore import QSize, Qt, Signal
from PySide6.QtGui import QKeySequence, QShortcut
from PySide6.QtWidgets import (QButtonGroup, QFrame, QHBoxLayout, QLineEdit, QMenu,
                               QPushButton, QScrollArea, QVBoxLayout, QWidget)

from . import drawing, model, theme
from .canvas import MARKS, TOOLS, Canvas
from .scenes import SCENES
from .state import MAX_NAME, NEW_NAME, Draft, State
from .widgets import (ColorEdit, ColorPopup, Combo, FileEdit, NumberEdit, Preview, Switch,
                      WheelGuard, button, combo, confirm, label)

HISTORY = 200
MERGE_SECONDS = 0.7
TONE_KEYS = ("color", "draw_c1", "draw_c2", "draw_c3")


class SectionCard(QFrame):
    """Раздел параметров. Содержимое раскрывается нажатием на заголовок."""

    def __init__(self, section: model.Section) -> None:
        super().__init__()
        self.setObjectName("panel")
        column = QVBoxLayout(self)
        column.setContentsMargins(14, 8, 14, 8)
        column.setSpacing(6)
        head = QHBoxLayout()
        self.title = QPushButton(section.title)
        self.title.setCursor(Qt.CursorShape.PointingHandCursor)
        self.title.setIconSize(QSize(14, 14))
        self.title.setStyleSheet("QPushButton{background:transparent;border:0;padding:6px 0;"
                                 "text-align:left} QPushButton:focus{color:" + theme.TEXT +
                                 ";text-decoration:underline}")
        self.title.clicked.connect(lambda: self.expand(self.body.isHidden()))
        head.addWidget(self.title, 1)
        self.switch = None
        if section.toggle:
            self.switch = Switch()
            self.switch.setAccessibleName(section.title)
            head.addWidget(self.switch)
        column.addLayout(head)
        self.body = QWidget()
        self.body.setObjectName("clear")
        self.form = QVBoxLayout(self.body)
        self.form.setContentsMargins(0, 2, 0, 8)
        self.form.setSpacing(8)
        column.addWidget(self.body)
        self.expand(False)

    def expand(self, on: bool) -> None:
        self.body.setVisible(on)
        self.title.setIcon(theme.icon("down" if on else "right", theme.MUTED))


class Layers(QScrollArea):
    """Все параметры прицела, построенные по model.SPEC."""

    edited = Signal(str, object)

    def __init__(self) -> None:
        super().__init__()
        self.setWidgetResizable(True)
        self.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        self.setters = {}
        self.cards = {}
        self.colors = []
        self.loading = False
        self.guard = WheelGuard(self)
        body = QWidget()
        body.setObjectName("clear")
        column = QVBoxLayout(body)
        column.setContentsMargins(0, 0, 6, 0)
        column.setSpacing(8)
        for section in model.SPEC:
            card = SectionCard(section)
            self.cards[section.title] = card
            if card.switch:
                self.setters[section.toggle] = card.switch.setChecked
                card.switch.toggled.connect(
                    lambda on, k=section.toggle, c=card: self._switched(k, on, c))
            for field in section.fields:
                if field.key != section.toggle and field.kind != "cells":
                    self._add(card.form, field)
            column.addWidget(card)
        column.addStretch(1)
        self.setWidget(body)
        self.cards["Общие"].expand(True)

    def _switched(self, key: str, on: bool, card: SectionCard) -> None:
        if not self.loading:
            card.expand(on)
        self._emit(key, on)

    def _add(self, form: QVBoxLayout, field: model.Field) -> None:
        emit = lambda value, k=field.key: self._emit(k, value)  # noqa: E731
        if field.kind == "bool":
            editor = Switch(field.label)
            editor.toggled.connect(emit)
            self.setters[field.key] = editor.setChecked
            form.addWidget(editor)
        else:
            if field.kind == "choice":
                editor = combo(field.choices)
                editor.installEventFilter(self.guard)
                editor.setAccessibleName(field.label)
                editor.currentIndexChanged.connect(
                    lambda _i, e=editor, send=emit: send(e.currentData()))
                self.setters[field.key] = lambda v, e=editor: e.setCurrentIndex(e.findData(v))
            else:
                if field.kind == "color":
                    editor = ColorEdit(field)
                    self.colors.append(editor)
                elif field.kind == "file":
                    editor = FileEdit()
                else:
                    editor = NumberEdit(field, self.guard)
                editor.changed.connect(emit)
                self.setters[field.key] = editor.set_value
            row = QHBoxLayout() if field.kind == "color" else QVBoxLayout()
            row.setSpacing(2 if isinstance(row, QVBoxLayout) else 10)
            row.addWidget(label(field.label, "muted"))
            row.addWidget(editor)
            if isinstance(row, QHBoxLayout):
                editor.setFixedWidth(136)
            form.addLayout(row)
        editor.setToolTip(field.tip)

    def _emit(self, key: str, value) -> None:
        if not self.loading:
            self.edited.emit(key, value)

    def load(self, ch: dict) -> None:
        self.loading = True
        try:
            for key, setter in self.setters.items():
                setter(ch[key])
            for editor in self.colors:
                editor.set_main(ch["color"])
        finally:
            self.loading = False


class EditorPage(QWidget):
    changed = Signal()   # изменен черновик или его показ на экране
    saved = Signal()     # черновик записан в сохраненные прицелы
    message = Signal(str)

    def __init__(self, state: State) -> None:
        super().__init__()
        self.state = state
        self.past: list[dict] = []
        self.future: list[dict] = []
        self.last_edit = ("", 0.0)
        page = QVBoxLayout(self)
        page.setContentsMargins(26, 18, 20, 18)
        page.setSpacing(12)
        page.addLayout(self._build_head())
        body = QHBoxLayout()
        body.setSpacing(12)
        body.addWidget(self._build_tools())
        center = QVBoxLayout()
        center.setSpacing(8)
        self.canvas = Canvas()
        self.canvas.drawn.connect(self._drawn)
        center.addWidget(self.canvas, 1)
        center.addLayout(self._build_foot())
        body.addLayout(center, 1)
        side = QVBoxLayout()
        side.setSpacing(10)
        self.preview = Preview(zoom=1)
        self.preview.setFixedSize(306, 132)
        self.preview.setToolTip("Натуральный размер. Удерживайте кнопки мыши, чтобы проверить "
                                "реакцию на стрельбу и прицеливание.")
        side.addWidget(self.preview)
        self.layers = Layers()
        self.layers.setFixedWidth(316)
        self.layers.edited.connect(lambda key, value: self.apply({key: value}, key))
        side.addWidget(self.layers, 1)
        body.addLayout(side)
        page.addLayout(body, 1)

        for keys, slot in (("Ctrl+Z", self.undo), ("Ctrl+Y", self.redo),
                           ("Ctrl+Shift+Z", self.redo), ("Ctrl+S", self.save),
                           ("Escape", self.canvas.cancel)):
            QShortcut(QKeySequence(keys), self, slot,
                      context=Qt.ShortcutContext.WidgetWithChildrenShortcut)
        self.load()

    # --- построение ---

    def _build_head(self) -> QHBoxLayout:
        row = QHBoxLayout()
        row.setSpacing(8)
        self.name = QLineEdit()
        self.name.setObjectName("title")
        self.name.setMaxLength(MAX_NAME)
        self.name.setPlaceholderText("Название прицела")
        self.name.setAccessibleName("Название прицела")
        self.name.setMinimumWidth(150)
        self.name.textEdited.connect(self._renamed)
        row.addWidget(self.name, 1)
        self.note = label("", "muted")
        row.addWidget(self.note)
        row.addSpacing(6)
        self.try_switch = Switch("На экране")
        self.try_switch.setToolTip("Показывать черновик поверх экрана и игры, не сохраняя его.")
        self.try_switch.setFixedWidth(118)
        self.try_switch.toggled.connect(self._try)
        row.addWidget(self.try_switch)
        self.undo_button = button("", self.undo, "undo", "icon", "Отменить (Ctrl+Z)")
        self.redo_button = button("", self.redo, "redo", "icon", "Повторить (Ctrl+Y)")
        row.addWidget(self.undo_button)
        row.addWidget(self.redo_button)
        new = button("Новый", None, "plus")
        menu = QMenu(new)
        menu.addAction("Пустой", lambda: self.start("empty"))
        menu.addAction("На основе выбранного", lambda: self.start("copy"))
        menu.addAction("Случайный", lambda: self.start("random"))
        new.clicked.connect(lambda: menu.exec(new.mapToGlobal(new.rect().bottomLeft())))
        self.new_menu = menu
        row.addWidget(new)
        self.save_button = button("Сохранить", self.save, name="primary", tip="Сохранить (Ctrl+S)")
        row.addWidget(self.save_button)
        return row

    def _build_tools(self) -> QFrame:
        panel = QFrame()
        panel.setObjectName("panel")
        panel.setFixedWidth(56)
        column = QVBoxLayout(panel)
        column.setContentsMargins(8, 8, 8, 8)
        column.setSpacing(4)
        self.tools = {}
        group = QButtonGroup(self)
        for key, text, hotkey in TOOLS:
            item = button("", lambda k=key: self._tool(k), name="tool",
                          tip=f"{text} ({hotkey}). Правая кнопка мыши стирает.")
            item.setCheckable(True)
            item.setIconSize(QSize(20, 20))
            group.addButton(item)
            self.tools[key] = item
            column.addWidget(item)
            QShortcut(QKeySequence(hotkey), self, lambda k=key: self._tool(k),
                      context=Qt.ShortcutContext.WidgetWithChildrenShortcut)
        column.addSpacing(10)
        self.tones = []
        for i, key in enumerate(TONE_KEYS):
            item = button("", lambda n=i: self._tone(n), tip="Цвет рисунка. Повторное нажатие "
                          "открывает палитру.")
            item.setFixedSize(40, 28)
            self.tones.append(item)
            column.addWidget(item)
        column.addStretch(1)
        column.addWidget(button("", self._clear, "trash", "tool", "Очистить рисунок"))
        return panel

    def _build_foot(self) -> QVBoxLayout:
        foot = QVBoxLayout()
        foot.setSpacing(6)
        row = QHBoxLayout()
        row.setSpacing(2)
        self.marks = {}
        for key, text in MARKS:
            chip = button(text, name="chip")
            chip.setCheckable(True)
            chip.setChecked(key in self.canvas.marks)
            chip.toggled.connect(lambda on, k=key: self._mark(k, on))
            self.marks[key] = chip
            row.addWidget(chip)
        row.addStretch(1)
        foot.addLayout(row)
        row = QHBoxLayout()
        row.setSpacing(8)
        row.addWidget(label("Симметрия", "muted"))
        self.symmetry: Combo = combo(drawing.SYMMETRIES, "quad")
        self.symmetry.currentIndexChanged.connect(self._symmetry)
        row.addWidget(self.symmetry)
        row.addWidget(label("Фон", "muted"))
        backdrop = combo(SCENES, self.canvas.backdrop)
        backdrop.currentIndexChanged.connect(lambda: self._backdrop(backdrop.currentData()))
        row.addWidget(backdrop)
        row.addStretch(1)
        foot.addLayout(row)
        self._symmetry()
        self._tool("brush")
        return foot

    # --- черновик ---

    @property
    def draft(self) -> Draft:
        return self.state.draft

    def load(self) -> None:
        """Показать черновик целиком; история начинается заново."""
        self.past.clear()
        self.future.clear()
        self.last_edit = ("", 0.0)
        self.name.setText(self.draft.name)
        self._show()

    def _show(self) -> None:
        ch = self.draft.ch
        self.layers.load(ch)
        self.canvas.set_crosshair(ch)
        self.preview.set_crosshair(ch)
        self._show_tones()
        self._show_status()

    def _show_status(self) -> None:
        d = self.draft
        self.note.setText("Не сохранен" if d.changed else "Сохранен" if d.source else "Новый")
        self.undo_button.setEnabled(bool(self.past))
        self.redo_button.setEnabled(bool(self.future))
        self.save_button.setEnabled((d.changed or not d.source) and bool(d.name.strip()))

    def _show_tones(self) -> None:
        for i, item in enumerate(self.tones):
            active = str(i) == self.canvas.tone
            item.setStyleSheet(
                f"background:{self.draft.ch[TONE_KEYS[i]]};border-radius:7px;padding:0;"
                f"border:{3 if active else 1}px solid {theme.TEXT if active else theme.HOVER}")

    def apply(self, changes: dict, merge: str = "") -> None:
        """Изменить черновик. Частые правки одного параметра объединяются в один шаг."""
        old = self.draft.ch
        new = old | {k: model.FIELDS[k].clean(v) for k, v in changes.items()}
        if new == old:
            return
        now = time.monotonic()
        if not (merge and self.past and self.last_edit[0] == merge
                and now - self.last_edit[1] < MERGE_SECONDS):
            self.past.append(old)
            del self.past[:-HISTORY]
        self.last_edit = (merge, now)
        self.future.clear()
        self._replace(new)

    def _replace(self, ch: dict) -> None:
        self.draft.ch = ch
        self.draft.changed = True
        self._show()
        self.changed.emit()

    def undo(self) -> None:
        if self.past:
            self.future.append(self.draft.ch)
            self.last_edit = ("", 0.0)
            self._replace(self.past.pop())

    def redo(self) -> None:
        if self.future:
            self.past.append(self.draft.ch)
            self.last_edit = ("", 0.0)
            self._replace(self.future.pop())

    def _may_discard(self) -> bool:
        return not self.draft.changed or confirm(
            self, "Заменить черновик?", f"В «{self.draft.name}» есть несохраненные изменения. "
            "Они будут потеряны.", "Заменить")

    def start(self, kind: str) -> bool:
        """Начать новый прицел: empty, copy или random."""
        if not self._may_discard():
            return False
        if kind == "copy":
            name = f"{self.state.selected} (копия)"
            ch = dict(self.state.current)
        else:
            name = NEW_NAME
            ch = model.randomize() if kind == "random" else model.make(rays_on=False)
        self.state.draft = Draft(ch, self.state.unique(name), changed=kind == "random")
        self.load()
        self.changed.emit()
        return True

    def begin(self, ch: dict, name: str) -> bool:
        """Взять в работу готовый, еще не сохраненный прицел."""
        if not self._may_discard():
            return False
        self.state.draft = Draft(dict(ch), self.state.unique(name), changed=True)
        self.load()
        self.changed.emit()
        return True

    def open(self, name: str) -> bool:
        """Открыть сохраненный прицел. False, если пользователь оставил прежний черновик."""
        if self.draft.source == name and name in self.state.user:
            return True
        if not self._may_discard():
            return False
        self.state.open_draft(name)
        self.load()
        self.changed.emit()
        return True

    def save(self) -> None:
        if not self.save_button.isEnabled():
            return
        wanted = self.draft.name.strip()
        name = self.state.save_draft()
        self.name.setText(name)
        self._show_status()
        self.saved.emit()
        self.message.emit(f"Сохранено и выбрано: {name}" if name == wanted
                          else f"Имя занято. Сохранено как: {name}")

    # --- действия ---

    def _renamed(self, text: str) -> None:
        self.draft.name = text
        self.draft.changed = True
        self._show_status()
        self.changed.emit()

    def _try(self, on: bool) -> None:
        self.state.try_draft = on
        self.changed.emit()

    def _drawn(self, cells: str) -> None:
        self.apply({"draw_on": True, "draw_cells": cells})

    def _clear(self) -> None:
        self.apply({"draw_cells": ""})

    def _tool(self, key: str) -> None:
        self.canvas.tool = key
        self.tools[key].setChecked(True)
        self.restyle()

    def _tone(self, index: int) -> None:
        if self.canvas.tone == str(index):
            key = TONE_KEYS[index]
            popup = ColorPopup(self, self.draft.ch[key], False)
            popup.picked.connect(lambda value: self.apply({key: value}, key))
            popup.open_under(self.tones[index])
        self.canvas.tone = str(index)
        self._show_tones()

    def _mark(self, key: str, on: bool) -> None:
        (self.canvas.marks.add if on else self.canvas.marks.discard)(key)
        self.canvas.update()

    def _symmetry(self) -> None:
        self.canvas.symmetry = self.symmetry.currentData()
        self.canvas.update()

    def _backdrop(self, name: str) -> None:
        self.canvas.backdrop = name
        self.canvas.update()

    def restyle(self) -> None:
        """Перекрасить значки, лежащие на акцентном цвете."""
        for key, item in self.tools.items():
            item.setIcon(theme.icon(key, theme.TEXT, theme.on_accent))
        self.canvas.update()
