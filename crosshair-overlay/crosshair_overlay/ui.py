"""Главное окно: навигация и разделы."""

from __future__ import annotations

from pathlib import Path

from PySide6.QtCore import QSize, Qt, Signal
from PySide6.QtGui import QGuiApplication, QIcon, QKeySequence
from PySide6.QtWidgets import (QApplication, QButtonGroup, QFrame, QHBoxLayout, QKeySequenceEdit,
                               QLabel, QLineEdit, QMainWindow, QScrollArea, QStackedWidget,
                               QVBoxLayout, QWidget)

from . import system, theme
from .editor import EditorPage
from .gallery import GalleryPage
from .generate import GeneratePage
from .state import State
from .widgets import Combo, Switch, Toast, button, label, thumbnail

HOTKEY_LABELS = {
    "toggle": "Показать или скрыть прицел",
    "previous": "Предыдущий прицел",
    "next": "Следующий прицел",
    "settings": "Открыть это окно",
}
PAGES = (("gallery", "Прицелы"), ("generate", "Генерация"), ("editor", "Конструктор"),
         ("games", "Игры"), ("settings", "Настройки"))


def _page(title: str) -> tuple[QWidget, QVBoxLayout]:
    page = QWidget()
    column = QVBoxLayout(page)
    column.setContentsMargins(26, 22, 26, 22)
    column.setSpacing(14)
    column.addWidget(label(title, "h1"))
    return page, column


def _panel() -> tuple[QFrame, QVBoxLayout]:
    panel = QFrame()
    panel.setObjectName("panel")
    panel.setMaximumWidth(720)
    column = QVBoxLayout(panel)
    column.setContentsMargins(18, 16, 18, 16)
    column.setSpacing(12)
    return panel, column


class GamesPage(QWidget):
    changed = Signal()

    def __init__(self, state: State) -> None:
        super().__init__()
        self.state = state
        outer = QVBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)
        page, column = _page("Игры")
        outer.addWidget(page)
        column.addWidget(label("Свой прицел для каждой игры. Игра определяется по части "
                               "заголовка окна, применяется первое подходящее правило.",
                               "muted", wrap=True))
        panel, box = _panel()
        row = QHBoxLayout()
        self.title = QLineEdit(placeholderText="Часть заголовка окна, например DayZ")
        self.title.returnPressed.connect(self.add)
        row.addWidget(self.title, 1)
        row.addWidget(button("Добавить", self.add, "plus"))
        box.addLayout(row)
        self.only = Switch("Показывать прицел только в играх из списка")
        self.only.toggled.connect(self._only)
        box.addWidget(self.only)
        column.addWidget(panel)
        self.holder = QWidget()
        self.holder.setObjectName("clear")
        self.rows = QVBoxLayout(self.holder)
        self.rows.setContentsMargins(0, 0, 0, 0)
        self.rows.setSpacing(8)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setWidget(self.holder)
        column.addWidget(scroll, 1)

    def reload(self) -> None:
        self.only.blockSignals(True)
        self.only.setChecked(self.state.only_in_games)
        self.only.blockSignals(False)
        while self.rows.count():
            item = self.rows.takeAt(0)
            if item.widget():
                item.widget().hide()
                item.widget().deleteLater()
        icons = {n: QIcon(thumbnail(self.state.get(n), 40)) for n in self.state.names()}
        for rule in self.state.rules:
            self.rows.addWidget(self._row(rule, icons))
        if not self.state.rules:
            self.rows.addWidget(label("Правил пока нет: выбранный прицел показывается везде.",
                                      "muted"))
        self.rows.addStretch(1)

    def _row(self, rule: dict, icons: dict) -> QFrame:
        panel, column = _panel()
        column.setContentsMargins(12, 10, 12, 10)
        row = QHBoxLayout()
        title = QLineEdit(rule["title"])
        title.editingFinished.connect(lambda: self._retitle(rule, title))
        row.addWidget(title, 1)
        choice = Combo()
        choice.setIconSize(QSize(20, 20))
        choice.setMinimumWidth(230)
        for name, icon in icons.items():
            choice.addItem(icon, name)
        choice.setCurrentText(rule["preset"])
        choice.currentTextChanged.connect(lambda name: self._assign(rule, name))
        row.addWidget(choice)
        row.addWidget(button("", lambda: self._remove(rule), "trash", "icon", "Удалить правило"))
        column.addLayout(row)
        return panel

    def add(self) -> None:
        title = self.title.text().strip()
        if title:
            self.state.rules.append({"title": title, "preset": self.state.selected})
            self.title.clear()
            self.reload()
            self.changed.emit()

    def _retitle(self, rule: dict, line: QLineEdit) -> None:
        text = line.text().strip()
        if not text:  # пустая строка совпала бы с любым окном
            line.setText(rule["title"])
        elif text != rule["title"]:
            rule["title"] = text
            self.changed.emit()

    def _assign(self, rule: dict, name: str) -> None:
        rule["preset"] = name
        self.changed.emit()

    def _remove(self, rule: dict) -> None:
        self.state.rules = [r for r in self.state.rules if r is not rule]
        self.reload()
        self.changed.emit()

    def _only(self, on: bool) -> None:
        self.state.only_in_games = on
        self.changed.emit()


