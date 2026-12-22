"""Окно настроек. Форма параметров строится по model.SPEC."""

from __future__ import annotations

from PySide6.QtCore import QEvent, QObject, QRect, QSize, Qt, QTimer, Signal
from PySide6.QtGui import (QColor, QGuiApplication, QIcon, QImage, QKeySequence, QLinearGradient,
                           QPainter, QPalette, QPixmap)
from PySide6.QtWidgets import (QAbstractItemView, QCheckBox, QColorDialog, QComboBox,
                               QDoubleSpinBox, QFileDialog, QFormLayout, QGroupBox, QHBoxLayout,
                               QHeaderView, QInputDialog, QKeySequenceEdit, QLabel, QLineEdit,
                               QListWidget, QListWidgetItem, QMainWindow, QMessageBox,
                               QPushButton, QScrollArea, QSizePolicy, QSlider, QSpinBox,
                               QTableWidget, QTableWidgetItem, QTabWidget, QVBoxLayout, QWidget)

from . import model, render, system
from .overlay import FRAME_MS, Motion
from .state import MAX_NAME, State

HOTKEY_LABELS = {
    "toggle": "Показать или скрыть прицел",
    "previous": "Предыдущий прицел",
    "next": "Следующий прицел",
    "settings": "Открыть настройки",
}
BACKDROPS = (("Темный", "dark"), ("Светлый", "light"), ("Сцена", "scene"), ("Трава", "grass"))


def apply_theme(app) -> None:
    app.setStyle("Fusion")
    pal = QPalette()
    role = QPalette.ColorRole
    for r, c in ((role.Window, "#1d2024"), (role.Base, "#15171a"), (role.AlternateBase, "#1d2024"),
                 (role.Button, "#2a2e34"), (role.ToolTipBase, "#2a2e34"),
                 (role.Highlight, "#2f6f9f")):
        pal.setColor(r, QColor(c))
    for r in (role.WindowText, role.Text, role.ButtonText, role.ToolTipText,
              role.HighlightedText, role.BrightText):
        pal.setColor(r, QColor("#e3e6ea"))
    pal.setColor(role.PlaceholderText, QColor("#8b929b"))
    for r in (role.WindowText, role.Text, role.ButtonText):
        pal.setColor(QPalette.ColorGroup.Disabled, r, QColor("#6d747d"))
    app.setPalette(pal)
    # Рамка снятого флажка в Fusion почти сливается с темным фоном.
    app.setStyleSheet(
        "QCheckBox::indicator:unchecked, QGroupBox::indicator:unchecked {"
        "width:11px; height:11px; border:1px solid #8b929b; border-radius:2px;"
        "background:#15171a}")


