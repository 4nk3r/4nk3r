"""Модель прицела.

SPEC — единственный источник описания параметров: по нему строится форма
настроек, проверяются загруженные данные и работает генератор.
"""

from __future__ import annotations

import base64
import binascii
import json
import math
import random
import re
import zlib
from dataclasses import dataclass
from typing import Any

CODE_PREFIX = "CH1-"
MAX_CODE_LENGTH = 8_192
MAX_JSON_LENGTH = 65_536

_HEX = re.compile(r"#[0-9a-fA-F]{6}")


@dataclass(frozen=True)
class Field:
    key: str
    label: str
    kind: str  # int | float | bool | choice | color | file
    default: Any
    lo: float = 0
    hi: float = 0
    step: float = 1
    unit: str = ""
    choices: tuple[tuple[str, str], ...] = ()
    optional: bool = False  # цвет: пустая строка означает «основной цвет»
    tip: str = ""

    def clean(self, value: Any) -> Any:
        """Привести значение к допустимому; непригодное заменить стандартным."""
        if self.kind == "bool":
            return value if isinstance(value, bool) else self.default
        if self.kind in ("int", "float"):
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                return self.default
            if not math.isfinite(value):
                return self.default
            value = min(max(value, self.lo), self.hi)
            return int(round(value)) if self.kind == "int" else round(float(value), 3)
        if not isinstance(value, str):
            return self.default
        if self.kind == "choice":
            return value if value in dict(self.choices) else self.default
        if self.kind == "color":
            if self.optional and value == "":
                return ""
            return value.lower() if _HEX.fullmatch(value) else self.default
        return value


@dataclass(frozen=True)
class Section:
    title: str
    fields: tuple[Field, ...]
    toggle: str = ""  # ключ параметра, включающего весь раздел


def _int(key, label, default, lo, hi, unit="px", tip=""):
    return Field(key, label, "int", default, lo, hi, 1, unit, tip=tip)


def _float(key, label, default, lo, hi, step=0.5, unit="px", tip=""):
    return Field(key, label, "float", default, lo, hi, step, unit, tip=tip)


def _bool(key, label, default=False, tip=""):
    return Field(key, label, "bool", default, tip=tip)


def _choice(key, label, default, *choices, tip=""):
    return Field(key, label, "choice", default, choices=choices, tip=tip)


def _color(key, label="Цвет", default="", optional=True):
    return Field(key, label, "color", default, optional=optional)


def _opacity(key, default=100):
    return _int(key, "Непрозрачность", default, 0, 100, "%")


RAY_SHAPES = (
    ("rect", "Прямоугольник"),
    ("round", "Скругленный"),
    ("taper", "Сужение к центру"),
    ("spike", "Сужение от центра"),
)