class SettingsPage(QWidget):
    changed = Signal()
    hotkeys_changed = Signal()
    quit_requested = Signal()

    def __init__(self, state: State) -> None:
        super().__init__()
        self.state = state
        outer = QVBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)
        page, column = _page("Настройки")
        outer.addWidget(page)

        panel, box = _panel()
        box.addWidget(label("Глобальные клавиши", "h2"))
        self.hotkeys = {}
        for action, text in HOTKEY_LABELS.items():
            row = QHBoxLayout()
            row.addWidget(label(text), 1)
            edit = QKeySequenceEdit(QKeySequence(state.hotkeys[action]))
            edit.setMaximumSequenceLength(1)
            edit.setClearButtonEnabled(True)
            edit.setFixedWidth(200)
            edit.setAccessibleName(text)
            edit.editingFinished.connect(lambda a=action: self._hotkey(a))
            self.hotkeys[action] = edit
            row.addWidget(edit)
            box.addLayout(row)
        self.hotkey_note = label("", "muted", wrap=True)
        box.addWidget(self.hotkey_note)
        column.addWidget(panel)

        panel, box = _panel()
        row = QHBoxLayout()
        row.addWidget(label("Монитор", "h2"), 1)
        self.screens = Combo()
        self.screens.setMinimumWidth(260)
        self.screens.currentIndexChanged.connect(self._screen)
        row.addWidget(self.screens)
        box.addLayout(row)
        column.addWidget(panel)
        app = QGuiApplication.instance()
        app.screenAdded.connect(self.load_screens)
        app.screenRemoved.connect(self.load_screens)
        app.primaryScreenChanged.connect(self.load_screens)
        self.load_screens()

        column.addStretch(1)
        row = QHBoxLayout()
        row.addWidget(button("Завершить приложение", self.quit_requested.emit))
        row.addStretch(1)
        column.addLayout(row)

    def load_screens(self, _screen=None) -> None:
        self.screens.blockSignals(True)
        self.screens.clear()
        self.screens.addItem("Основной", "")
        for s in QGuiApplication.screens():
            _, _, width, height = system.screen_rect(s)
            self.screens.addItem(f"{s.name()} ({width} x {height})", s.name())
        self.screens.setCurrentIndex(max(self.screens.findData(self.state.screen), 0))
        self.screens.blockSignals(False)

    def _screen(self) -> None:
        self.state.screen = self.screens.currentData()
        self.changed.emit()

    def _hotkey(self, action: str) -> None:
        text = self.hotkeys[action].keySequence().toString(
            QKeySequence.SequenceFormat.PortableText)
        if text != self.state.hotkeys[action]:
            self.state.hotkeys[action] = text
            self.hotkeys_changed.emit()
            self.changed.emit()

    def show_errors(self, failed: list[str]) -> None:
        if not system.WINDOWS:
            self.hotkey_note.setText("Глобальные клавиши доступны только в Windows.")
        elif failed:
            names = ", ".join(HOTKEY_LABELS[a].lower() for a in failed)
            self.hotkey_note.setText(
                f"Не назначено: {names}. Сочетание занято или непригодно: "
                "обычной клавише требуется Ctrl или Alt.")
        else:
            self.hotkey_note.setText("Все сочетания назначены.")