def thumbnail(ch: dict, side: int) -> QPixmap:
    """Миниатюра. Очень крупный прицел обрезается: при полном уменьшении он не виден."""
    pix = QPixmap(side, side)
    pix.fill(QColor("#3a4149"))
    p = QPainter(pix)
    p.translate(side // 2, side // 2)
    k = min(1.0, max(0.5, side / 2 / render.extent(ch)))
    p.scale(k, k)
    render.draw(p, ch)
    p.end()
    return pix


class WheelGuard(QObject):
    """Прокрутка формы не должна менять значения под курсором."""

    def eventFilter(self, obj, event):
        if event.type() == QEvent.Type.Wheel and not obj.hasFocus():
            event.ignore()
            return True
        return False


class NumberEdit(QWidget):
    changed = Signal(object)

    def __init__(self, field: model.Field, guard: QObject) -> None:
        super().__init__()
        self.k = 1 if field.kind == "int" else round(1 / field.step)
        self.slider = QSlider(Qt.Orientation.Horizontal)
        self.slider.setRange(round(field.lo * self.k), round(field.hi * self.k))
        self.spin = QSpinBox() if field.kind == "int" else QDoubleSpinBox()
        if field.kind == "float":
            self.spin.setDecimals(2 if field.step < 0.1 else 1)
        self.spin.setRange(field.lo, field.hi)
        self.spin.setSingleStep(field.step)
        self.spin.setKeyboardTracking(False)
        self.spin.setFixedWidth(92)
        if field.unit:
            self.spin.setSuffix(f" {field.unit}")
        row = QHBoxLayout(self)
        row.setContentsMargins(0, 0, 0, 0)
        row.addWidget(self.slider, 1)
        row.addWidget(self.spin)
        for item in (self.slider, self.spin):
            item.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
            item.installEventFilter(guard)
        self.slider.valueChanged.connect(self._slid)
        self.spin.valueChanged.connect(self._typed)

    def _slid(self, value: int) -> None:
        self.spin.setValue(value if self.k == 1 else value / self.k)

    def _typed(self, value) -> None:
        self.slider.blockSignals(True)
        self.slider.setValue(round(value * self.k))
        self.slider.blockSignals(False)
        self.changed.emit(value)

    def set_value(self, value) -> None:
        self.spin.setValue(value)


class ColorEdit(QWidget):
    changed = Signal(object)

    def __init__(self, field: model.Field) -> None:
        super().__init__()
        self.field = field
        self.value = field.default
        row = QHBoxLayout(self)
        row.setContentsMargins(0, 0, 0, 0)
        self.button = QPushButton()
        self.button.clicked.connect(self._pick)
        row.addWidget(self.button, 1)
        self.reset = None
        if field.optional:
            self.reset = QPushButton("Основной")
            self.reset.setToolTip("Использовать основной цвет прицела")
            self.reset.clicked.connect(lambda: self._apply(""))
            row.addWidget(self.reset)
        self.set_value(self.value)

    def _pick(self) -> None:
        color = QColorDialog.getColor(QColor(self.value or "#ffffff"), self, self.field.label)
        if color.isValid():
            self._apply(color.name())

    def _apply(self, value: str) -> None:
        self.set_value(value)
        self.changed.emit(value)

    def set_value(self, value: str) -> None:
        self.value = value
        if value:
            text = "#000000" if QColor(value).lightnessF() > 0.45 else "#ffffff"
            self.button.setStyleSheet(
                f"background:{value};color:{text};border:1px solid #555;padding:4px")
            self.button.setText(value.upper())
        else:
            self.button.setStyleSheet("padding:4px")
            self.button.setText("Как основной")
        if self.reset:
            self.reset.setEnabled(bool(value))


class FileEdit(QWidget):
    changed = Signal(object)

    def __init__(self) -> None:
        super().__init__()
        row = QHBoxLayout(self)
        row.setContentsMargins(0, 0, 0, 0)
        self.line = QLineEdit(readOnly=True, placeholderText="Файл не выбран")
        browse = QPushButton("Выбрать")
        browse.clicked.connect(self._browse)
        row.addWidget(self.line, 1)
        row.addWidget(browse)

    def _browse(self) -> None:
        path, _ = QFileDialog.getOpenFileName(
            self, "Изображение прицела", self.line.text(),
            "Изображения (*.png *.jpg *.jpeg *.bmp *.gif *.webp *.svg *.ico)")
        if not path:
            return
        if render.load_image(path).isNull():
            QMessageBox.warning(self, "Изображение", "Файл не удалось прочитать.")
            return
        self.line.setText(path)
        self.changed.emit(path)

    def set_value(self, value: str) -> None:
        self.line.setText(value)


class CrosshairForm(QScrollArea):
    """Все параметры прицела."""

    edited = Signal(str, object)

    def __init__(self) -> None:
        super().__init__()
        self.setWidgetResizable(True)
        self.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        self.setters = {}
        self.loading = False
        guard = WheelGuard(self)
        body = QWidget()
        column = QVBoxLayout(body)
        for section in model.SPEC:
            box = QGroupBox(section.title)
            outer = QVBoxLayout(box)
            inner = QWidget()
            outer.addWidget(inner)
            form = QFormLayout(inner)
            form.setContentsMargins(0, 0, 0, 0)
            form.setFieldGrowthPolicy(QFormLayout.FieldGrowthPolicy.AllNonFixedFieldsGrow)
            if section.toggle:
                box.setCheckable(True)
                box.toggled.connect(inner.setVisible)
                box.toggled.connect(lambda on, k=section.toggle: self._emit(k, on))
                self.setters[section.toggle] = box.setChecked
                box.setChecked(False)
            for field in section.fields:
                if field.key != section.toggle:
                    self._add(form, field, guard)
            column.addWidget(box)
        column.addStretch(1)
        self.setWidget(body)

    def _add(self, form: QFormLayout, field: model.Field, guard: QObject) -> None:
        emit = lambda value, k=field.key: self._emit(k, value)  # noqa: E731
        if field.kind == "bool":
            editor = QCheckBox(field.label)
            editor.toggled.connect(emit)
            self.setters[field.key] = editor.setChecked
            form.addRow(editor)
        else:
            if field.kind == "choice":
                editor = QComboBox()
                for value, label in field.choices:
                    editor.addItem(label, value)
                editor.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
                editor.installEventFilter(guard)
                editor.currentIndexChanged.connect(
                    lambda _i, e=editor, send=emit: send(e.currentData()))
                self.setters[field.key] = lambda v, e=editor: e.setCurrentIndex(e.findData(v))
            else:
                if field.kind == "color":
                    editor = ColorEdit(field)
                elif field.kind == "file":
                    editor = FileEdit()
                else:
                    editor = NumberEdit(field, guard)
                editor.changed.connect(emit)
                self.setters[field.key] = editor.set_value
            label = QLabel(field.label)
            label.setWordWrap(True)
            label.setFixedWidth(170)
            label.setToolTip(field.tip)
            form.addRow(label, editor)
        editor.setToolTip(field.tip)

    def _emit(self, key: str, value) -> None:
        if not self.loading:
            self.edited.emit(key, value)

    def load(self, ch: dict) -> None:
        self.loading = True
        try:
            for key, setter in self.setters.items():
                setter(ch[key])
        finally:
            self.loading = False


class Preview(QWidget):
    """Предпросмотр с увеличением пикселей. Кнопки мыши имитируют стрельбу и прицеливание."""

    def __init__(self) -> None:
        super().__init__()
        self.setMinimumSize(320, 260)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)
        self.ch = model.make()
        self.zoom = 2
        self.backdrop = "scene"
        self.fire = self.ads = False
        self.motion = Motion()
        self.frame = render.Frame()
        self.timer = QTimer(self, interval=FRAME_MS)
        self.timer.timeout.connect(self._tick)

    def set_crosshair(self, ch: dict) -> None:
        self.ch = dict(ch)
        self._sync()
        self.update()

    def _sync(self) -> None:
        live = render.is_animated(self.ch) or self.ch["fire_on"] or self.ch["ads"] != "none"
        if live and self.isVisible():
            if not self.timer.isActive():
                self.timer.start()
        else:
            self.timer.stop()
            self.frame = render.Frame()

    def showEvent(self, _event) -> None:
        self._sync()

    def hideEvent(self, _event) -> None:
        self._sync()

    def _tick(self) -> None:
        frame = self.motion.step(self.ch, self.fire, self.ads)
        if frame != self.frame:
            self.frame = frame
            self.update()

    def _button(self, event, down: bool) -> None:
        if event.button() == Qt.MouseButton.LeftButton:
            self.fire = down
        elif event.button() == Qt.MouseButton.RightButton:
            self.ads = down

    def mousePressEvent(self, event) -> None:
        self._button(event, True)

    def mouseReleaseEvent(self, event) -> None:
        self._button(event, False)

    def _paint_backdrop(self, p: QPainter) -> None:
        r = self.rect()
        if self.backdrop in ("dark", "light"):
            p.fillRect(r, QColor("#22262b" if self.backdrop == "dark" else "#dfe3e8"))
            return
        horizon = r.height() // 2
        sky = QLinearGradient(0, 0, 0, horizon)
        ground = QLinearGradient(0, horizon, 0, r.height())
        colors = (("#6f94b5", "#c9d3d8", "#8a8272", "#4d483f") if self.backdrop == "scene"
                  else ("#8fb8d8", "#d8e6ea", "#6f9a4a", "#33521f"))
        for gradient, first, last in ((sky, *colors[:2]), (ground, *colors[2:])):
            gradient.setColorAt(0, QColor(first))
            gradient.setColorAt(1, QColor(last))
        p.fillRect(QRect(0, 0, r.width(), horizon), sky)
        p.fillRect(QRect(0, horizon, r.width(), r.height() - horizon), ground)

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        self._paint_backdrop(p)
        ratio = self.devicePixelRatioF()
        # Кадр рисуется в исходном размере и увеличивается без интерполяции.
        w = 2 * (int(self.width() * ratio / self.zoom / 2) + 1)
        h = 2 * (int(self.height() * ratio / self.zoom / 2) + 1)
        image = QImage(w, h, QImage.Format.Format_ARGB32_Premultiplied)
        image.fill(0)
        q = QPainter(image)
        q.translate(w // 2, h // 2)
        render.draw(q, self.ch, self.frame)
        q.end()
        p.scale(1 / ratio, 1 / ratio)
        left = round(self.width() * ratio / 2) - w * self.zoom // 2
        top = round(self.height() * ratio / 2) - h * self.zoom // 2
        p.drawImage(QRect(left, top, w * self.zoom, h * self.zoom), image)


class SettingsWindow(QMainWindow):
    changed = Signal()
    hotkeys_changed = Signal()
    quit_requested = Signal()

    def __init__(self, state: State) -> None:
        super().__init__()
        self.state = state
        self.hide_on_close = True
        self.loading = False
        self.setWindowTitle("Crosshair Overlay")
        self.resize(1180, 760)

        root = QWidget()
        row = QHBoxLayout(root)
        row.addLayout(self._build_list(), 0)
        row.addLayout(self._build_center(), 1)
        self.form = CrosshairForm()
        self.form.edited.connect(self._edited)
        tabs = QTabWidget()
        tabs.setFixedWidth(470)
        tabs.addTab(self.form, "Прицел")
        tabs.addTab(self._build_games(), "Игры")
        tabs.addTab(self._build_control(), "Управление")
        self.tabs = tabs
        row.addWidget(tabs, 0)
        self.setCentralWidget(root)
        self.reload(notify=False)

    # --- построение ---

    def _build_list(self) -> QVBoxLayout:
        column = QVBoxLayout()
        self.list = QListWidget()
        self.list.setIconSize(QSize(40, 40))
        self.list.setFixedWidth(250)
        self.list.setSelectionMode(QAbstractItemView.SelectionMode.SingleSelection)
        self.list.currentItemChanged.connect(self._picked)
        column.addWidget(self.list, 1)
        self.rename_button = QPushButton("Переименовать", clicked=self._rename)
        self.delete_button = QPushButton("Удалить", clicked=self._delete)
        for pair in ((QPushButton("Создать копию", clicked=self._duplicate),
                      QPushButton("Случайный", clicked=self._randomize)),
                     (self.rename_button, self.delete_button),
                     (QPushButton("Копировать код", clicked=self._copy_code),
                      QPushButton("Вставить код", clicked=self._paste_code))):
            line = QHBoxLayout()
            for button in pair:
                line.addWidget(button, 1)
            column.addLayout(line)
        return column

    def _build_center(self) -> QVBoxLayout:
        column = QVBoxLayout()
        self.preview = Preview()
        column.addWidget(self.preview, 1)
        line = QHBoxLayout()
        line.addWidget(QLabel("Фон"))
        backdrop = QComboBox()
        for label, value in BACKDROPS:
            backdrop.addItem(label, value)
        backdrop.setCurrentIndex(backdrop.findData(self.preview.backdrop))
        backdrop.currentIndexChanged.connect(
            lambda: self._set_preview("backdrop", backdrop.currentData()))
        line.addWidget(backdrop)
        line.addWidget(QLabel("Увеличение"))
        zoom = QComboBox()
        for z in (1, 2, 4, 8):
            zoom.addItem(f"{z}x", z)
        zoom.setCurrentIndex(zoom.findData(self.preview.zoom))
        zoom.currentIndexChanged.connect(lambda: self._set_preview("zoom", zoom.currentData()))
        line.addWidget(zoom)
        line.addStretch(1)
        self.visible_box = QCheckBox("Показывать поверх экрана")
        self.visible_box.toggled.connect(lambda on: self._set_state("visible", on))
        line.addWidget(self.visible_box)
        column.addLayout(line)
        self.status = QLabel("Кнопки мыши над предпросмотром проверяют реакцию на стрельбу "
                             "и прицеливание.")
        self.status.setWordWrap(True)
        column.addWidget(self.status)
        return column

    def _build_games(self) -> QWidget:
        page = QWidget()
        column = QVBoxLayout(page)
        note = QLabel("Прицел выбирается по части заголовка активного окна. "
                      "Применяется первое подходящее правило.")
        note.setWordWrap(True)
        column.addWidget(note)
        self.rules = QTableWidget(0, 2)
        self.rules.setHorizontalHeaderLabels(["Заголовок содержит", "Прицел"])
        self.rules.horizontalHeader().setSectionResizeMode(QHeaderView.ResizeMode.Stretch)
        self.rules.verticalHeader().hide()
        self.rules.setSelectionBehavior(QAbstractItemView.SelectionBehavior.SelectRows)
        self.rules.itemChanged.connect(self._rule_edited)
        column.addWidget(self.rules, 1)
        line = QHBoxLayout()
        line.addWidget(QPushButton("Добавить", clicked=self._add_rule))
        line.addWidget(QPushButton("Удалить", clicked=self._remove_rule))
        column.addLayout(line)
        self.only_box = QCheckBox("Показывать только в играх из списка")
        self.only_box.toggled.connect(lambda on: self._set_state("only_in_games", on))
        column.addWidget(self.only_box)
        return page

    def _build_control(self) -> QWidget:
        page = QWidget()
        column = QVBoxLayout(page)
        box = QGroupBox("Глобальные клавиши")
        form = QFormLayout(box)
        self.hotkey_edits = {}
        for action, label in HOTKEY_LABELS.items():
            edit = QKeySequenceEdit(QKeySequence(self.state.hotkeys[action]))
            edit.setMaximumSequenceLength(1)
            edit.setClearButtonEnabled(True)
            edit.editingFinished.connect(lambda a=action: self._hotkey_edited(a))
            self.hotkey_edits[action] = edit
            form.addRow(label, edit)
        self.hotkey_note = QLabel()
        self.hotkey_note.setWordWrap(True)
        form.addRow(self.hotkey_note)
        column.addWidget(box)

        box = QGroupBox("Монитор")
        form = QFormLayout(box)
        self.screens = QComboBox()
        self.screens.currentIndexChanged.connect(
            lambda: self._set_state("screen", self.screens.currentData()))
        form.addRow("Показывать на", self.screens)
        column.addWidget(box)
        app = QGuiApplication.instance()
        app.screenAdded.connect(lambda _s: self._load_screens())
        app.screenRemoved.connect(lambda _s: self._load_screens())
        app.primaryScreenChanged.connect(lambda _s: self._load_screens())

        column.addStretch(1)
        column.addWidget(QPushButton("Завершить приложение",
                                     clicked=lambda: self.quit_requested.emit()))
        return page

    # --- отображение состояния ---

    def reload(self, notify: bool = True) -> None:
        """Перечитать состояние целиком."""
        self.loading = True
        try:
            self.list.clear()
            for name in self.state.names():
                item = QListWidgetItem(QIcon(thumbnail(self.state.get(name), 40)), name)
                self.list.addItem(item)
                if name == self.state.selected:
                    self.list.setCurrentItem(item)
            self.visible_box.setChecked(self.state.visible)
            self.only_box.setChecked(self.state.only_in_games)
            self._load_rules()
            self._load_screens()
        finally:
            self.loading = False
        self._show_current()
        if notify:
            self.changed.emit()

    def _show_current(self) -> None:
        ch = self.state.current
        self.form.load(ch)
        self.preview.set_crosshair(ch)
        own = self.state.selected in self.state.user
        self.rename_button.setEnabled(own)
        self.delete_button.setEnabled(own)

    def _load_screens(self) -> None:
        was, self.loading = self.loading, True
        self.screens.clear()
        self.screens.addItem("Основной монитор", "")
        for s in QGuiApplication.screens():
            _, _, width, height = system.screen_rect(s)
            self.screens.addItem(f"{s.name()} ({width} x {height})", s.name())
        self.screens.setCurrentIndex(max(self.screens.findData(self.state.screen), 0))
        self.loading = was

    def _load_rules(self) -> None:
        was, self.loading = self.loading, True
        self.rules.setRowCount(0)
        for row, rule in enumerate(self.state.rules):
            self.rules.insertRow(row)
            self.rules.setItem(row, 0, QTableWidgetItem(rule["title"]))
            combo = QComboBox()
            combo.addItems(self.state.names())
            combo.setCurrentText(rule["preset"])
            combo.currentTextChanged.connect(lambda text, r=rule: self._rule_preset(r, text))
            self.rules.setCellWidget(row, 1, combo)
        self.loading = was

    def show_message(self, text: str) -> None:
        self.status.setText(text)

    def show_hotkey_errors(self, failed: list[str]) -> None:
        if not system.WINDOWS:
            self.hotkey_note.setText("Глобальные клавиши доступны только в Windows.")
        elif failed:
            names = ", ".join(HOTKEY_LABELS[a].lower() for a in failed)
            self.hotkey_note.setText(
                f"Не назначено: {names}. Сочетание занято или непригодно: "
                "обычной клавише требуется Ctrl или Alt.")
        else:
            self.hotkey_note.setText("Все сочетания назначены.")

    # --- действия ---

    def _set_preview(self, name: str, value) -> None:
        setattr(self.preview, name, value)
        self.preview.update()

    def _set_state(self, name: str, value) -> None:
        if not self.loading:
            setattr(self.state, name, value)
            self.changed.emit()

    def _picked(self, item, _previous) -> None:
        if self.loading or item is None:
            return
        self.state.select(item.text())
        self._show_current()
        self.changed.emit()

    def _edited(self, key: str, value) -> None:
        if self.state.edit(key, value):
            self.reload()
            self.show_message("Стандартный прицел не изменяется. Создана копия: "
                              f"{self.state.selected}.")
            return
        ch = self.state.current
        self.preview.set_crosshair(ch)
        self.list.currentItem().setIcon(QIcon(thumbnail(ch, 40)))
        self.changed.emit()

    def _duplicate(self) -> None:
        self.state.duplicate()
        self.reload()

    def _randomize(self) -> None:
        self.state.randomize()
        self.reload()
        self.show_message("Повторное нажатие заменит этот прицел. "
                          "Чтобы сохранить его, задайте другое имя.")

    def _rename(self) -> None:
        name, ok = QInputDialog.getText(self, "Переименовать", "Новое имя",
                                        text=self.state.selected)
        if not ok or name.strip() == self.state.selected:
            return
        if self.state.rename(name):
            self.reload()
        else:
            QMessageBox.warning(self, "Переименовать",
                                f"Имя пусто или занято. Длина: до {MAX_NAME} знаков.")

    def _delete(self) -> None:
        answer = QMessageBox.question(self, "Удалить", f"Удалить прицел «{self.state.selected}»?")
        if answer == QMessageBox.StandardButton.Yes and self.state.delete():
            self.reload()

    def _copy_code(self) -> None:
        QGuiApplication.clipboard().setText(model.encode(self.state.current))
        self.show_message("Код прицела скопирован. Собственное изображение в код не входит.")

    def _paste_code(self) -> None:
        try:
            ch = model.decode(QGuiApplication.clipboard().text())
        except ValueError as exc:
            self.show_message(f"Буфер обмена не принят. {exc}")
            return
        self.state.add("Импорт", ch)
        self.reload()
        self.show_message(f"Добавлен прицел: {self.state.selected}.")

    def _add_rule(self) -> None:
        title, ok = QInputDialog.getText(self, "Новое правило", "Часть заголовка окна игры")
        if ok and title.strip():
            self.state.rules.append({"title": title.strip(), "preset": self.state.selected})
            self._load_rules()
            self.changed.emit()

    def _remove_rule(self) -> None:
        row = self.rules.currentRow()
        if row >= 0:
            del self.state.rules[row]
            self._load_rules()
            self.changed.emit()

    def _rule_edited(self, item) -> None:
        if self.loading:
            return
        rule = self.state.rules[item.row()]
        if item.text().strip():
            rule["title"] = item.text().strip()
            self.changed.emit()
        else:  # пустая строка совпала бы с любым окном
            self._load_rules()

    def _rule_preset(self, rule: dict, name: str) -> None:
        if not self.loading:
            rule["preset"] = name
            self.changed.emit()

    def _hotkey_edited(self, action: str) -> None:
        text = self.hotkey_edits[action].keySequence().toString(
            QKeySequence.SequenceFormat.PortableText)
        if text != self.state.hotkeys[action]:
            self.state.hotkeys[action] = text
            self.hotkeys_changed.emit()
            self.changed.emit()

    def closeEvent(self, event) -> None:
        if self.hide_on_close:
            event.ignore()
            self.hide()
        else:
            event.accept()
            self.quit_requested.emit()
