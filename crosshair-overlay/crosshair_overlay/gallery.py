"""Раздел «Прицелы»: карточки и просмотр выбранного прицела."""

from __future__ import annotations

from PySide6.QtCore import QRect, QRectF, Qt, QTimer, Signal
from PySide6.QtGui import QColor, QFontMetrics, QGuiApplication, QPainter, QPen
from PySide6.QtWidgets import QFrame, QHBoxLayout, QScrollArea, QSizePolicy, QVBoxLayout, QWidget

from . import model, render, theme
from .overlay import FRAME_MS, Motion
from .scenes import SCENES
from .state import MAX_NAME, State
from .widgets import Chips, Preview, ask_text, button, confirm, label, paint_card

CARD_WIDTH, CARD_HEIGHT, GAP = 150, 132, 12


class Card(QWidget):
    chosen = Signal(str)
    opened = Signal(str)

    def __init__(self, name: str, ch: dict, own: bool, backdrop: str) -> None:
        super().__init__()
        self.name, self.ch, self.own, self.backdrop = name, ch, own, backdrop
        self.selected = False
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
        self.setAccessibleName(name)
        self.frame = render.Frame()
        self.motion = Motion()
        self.timer = QTimer(self, interval=FRAME_MS * 2)
        self.timer.timeout.connect(self._tick)

    def _tick(self) -> None:
        # Под курсором прицел показывает свою анимацию: выстрел раз в 0.7 с.
        fire = self.motion.clock.elapsed() % 700 < 180
        self.frame = self.motion.step(self.ch, fire, False)
        self.update()

    def enterEvent(self, _event) -> None:
        if render.is_animated(self.ch) or self.ch["fire_on"]:
            self.timer.start()
        self.update()

    def leaveEvent(self, _event) -> None:
        self.timer.stop()
        self.frame = render.Frame()
        self.update()

    def mousePressEvent(self, event) -> None:
        if event.button() == Qt.MouseButton.LeftButton:
            self.chosen.emit(self.name)

    def mouseDoubleClickEvent(self, event) -> None:
        if event.button() == Qt.MouseButton.LeftButton:
            self.opened.emit(self.name)

    def keyPressEvent(self, event) -> None:
        if event.key() in (Qt.Key.Key_Return, Qt.Key.Key_Enter, Qt.Key.Key_Space):
            self.chosen.emit(self.name)
        else:
            super().keyPressEvent(event)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        box = QRectF(self.rect()).adjusted(1, 1, -1, -1)
        lit = self.underMouse() or self.hasFocus()
        p.setPen(QPen(QColor(theme.accent), 2) if self.selected
                 else QPen(QColor(theme.FAINT if lit else theme.PANEL), 1))
        p.setBrush(QColor(theme.RAISED if lit or self.selected else theme.PANEL))
        p.drawRoundedRect(box, 11, 11)
        paint_card(p, self, QRect(5, 5, self.width() - 10, self.height() - 37), self.backdrop,
                   self.ch, 2, self.frame, 7)
        text = QRect(12, self.height() - 31, self.width() - 24, 26)
        if self.own:
            p.setPen(Qt.PenStyle.NoPen)
            p.setBrush(QColor(theme.accent))
            p.drawEllipse(QRectF(text.right() - 6, text.center().y() - 2, 6, 6))
            text.setWidth(text.width() - 14)
        p.setPen(QColor(theme.TEXT if lit or self.selected else theme.MUTED))
        name = QFontMetrics(self.font()).elidedText(self.name, Qt.TextElideMode.ElideRight,
                                                    text.width())
        p.drawText(text, Qt.AlignmentFlag.AlignVCenter | Qt.AlignmentFlag.AlignLeft, name)


