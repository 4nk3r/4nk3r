"""Раздел «Генерация»: прицел из ответа любой нейросети — кодом или картинкой."""

from __future__ import annotations

import hashlib
from pathlib import Path

from PySide6.QtCore import QBuffer, QIODevice, Qt, QTimer, Signal
from PySide6.QtGui import QGuiApplication, QImage, QPixmap
from PySide6.QtWidgets import (QFileDialog, QFrame, QHBoxLayout, QLabel, QLineEdit, QPlainTextEdit,
                               QScrollArea, QStackedWidget, QVBoxLayout, QWidget)

from . import drawing, imagery, importer, model, prompts
from .importer import Found
from .state import MAX_NAME, State
from .widgets import Chips, Combo, NumberEdit, Preview, Switch, WheelGuard, button, combo, label

HINT = ("Вставьте сюда ответ нейросети целиком: JSON, SVG, рисунок символами или код CH1.\n\n"
        "Картинку тоже можно вставить (Ctrl+V), перетащить сюда или открыть файлом.")
TEXT_FILES = {".txt", ".json", ".md", ".svg"}


def _field(key: str, text: str, default: int, lo: int, hi: int, unit: str) -> model.Field:
    return model.Field(key, text, "int", default, lo, hi, 1, unit)


class Inbox(QPlainTextEdit):
    """Поле, принимающее текст, картинки и файлы."""

    received = Signal(object)  # QMimeData с картинкой или файлом

    @staticmethod
    def is_special(mime) -> bool:
        if any(u.isLocalFile() for u in mime.urls()):
            return True
        # Офисные программы вместе с текстом кладут и его изображение: текст важнее.
        text = mime.text().strip() if mime.hasText() else ""
        return mime.hasImage() and (not text or text.startswith(("http:", "https:", "data:")))

    def canInsertFromMimeData(self, mime) -> bool:
        return self.is_special(mime) or super().canInsertFromMimeData(mime)

    def insertFromMimeData(self, mime) -> None:
        if self.is_special(mime):
            self.received.emit(mime)
        elif mime.hasText():
            self.insertPlainText(mime.text())