class SettingsWindow(QMainWindow):
    changed = Signal()
    hotkeys_changed = Signal()
    quit_requested = Signal()

    def __init__(self, state: State, images: Path) -> None:
        super().__init__()
        self.state = state
        self.hide_on_close = True
        self.setWindowTitle("Crosshair Overlay")
        self.setMinimumSize(1080, 640)
        room = self.screen().availableGeometry()
        self.resize(min(1280, room.width() - 40), min(820, room.height() - 60))

        root = QWidget()
        root.setObjectName("root")
        row = QHBoxLayout(root)
        row.setContentsMargins(0, 0, 0, 0)
        row.setSpacing(0)
        row.addWidget(self._build_nav())
        self.stack = QStackedWidget()
        row.addWidget(self.stack, 1)
        self.setCentralWidget(root)
        self.toast = Toast(self)

        self.gallery = GalleryPage(state)
        self.generate = GeneratePage(state, images)
        self.editor = EditorPage(state)
        self.games = GamesPage(state)
        self.settings = SettingsPage(state)
        self.pages = {"gallery": self.gallery, "generate": self.generate,
                      "editor": self.editor, "games": self.games, "settings": self.settings}
        for page in self.pages.values():
            self.stack.addWidget(page)

        self.gallery.changed.connect(self._selected)
        self.gallery.edit_requested.connect(self._edit)
        self.gallery.create_requested.connect(self._create)
        self.gallery.message.connect(self.toast.say)
        self.generate.saved.connect(self.reload)
        self.generate.construct_requested.connect(self._construct)
        self.generate.message.connect(self.toast.say)
        self.editor.changed.connect(self.changed)
        self.editor.saved.connect(self.reload)
        self.editor.message.connect(self.toast.say)
        self.games.changed.connect(self.changed)
        self.settings.changed.connect(self.changed)
        self.settings.hotkeys_changed.connect(self.hotkeys_changed)
        self.settings.quit_requested.connect(self.quit_requested)
        self.reload(notify=False)
        self.open_page("gallery")

    def _build_nav(self) -> QWidget:
        nav = QWidget()
        nav.setObjectName("nav")
        nav.setAttribute(Qt.WidgetAttribute.WA_StyledBackground)
        nav.setFixedWidth(196)
        column = QVBoxLayout(nav)
        column.setContentsMargins(12, 18, 12, 16)
        column.setSpacing(4)
        brand = QHBoxLayout()
        brand.setContentsMargins(4, 0, 0, 14)
        brand.setSpacing(10)
        self.logo = QLabel()
        self.logo.setFixedSize(36, 36)
        brand.addWidget(self.logo)
        brand.addWidget(label("Crosshair\nOverlay", "brand"), 1)
        column.addLayout(brand)
        self.nav = {}
        group = QButtonGroup(self)
        for key, text in PAGES:
            item = button(f"  {text}", lambda k=key: self.open_page(k), name="nav")
            item.setCheckable(True)
            item.setIconSize(QSize(20, 20))
            group.addButton(item)
            self.nav[key] = item
            column.addWidget(item)
        column.addStretch(1)
        self.visible_switch = Switch("Прицел включен")
        self.visible_switch.toggled.connect(self._visible)
        box = QHBoxLayout()
        box.setContentsMargins(8, 0, 4, 0)
        box.addWidget(self.visible_switch)
        column.addLayout(box)
        return nav

    # --- отображение ---

    @property
    def editing(self) -> bool:
        """Открыт ли раздел, содержимое которого закрывал бы наложенный прицел."""
        return self.isVisible() and self.stack.currentWidget() in (self.editor, self.generate)

    def open_page(self, key: str) -> None:
        if key != "editor":
            self.editor.try_switch.setChecked(False)
        if key == "games":
            self.games.reload()
        self.nav[key].setChecked(True)
        self.stack.setCurrentWidget(self.pages[key])
        self.changed.emit()

    def reload(self, notify: bool = True) -> None:
        """Перечитать состояние целиком."""
        self.visible_switch.blockSignals(True)
        self.visible_switch.setChecked(self.state.visible)
        self.visible_switch.blockSignals(False)
        self.visible_switch.at = float(self.state.visible)
        self.visible_switch.update()
        self._paint_accent()
        self.gallery.reload()
        self.games.reload()
        self.editor._show_status()
        if notify:
            self.changed.emit()

    def _paint_accent(self) -> None:
        """Цвет интерфейса следует за выбранным прицелом."""
        theme.set_accent(QApplication.instance(), self.state.current["color"])
        for key, item in self.nav.items():
            item.setIcon(theme.icon(key, theme.MUTED, theme.accent))
        self.logo.setPixmap(thumbnail(self.state.current, 36))
        self.editor.restyle()

    def _selected(self) -> None:
        self._paint_accent()
        self.gallery.show_selected()
        self.editor._show_status()
        self.changed.emit()

    def show_message(self, text: str) -> None:
        self.toast.say(text)

    def show_hotkey_errors(self, failed: list[str]) -> None:
        self.settings.show_errors(failed)

    # --- действия ---

    def _edit(self, name: str) -> None:
        if self.editor.open(name):
            self.open_page("editor")

    def _construct(self, ch: dict, name: str) -> None:
        if self.editor.begin(ch, name):
            self.open_page("editor")

    def _create(self) -> None:
        if self.editor.start("empty"):
            self.open_page("editor")

    def _visible(self, on: bool) -> None:
        self.state.visible = on
        self.changed.emit()

    def closeEvent(self, event) -> None:
        if self.hide_on_close:
            event.ignore()
            self.editor.try_switch.setChecked(False)
            self.hide()
            self.changed.emit()
        else:
            event.accept()
            self.quit_requested.emit()