class CardGrid(QWidget):
    """Карточки равной ширины, заполняющие строку целиком."""

    def __init__(self) -> None:
        super().__init__()
        self.setObjectName("clear")
        self.cards: list[Card] = []

    def fill(self, cards: list[Card]) -> None:
        for card in self.cards:
            card.hide()
            card.deleteLater()
        self.cards = cards
        for card in cards:
            card.setParent(self)
            card.show()
        self.arrange()

    def arrange(self) -> None:
        columns = max(1, (self.width() + GAP) // (CARD_WIDTH + GAP))
        width = (self.width() - GAP * (columns - 1)) / columns
        for i, card in enumerate(self.cards):
            left = round(i % columns * (width + GAP))
            card.setGeometry(left, i // columns * (CARD_HEIGHT + GAP), round(width), CARD_HEIGHT)
        rows = -(-len(self.cards) // columns)
        self.setMinimumHeight(max(rows * (CARD_HEIGHT + GAP) - GAP, 0))

    def resizeEvent(self, _event) -> None:
        self.arrange()


class GalleryPage(QWidget):
    changed = Signal()          # выбран или изменен сохраненный прицел
    edit_requested = Signal(str)
    create_requested = Signal()
    message = Signal(str)

    def __init__(self, state: State) -> None:
        super().__init__()
        self.state = state
        self.shown = "all"
        page = QVBoxLayout(self)
        page.setContentsMargins(26, 22, 26, 22)
        page.setSpacing(16)

        head = QHBoxLayout()
        head.addWidget(label("Прицелы", "h1"))
        head.addSpacing(14)
        self.filter = Chips((("all", "Все"), ("built", "Стандартные"), ("own", "Мои")), "all")
        self.filter.changed.connect(self._filter)
        head.addWidget(self.filter)
        head.addStretch(1)
        head.addWidget(button("Случайный", self._randomize, "dice"))
        head.addWidget(button("Вставить код", self._paste, "paste"))
        self.create_button = button("Создать", self.create_requested.emit, "plus", "primary")
        head.addWidget(self.create_button)
        page.addLayout(head)

        body = QHBoxLayout()
        body.setSpacing(18)
        self.grid = CardGrid()
        self.scroll = QScrollArea()
        self.scroll.setWidgetResizable(True)
        self.scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        self.scroll.setWidget(self.grid)
        left = QVBoxLayout()
        left.addWidget(self.scroll, 1)
        self.empty = label("Своих прицелов пока нет. Создайте первый в конструкторе.", "muted")
        self.empty.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.empty.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)
        left.addWidget(self.empty, 1)
        body.addLayout(left, 1)
        body.addWidget(self._build_side())
        page.addLayout(body, 1)

    def _build_side(self) -> QFrame:
        side = QFrame()
        side.setObjectName("panel")
        side.setFixedWidth(318)
        column = QVBoxLayout(side)
        column.setContentsMargins(14, 14, 14, 14)
        column.setSpacing(12)
        self.preview = Preview(zoom=2)
        self.preview.setMinimumHeight(180)
        self.preview.setToolTip("Удерживайте кнопки мыши, чтобы проверить реакцию "
                                "на стрельбу и прицеливание.")
        column.addWidget(self.preview, 1)
        for part in (SCENES[:3], SCENES[3:]):
            chips = Chips(part, part[0][0])
            chips.changed.connect(self._scene)
            chips.group.setExclusive(False)
            column.addWidget(chips)
            self.scene_chips = getattr(self, "scene_chips", {}) | chips.items
        self._mark_scene()
        self.name = label("", "h2", wrap=True)
        self.kind = label("", "muted", wrap=True)
        column.addWidget(self.name)
        column.addWidget(self.kind)
        column.addWidget(button("Открыть в конструкторе",
                                lambda: self.edit_requested.emit(self.state.selected), "editor"))
        row = QHBoxLayout()
        row.addWidget(button("Код", self._copy, "copy", tip="Скопировать код прицела"), 1)
        row.addWidget(button("Дубль", self._duplicate, "plus", tip="Создать копию"), 1)
        column.addLayout(row)
        row = QHBoxLayout()
        self.rename_button = button("Имя", self._rename, "edit", tip="Переименовать")
        self.delete_button = button("Удалить", self._delete, "trash", "danger")
        row.addWidget(self.rename_button, 1)
        row.addWidget(self.delete_button, 1)
        column.addLayout(row)
        return side

    # --- отображение ---

    def reload(self) -> None:
        names = [n for n in self.state.names()
                 if self.shown == "all" or (n in self.state.user) == (self.shown == "own")]
        cards = []
        for name in names:
            card = Card(name, self.state.get(name), name in self.state.user,
                        self.preview.backdrop)
            card.chosen.connect(self.choose)
            card.opened.connect(self.edit_requested)
            cards.append(card)
        self.grid.fill(cards)
        self.scroll.setVisible(bool(cards))
        self.empty.setVisible(not cards)
        self.show_selected()

    def show_selected(self) -> None:
        name = self.state.selected
        own = name in self.state.user
        for card in self.grid.cards:
            if card.selected != (card.name == name):
                card.selected = card.name == name
                card.update()
            if card.selected:
                QTimer.singleShot(0, card, lambda c=card: self.scroll.ensureWidgetVisible(c))
        self.preview.set_crosshair(self.state.current)
        self.name.setText(name)
        self.kind.setText("Свой прицел" if own
                          else "Стандартный. Конструктор откроет его копию.")
        self.rename_button.setEnabled(own)
        self.delete_button.setEnabled(own)
        self.create_button.setIcon(theme.icon("plus", theme.on_accent))

    def _mark_scene(self) -> None:
        for key, chip in self.scene_chips.items():
            chip.setChecked(key == self.preview.backdrop)

    # --- действия ---

    def choose(self, name: str) -> None:
        self.state.select(name)
        self.changed.emit()

    def _filter(self, value: str) -> None:
        self.shown = value
        self.reload()

    def _scene(self, name: str) -> None:
        self.preview.set_backdrop(name)
        self._mark_scene()
        for card in self.grid.cards:
            card.backdrop = name
            card.update()

    def _updated(self, text: str) -> None:
        self.reload()
        self.changed.emit()
        self.message.emit(text)

    def _randomize(self) -> None:
        self.state.randomize()
        self._updated("Повторное нажатие заменит этот прицел. Чтобы сохранить, смените имя.")

    def _duplicate(self) -> None:
        self._updated(f"Создана копия: {self.state.duplicate()}")

    def _copy(self) -> None:
        QGuiApplication.clipboard().setText(model.encode(self.state.current))
        self.message.emit("Код скопирован. Собственное изображение в него не входит.")

    def _paste(self) -> None:
        try:
            ch = model.decode(QGuiApplication.clipboard().text())
        except ValueError as exc:
            self.message.emit(f"В буфере обмена нет кода прицела. {exc}")
            return
        self._updated(f"Добавлен прицел: {self.state.add('Импорт', ch)}")

    def _rename(self) -> None:
        name = ask_text(self, "Новое имя", self.state.selected, "Переименовать")
        if name is None or name == self.state.selected:
            return
        if self.state.rename(name):
            self._updated("Имя изменено.")
        else:
            self.message.emit(f"Имя пусто или занято. Длина: до {MAX_NAME} знаков.")

    def _delete(self) -> None:
        name = self.state.selected
        if confirm(self, "Удалить прицел?", f"«{name}» будет удален без возможности "
                   "восстановления, вместе с правилами для игр.", "Удалить"):
            self.state.delete()
            self._updated(f"Удален: {name}")