class GeneratePage(QWidget):
    saved = Signal()
    construct_requested = Signal(object, str)
    message = Signal(str)

    def __init__(self, state: State, images: Path) -> None:
        super().__init__()
        self.state = state
        self.images = images
        self.found: list[Found] = []
        self.source: imagery.Source | None = None
        self.picture: QImage | None = None  # результат в режиме «Картинка»
        self.source_name = importer.DEFAULT_NAME
        self.guard = WheelGuard(self)
        self.timer = QTimer(self, singleShot=True, interval=150)
        self.timer.timeout.connect(self.process)

        page = QVBoxLayout(self)
        page.setContentsMargins(26, 22, 26, 22)
        page.setSpacing(14)
        page.addWidget(label("Быстрая генерация", "h1"))
        body = QHBoxLayout()
        body.setSpacing(18)
        left = QVBoxLayout()
        left.setSpacing(12)
        left.addWidget(self._build_ask())
        left.addWidget(self._build_answer(), 1)
        body.addLayout(left, 1)
        body.addWidget(self._build_result())
        page.addLayout(body, 1)
        self._show_result()

    # --- построение ---

    @staticmethod
    def _panel() -> tuple[QFrame, QVBoxLayout]:
        panel = QFrame()
        panel.setObjectName("panel")
        column = QVBoxLayout(panel)
        column.setContentsMargins(16, 14, 16, 14)
        column.setSpacing(10)
        return panel, column

    def _build_ask(self) -> QFrame:
        panel, column = self._panel()
        row = QHBoxLayout()
        row.addWidget(label("1. Инструкция для нейросети", "h2"), 1)
        self.kind = "code"
        kinds = Chips((("code", "Код"), ("image", "Картинка")), "code")
        kinds.changed.connect(lambda k: setattr(self, "kind", k))
        row.addWidget(kinds)
        column.addLayout(row)
        row = QHBoxLayout()
        self.request = QLineEdit(placeholderText="Какой прицел нужен? Например: голубое кольцо "
                                 "с красной точкой")
        self.request.setAccessibleName("Описание прицела")
        self.request.returnPressed.connect(self._copy_prompt)
        row.addWidget(self.request, 1)
        row.addWidget(button("Скопировать инструкцию", self._copy_prompt, "copy"))
        column.addLayout(row)
        return panel

    def _build_answer(self) -> QFrame:
        panel, column = self._panel()
        row = QHBoxLayout()
        row.addWidget(label("2. Ответ нейросети", "h2"), 1)
        row.addWidget(button("Вставить", self._paste, "paste", tip="Вставить текст или картинку "
                             "из буфера обмена"))
        row.addWidget(button("Файл", self._browse, "file", tip="Открыть картинку или текст"))
        row.addWidget(button("", self.clear, "trash", "icon", "Очистить"))
        column.addLayout(row)
        self.stack = QStackedWidget()
        self.inbox = Inbox()
        self.inbox.setPlaceholderText(HINT)
        self.inbox.setAccessibleName("Ответ нейросети")
        self.inbox.received.connect(self._receive)
        self.inbox.textChanged.connect(self.timer.start)
        self.stack.addWidget(self.inbox)
        self.stack.addWidget(self._build_image())
        column.addWidget(self.stack, 1)
        return panel

    def _build_image(self) -> QScrollArea:
        holder = QWidget()
        holder.setObjectName("clear")
        column = QVBoxLayout(holder)
        column.setContentsMargins(0, 0, 8, 0)
        column.setSpacing(10)
        row = QHBoxLayout()
        row.setSpacing(14)
        self.original = QLabel()
        self.original.setFixedSize(112, 112)
        self.original.setAlignment(Qt.AlignmentFlag.AlignCenter)
        row.addWidget(self.original)
        side = QVBoxLayout()
        self.mode = "pixels"
        self.modes = Chips((("pixels", "Пиксели"), ("picture", "Картинка")), "pixels")
        self.modes.changed.connect(self._set_mode)
        side.addWidget(self.modes)
        self.mode_note = label("", "muted", wrap=True)
        side.addWidget(self.mode_note)
        side.addStretch(1)
        row.addLayout(side, 1)
        column.addLayout(row)

        def number(text, field):
            box = QWidget()
            inner = QVBoxLayout(box)
            inner.setContentsMargins(0, 0, 0, 0)
            inner.setSpacing(2)
            inner.addWidget(label(text, "muted"))
            edit = NumberEdit(field, self.guard)
            edit.set_value(field.default)
            edit.changed.connect(lambda _v: self.timer.start())
            inner.addWidget(edit)
            column.addWidget(box)
            return box, edit

        self.pixel_size_box, self.pixel_size = number(
            "Размер", _field("size", "Размер", 32, 5, drawing.GRID, "px"))
        self.picture_size_box, self.picture_size = number(
            "Размер", _field("size", "Размер", 64, 8, 256, "px"))
        self.tolerance_box, self.tolerance = number(
            "Удаление фона", _field("tolerance", "Удаление фона", 22, 2, 80, "%"))

        def choice(text, items) -> tuple[QWidget, Combo]:
            box = QWidget()
            inner = QHBoxLayout(box)
            inner.setContentsMargins(0, 0, 0, 0)
            inner.addWidget(label(text, "muted"), 1)
            edit = combo(items)
            edit.setMinimumWidth(190)
            edit.setAccessibleName(text)
            edit.installEventFilter(self.guard)
            edit.currentIndexChanged.connect(lambda _i: self.timer.start())
            inner.addWidget(edit)
            column.addWidget(box)
            return box, edit

        _, self.centering = choice("Центр прицела", (("content", "Середина рисунка"),
                                                      ("image", "Середина картинки")))
        self.symmetry_box, self.symmetry = choice("Выровнять симметрию", drawing.SYMMETRIES)
        self.outline = Switch("Темный контур")
        self.outline.setChecked(True)
        self.outline.toggled.connect(lambda _on: self.timer.start())
        column.addWidget(self.outline)
        column.addStretch(1)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        scroll.setWidget(holder)
        self._show_mode()
        return scroll

    def _build_result(self) -> QFrame:
        panel, column = self._panel()
        panel.setFixedWidth(318)
        column.addWidget(label("3. Результат", "h2"))
        self.preview = Preview(zoom=3)
        self.preview.setMinimumHeight(150)
        column.addWidget(self.preview, 1)
        self.variants = Combo()
        self.variants.setAccessibleName("Вариант")
        self.variants.currentIndexChanged.connect(lambda _i: self._show_variant())
        column.addWidget(self.variants)
        self.name = QLineEdit(placeholderText="Название")
        self.name.setMaxLength(MAX_NAME)
        self.name.setAccessibleName("Название")
        column.addWidget(self.name)
        self.note = label("", "muted", wrap=True)
        self.note.setTextInteractionFlags(Qt.TextInteractionFlag.TextSelectableByMouse)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        scroll.setFixedHeight(84)
        holder = QWidget()
        holder.setObjectName("clear")
        inner = QVBoxLayout(holder)
        inner.setContentsMargins(0, 0, 6, 0)
        inner.addWidget(self.note)
        inner.addStretch(1)
        scroll.setWidget(holder)
        column.addWidget(scroll)
        self.save_button = button("Добавить в прицелы", self.save, "plus", "primary")
        self.all_button = button("Добавить все", self.save_all)
        self.construct_button = button("Доработать в конструкторе", self._construct, "editor")
        column.addWidget(self.save_button)
        column.addWidget(self.all_button)
        column.addWidget(self.construct_button)
        return panel

    # --- ввод ---

    def _copy_prompt(self) -> None:
        make = prompts.for_code if self.kind == "code" else prompts.for_image
        QGuiApplication.clipboard().setText(make(self.request.text()))
        self.message.emit("Инструкция скопирована. Вставьте ее в любую нейросеть." if
                          self.request.text().strip() else
                          "Инструкция скопирована. Замените в ней строку в квадратных скобках "
                          "своим описанием.")

    def _paste(self) -> None:
        mime = QGuiApplication.clipboard().mimeData()
        if Inbox.is_special(mime):
            self._receive(mime)
        elif mime.hasText() and mime.text().strip():
            self.set_text(mime.text())
        else:
            self.message.emit("Буфер обмена пуст.")

    def _browse(self) -> None:
        path, _ = QFileDialog.getOpenFileName(
            self, "Ответ нейросети", "",
            "Картинки и текст (*.png *.jpg *.jpeg *.webp *.bmp *.gif *.svg *.json *.txt *.md)")
        if path:
            self.open_file(path)

    def _receive(self, mime) -> None:
        files = [u.toLocalFile() for u in mime.urls() if u.isLocalFile()]
        if files:
            self.open_file(files[0])
            return
        image = mime.imageData()
        self.set_image(image if isinstance(image, QImage) else QImage(image))

    def open_file(self, name: str) -> None:
        path = Path(name)
        try:
            if path.suffix.lower() in TEXT_FILES:
                if path.stat().st_size > 4 * importer.MAX_TEXT:
                    raise ValueError("Файл слишком большой.")
                self.set_text(path.read_text(encoding="utf-8", errors="replace"))
            else:
                self.set_image(imagery.read_file(name), path.stem)
        except (OSError, ValueError) as exc:
            self.message.emit(str(exc) if isinstance(exc, ValueError)
                              else "Файл не удалось открыть.")

    def set_text(self, text: str) -> None:
        self.source = None
        self.stack.setCurrentIndex(0)
        self.inbox.setPlainText(text)
        self.process()

    def set_image(self, image: QImage, name: str = "") -> None:
        try:
            source = imagery.Source(image)
        except ValueError as exc:
            self.message.emit(str(exc))
            return
        self.source = source
        self.source_name = name[:MAX_NAME] or importer.DEFAULT_NAME
        ratio = self.devicePixelRatioF()
        side = round(self.original.width() * ratio)
        pix = QPixmap.fromImage(image.scaled(side, side, Qt.AspectRatioMode.KeepAspectRatio,
                                             Qt.TransformationMode.SmoothTransformation))
        pix.setDevicePixelRatio(ratio)
        self.original.setPixmap(pix)
        self.tolerance_box.setVisible(not source.has_alpha)
        try:
            self.pixel_size.set_value(imagery.native_size(source, self.options()))
        except ValueError:
            pass  # фон не отделился: об этом сообщит обработка
        self.stack.setCurrentIndex(1)
        self.process()

    def clear(self) -> None:
        self.source = None
        self.stack.setCurrentIndex(0)
        self.inbox.clear()
        self.process()

    # --- обработка ---

    def _set_mode(self, mode: str) -> None:
        self.mode = mode
        self._show_mode()
        self.process()

    def _show_mode(self) -> None:
        pixels = self.mode == "pixels"
        self.mode_note.setText("До четырех чистых цветов. Рисунок можно править в конструкторе."
                               if pixels else "Все цвета и полутона сохранены. По клеткам "
                               "не правится, в код обмена не входит.")
        self.pixel_size_box.setVisible(pixels)
        self.picture_size_box.setVisible(not pixels)
        self.symmetry_box.setVisible(pixels)
        self.outline.setVisible(pixels)

    def options(self) -> imagery.Options:
        size = self.pixel_size if self.mode == "pixels" else self.picture_size
        return imagery.Options(size.spin.value(), self.tolerance.spin.value(),
                               self.centering.currentData(), self.symmetry.currentData(),
                               self.outline.isChecked())

    def process(self) -> None:
        """Разобрать введенное и показать результат."""
        self.timer.stop()
        self.found, self.picture, error = [], None, ""
        try:
            if self.source is not None:
                self.found = [self._from_image()]
            elif self.inbox.toPlainText().strip():
                text = self.inbox.toPlainText()
                svg = importer.find_svg(text)
                if svg:
                    self.set_image(importer.render_svg(svg))
                    return
                self.found = importer.read_text(text)
        except ValueError as exc:
            error = str(exc)
        except OSError as exc:
            error = f"Картинку не удалось сохранить: {exc}"
        self._show_result(error)

    def _from_image(self) -> Found:
        if self.mode == "pixels":
            return Found(self.source_name, imagery.to_pixels(self.source, self.options()))
        self.picture, ch = imagery.to_picture(self.source, self.options())
        return Found(self.source_name, ch | {"image_path": self._store(self.picture, "preview")})

    def _store(self, image: QImage, name: str = "") -> str:
        """Записать картинку в папку программы и вернуть путь."""
        buffer = QBuffer()
        buffer.open(QIODevice.OpenModeFlag.WriteOnly)
        image.save(buffer, "PNG")
        data = bytes(buffer.data())
        path = self.images / f"{name or hashlib.sha256(data).hexdigest()[:20]}.png"
        self.images.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        return str(path)

    def _show_result(self, error: str = "") -> None:
        self.error = error
        many = len(self.found) > 1
        self.variants.blockSignals(True)
        self.variants.clear()
        for i, item in enumerate(self.found, 1):
            self.variants.addItem(f"{i}. {item.name}")
        self.variants.blockSignals(False)
        self.variants.setVisible(many)
        self.all_button.setVisible(many)
        self.all_button.setText(f"Добавить все ({len(self.found)})")
        for item in (self.save_button, self.construct_button, self.name):
            item.setEnabled(bool(self.found))
        self._show_variant()

    @property
    def chosen(self) -> Found | None:
        if self.timer.isActive():
            self.process()  # ввод изменен только что
        return self.found[max(self.variants.currentIndex(), 0)] if self.found else None

    def _show_variant(self) -> None:
        item = self.chosen
        if item is None:
            self.name.clear()
            self.note.setText(self.error or "Здесь появится прицел.")
            self.preview.set_crosshair(model.make(rays_on=False))
            return
        self.name.setText(item.name)
        self.note.setText("\n".join(item.notes) or "Ошибок нет.")
        self.preview.set_crosshair(item.ch)

    # --- результат ---

    def _final(self, item: Found) -> dict:
        """Прицел для сохранения: картинка получает постоянный файл вместо временного."""
        if self.picture is None:
            return item.ch
        return item.ch | {"image_path": self._store(self.picture)}

    def _add(self, items: list[tuple[str, Found]]) -> str:
        try:
            return [self.state.add(name, self._final(item)) for name, item in items][-1]
        except OSError as exc:
            self.message.emit(f"Картинку не удалось сохранить: {exc}")
            return ""

    def save(self) -> None:
        item = self.chosen
        if item is None:
            return
        name = self._add([(self.name.text().strip() or item.name, item)])
        if name:
            self.saved.emit()
            self.message.emit(f"Добавлено и выбрано: {name}")

    def save_all(self) -> None:
        if self.chosen and self._add([(item.name, item) for item in self.found]):
            self.saved.emit()
            self.message.emit(f"Добавлено прицелов: {len(self.found)}")

    def _construct(self) -> None:
        item = self.chosen
        if item is None:
            return
        try:
            self.construct_requested.emit(self._final(item),
                                          self.name.text().strip() or item.name)
        except OSError as exc:
            self.message.emit(f"Картинку не удалось сохранить: {exc}")