SPEC: tuple[Section, ...] = (
    Section("Общие", (
        _color("color", "Основной цвет", "#00ff66", optional=False),
        _int("opacity", "Общая непрозрачность", 100, 5, 100, "%"),
        _int("scale", "Масштаб", 100, 25, 400, "%"),
        _int("rotation", "Наклон", 0, -180, 180, "°"),
        _int("offset_x", "Смещение по горизонтали", 0, -1000, 1000),
        _int("offset_y", "Смещение по вертикали", 0, -1000, 1000),
        _bool("antialias", "Сглаживание", True),
        _bool("pixel_snap", "Привязка к пикселям", True,
              "Округляет размеры до целых пикселей: прямые линии остаются четкими."),
    )),
    Section("Внутренние лучи", (
        _bool("rays_on", "Включено", True),
        _int("rays_count", "Количество лучей", 4, 1, 12, ""),
        _float("rays_length", "Длина", 8, 0, 300),
        _int("rays_alt", "Длина нечетных лучей", 100, 0, 400, "%",
             "Для четырех лучей: длина горизонтальных относительно вертикальных."),
        _float("rays_thickness", "Толщина", 2, 0.5, 40),
        _float("rays_gap", "Отступ от центра", 4, 0, 200),
        _int("rays_rotation", "Поворот", 0, -180, 180, "°"),
        _choice("rays_shape", "Форма", "rect", *RAY_SHAPES),
        _bool("hide_top", "Скрыть верхний луч"),
        _bool("hide_right", "Скрыть правый луч"),
        _bool("hide_bottom", "Скрыть нижний луч"),
        _bool("hide_left", "Скрыть левый луч"),
        _color("rays_color"),
        _opacity("rays_opacity"),
    ), "rays_on"),
    Section("Внешние лучи", (
        _bool("outer_on", "Включено"),
        _int("outer_count", "Количество лучей", 4, 1, 12, ""),
        _float("outer_length", "Длина", 4, 0, 300),
        _int("outer_alt", "Длина нечетных лучей", 100, 0, 400, "%"),
        _float("outer_thickness", "Толщина", 2, 0.5, 40),
        _float("outer_gap", "Отступ от центра", 18, 0, 300),
        _int("outer_rotation", "Поворот", 0, -180, 180, "°"),
        _choice("outer_shape", "Форма", "rect", *RAY_SHAPES),
        _color("outer_color"),
        _opacity("outer_opacity"),
    ), "outer_on"),
    Section("Центральная метка", (
        _bool("dot_on", "Включено"),
        _choice("dot_shape", "Форма", "circle",
                ("circle", "Круг"), ("square", "Квадрат"), ("diamond", "Ромб"),
                ("triangle", "Треугольник"), ("cross", "Плюс"), ("chevron", "Шеврон")),
        _float("dot_size", "Размер", 4, 1, 100),
        _float("dot_stroke", "Толщина линии", 2, 0.5, 20,
               tip="Действует для форм «Плюс» и «Шеврон»."),
        _int("dot_rotation", "Поворот", 0, -180, 180, "°"),
        _color("dot_color"),
        _opacity("dot_opacity"),
    ), "dot_on"),
    Section("Кольцо или рамка", (
        _bool("ring_on", "Включено"),
        _choice("ring_shape", "Форма", "circle",
                ("circle", "Окружность"), ("triangle", "Треугольник"),
                ("square", "Квадрат"), ("diamond", "Ромб"), ("hexagon", "Шестиугольник")),
        _float("ring_radius", "Радиус", 14, 1, 300),
        _float("ring_thickness", "Толщина", 2, 0.5, 40),
        _int("ring_segments", "Количество сегментов", 1, 1, 24, "",
             "Действует для окружности. У многоугольников сегменты лежат в углах."),
        _int("ring_fill", "Заполнение сегмента", 100, 5, 100, "%"),
        _int("ring_rotation", "Поворот", 0, -180, 180, "°"),
        _color("ring_color"),
        _opacity("ring_opacity"),
    ), "ring_on"),
    Section("Баллистическая шкала", (
        _bool("ticks_on", "Включено"),
        _int("ticks_count", "Количество делений", 4, 1, 12, ""),
        _float("ticks_spacing", "Шаг", 10, 2, 100),
        _float("ticks_width", "Ширина первого деления", 16, 1, 200),
        _int("ticks_shrink", "Ширина каждого следующего", 75, 20, 150, "%"),
        _float("ticks_thickness", "Толщина", 1, 0.5, 20),
        _color("ticks_color"),
        _opacity("ticks_opacity"),
    ), "ticks_on"),
    Section("Контур", (
        _bool("outline_on", "Включено", True),
        _float("outline_size", "Толщина", 1, 0.5, 10),
        _color("outline_color", "Цвет", "#000000", optional=False),
        _opacity("outline_opacity", 80),
    ), "outline_on"),
    Section("Свечение", (
        _bool("glow_on", "Включено"),
        _float("glow_size", "Радиус", 6, 1, 40),
        _color("glow_color"),
        _opacity("glow_opacity", 50),
    ), "glow_on"),
    Section("Анимация", (
        _choice("anim", "Тип", "none",
                ("none", "Нет"), ("pulse", "Пульсация размера"), ("spin", "Вращение"),
                ("fade", "Пульсация яркости"), ("rainbow", "Смена оттенка")),
        _float("anim_speed", "Скорость", 0.5, 0.05, 3, 0.05, "Гц"),
        _int("anim_amount", "Амплитуда", 20, 1, 90, "%",
             "Действует для пульсации размера и яркости."),
    )),
    Section("Реакция на стрельбу (ЛКМ)", (
        _bool("fire_on", "Включено"),
        _float("fire_spread", "Расхождение", 8, 0, 100),
        _int("fire_attack", "Время расхождения", 80, 10, 2000, "мс"),
        _int("fire_recover", "Время возврата", 250, 10, 3000, "мс"),
        _color("fire_color", "Цвет при стрельбе"),
    ), "fire_on"),
    Section("Реакция на прицеливание (ПКМ)", (
        _choice("ads", "Действие при удержании", "none",
                ("none", "Нет"), ("hide", "Скрыть прицел"), ("dot", "Оставить только метку")),
    )),
    Section("Изображение", (
        _bool("image_on", "Включено"),
        Field("image_path", "Файл", "file", ""),
        _int("image_size", "Размер", 64, 4, 1000),
        _opacity("image_opacity"),
    ), "image_on"),
)

FIELDS: dict[str, Field] = {f.key: f for s in SPEC for f in s.fields}
DEFAULTS: dict[str, Any] = {k: f.default for k, f in FIELDS.items()}
# Путь к файлу локален и не должен ни уходить в код обмена, ни приходить из него.
LOCAL_KEYS = frozenset({"image_on", "image_path"})


def normalize(data: Any) -> dict[str, Any]:
    """Полный набор параметров из любых данных. Неизвестные ключи отбрасываются."""
    if not isinstance(data, dict):
        data = {}
    return {k: f.clean(data.get(k, f.default)) for k, f in FIELDS.items()}


def make(**changes: Any) -> dict[str, Any]:
    """Прицел из стандартных значений с указанными отличиями."""
    unknown = changes.keys() - FIELDS.keys()
    if unknown:
        raise KeyError(f"неизвестные параметры: {sorted(unknown)}")
    return normalize(changes)


def diff(ch: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in ch.items() if v != DEFAULTS[k]}


def encode(ch: dict[str, Any]) -> str:
    """Код для обмена прицелом."""
    data = {k: v for k, v in diff(ch).items() if k not in LOCAL_KEYS}
    raw = json.dumps(data, separators=(",", ":"), sort_keys=True).encode()
    return CODE_PREFIX + base64.urlsafe_b64encode(zlib.compress(raw, 9)).decode().rstrip("=")


def decode(code: str) -> dict[str, Any]:
    """Прицел из кода. ValueError, если код непригоден."""
    code = "".join(code.split())
    if not code.startswith(CODE_PREFIX) or len(code) > MAX_CODE_LENGTH:
        raise ValueError("Это не код прицела.")
    body = code[len(CODE_PREFIX):]
    try:
        packed = base64.b64decode(body + "=" * (-len(body) % 4), altchars=b"-_", validate=True)
        unpacker = zlib.decompressobj()
        raw = unpacker.decompress(packed, MAX_JSON_LENGTH)
        if not unpacker.eof:
            raise ValueError("данные неполны или слишком велики")
        data = json.loads(raw)
    except (binascii.Error, zlib.error, ValueError, RecursionError) as exc:
        raise ValueError("Код прицела поврежден.") from exc
    if not isinstance(data, dict):
        raise ValueError("Код прицела поврежден.")
    return normalize({k: v for k, v in data.items() if k not in LOCAL_KEYS})


VIVID = ("#00ff66", "#00e5ff", "#ff2d55", "#ffe600", "#ff00d4", "#ffffff", "#ff8a00", "#9dff00")


def randomize(rng: random.Random | None = None) -> dict[str, Any]:
    """Случайный прицел с пригодными для игры размерами."""
    rng = rng or random.Random()
    color, accent = rng.sample(VIVID, 2)
    chance = lambda p: rng.random() < p  # noqa: E731
    base = rng.choice(("rays", "rays", "rays", "ring", "dot"))
    rays = base == "rays" or (base == "ring" and chance(0.4))
    gap = rng.randint(2, 10)
    length = rng.randint(3, 16)
    count = rng.choice((3, 4, 4, 4, 4, 6, 8))
    ring = base == "ring" or chance(0.2)
    return make(
        color=color,
        rays_on=rays, rays_count=count, rays_length=length, rays_gap=gap,
        rays_thickness=rng.randint(1, 4), rays_alt=rng.choice((100, 100, 100, 50, 150)),
        rays_rotation=rng.choice((0, 0, 0, 45)), rays_shape=rng.choice(RAY_SHAPES)[0],
        hide_top=count == 4 and chance(0.2),
        outer_on=rays and chance(0.2), outer_gap=gap + length + rng.randint(3, 6),
        outer_length=rng.randint(2, 6), outer_thickness=rng.randint(1, 3),
        dot_on=base == "dot" or chance(0.5), dot_size=rng.randint(2, 6),
        dot_shape=rng.choice(("circle", "circle", "square", "diamond")),
        dot_color=accent if chance(0.4) else "",
        ring_on=ring, ring_radius=rng.randint(8, 24), ring_thickness=rng.randint(1, 3),
        ring_shape=rng.choice(("circle", "circle", "circle", "square", "diamond", "hexagon")),
        ring_segments=rng.choice((1, 2, 3, 4)), ring_fill=rng.choice((50, 60, 75, 100)),
        ring_rotation=rng.choice((0, 45)), ring_color=accent if chance(0.3) else "",
        outline_on=chance(0.8), outline_size=1,
        glow_on=chance(0.2), glow_size=rng.randint(3, 8),
    )
