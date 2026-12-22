"""Разбор ответа нейросети: JSON, SVG, рисунок символами или код обмена.

Модели окружают ответ пояснениями и допускают мелкие ошибки, поэтому разбор терпим:
исправимое исправляется, а о каждом исправлении сообщается в notes.
"""

from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass, field
from typing import Any

from PySide6.QtCore import QByteArray, QRectF
from PySide6.QtGui import QColor, QImage, QPainter
from PySide6.QtSvg import QSvgRenderer

from . import drawing, model
from .state import MAX_NAME

MAX_TEXT = 300_000
MAX_FOUND = 40
MAX_SHAPES = 1000
SVG_SIDE = 768
DEFAULT_NAME = "Из нейросети"

_FILLED = {**dict.fromkeys("#xX@*█■●", "0"), **{c: c for c in drawing.COLORS}}
_EMPTY = set(". _-·□○")
# Начало объекта с ключом или списка объектов; прочие скобки в тексте не проверяются.
_JSON_START = re.compile(r"""\{(?=\s*["“„«/])|\[(?=\s*[{/])""")
_ALIASES = {"true": True, "yes": True, "on": True, "false": False, "no": False, "off": False}


@dataclass
class Found:
    name: str
    ch: dict[str, Any]
    notes: list[str] = field(default_factory=list)


def read_text(text: str) -> list[Found]:
    """Все прицелы из текста. ValueError с пояснением, если ни одного нет."""
    if len(text) > MAX_TEXT:
        raise ValueError("Текст слишком длинный.")
    codes = re.findall(re.escape(model.CODE_PREFIX) + r"[A-Za-z0-9_-]+", text)
    if codes:
        return [Found(DEFAULT_NAME, model.decode(c)) for c in codes[:MAX_FOUND]]
    entries = _json_entries(text)
    if entries:
        return [_interpret(e) for e in entries[:MAX_FOUND]]
    rows = _symbol_rows(text)
    if rows:
        return [_interpret({"draw": {"pixels": rows}})]
    if "{" in text:
        raise ValueError("JSON не прочитан: ответ обрезан или содержит ошибку. "
                         "Попросите нейросеть прислать его целиком еще раз.")
    raise ValueError("Прицел в тексте не найден. Нужен JSON по инструкции, SVG, "
                     "рисунок символами или код CH1.")


# --- JSON ---

def _tidy(text: str) -> str:
    """Убрать из JSON комментарии, лишние запятые и слова Python, не трогая строки."""
    out, i, quoted = [], 0, False
    while i < len(text):
        c = text[i]
        if quoted:
            if c == "\\":
                out.append(text[i:i + 2])
                i += 2
                continue
            quoted = c != '"'
            out.append(c)
        elif c in '"“”„«»':
            # Типографские кавычки вокруг ключей: до парной включительно.
            if c == '"':
                quoted = True
                out.append(c)
            else:
                end = re.compile("[“”»\"]").search(text, i + 1)
                if not end:
                    return "".join(out)
                out.append(json.dumps(text[i + 1:end.start()], ensure_ascii=False))
                i = end.end()
                continue
        elif text.startswith("//", i):
            i = text.find("\n", i)
            if i < 0:
                break
            continue
        elif text.startswith("/*", i):
            i = text.find("*/", i)
            if i < 0:
                break
            i += 2
            continue
        elif c in "}]":
            while out and out[-1].isspace():
                out.pop()
            if out and out[-1] == ",":
                out.pop()
            out.append(c)
        else:
            word = re.compile(r"\b(True|False|None)\b").match(text, i)
            if word:
                out.append({"True": "true", "False": "false", "None": "null"}[word[0]])
                i = word.end()
                continue
            out.append(c)
        i += 1
    return "".join(out)


def _is_entry(data: Any) -> bool:
    return isinstance(data, dict) and bool(
        data.keys() & (model.FIELDS.keys() | {"params", "draw", "pixels", "shapes"}))


def _entries(data: Any) -> list[dict]:
    if _is_entry(data):
        return [data]
    if isinstance(data, dict):
        data = data.get("crosshairs")
    return [e for e in data if _is_entry(e)] if isinstance(data, list) else []


def _json_entries(text: str) -> list[dict]:
    decoder = json.JSONDecoder()
    found, at, tries = [], 0, 0
    while tries < 60:
        start = _JSON_START.search(text, at)
        if not start:
            break
        tries += 1
        at = start.end()
        for source in (text[start.start():], _tidy(text[start.start():])):
            try:
                data, end = decoder.raw_decode(source)
            except (ValueError, RecursionError):
                continue
            entries = _entries(data)
            if entries:
                found += entries
                # Продолжить после разобранного: длина исправленного текста иная.
                at = start.start() + _balanced(text[start.start():], end)
            break
    return found


def _balanced(text: str, fallback: int) -> int:
    """Длина первого объекта или списка в тексте."""
    depth, quoted, i = 0, False, 0
    while i < len(text):
        c = text[i]
        if quoted:
            if c == "\\":
                i += 1
            elif c == '"':
                quoted = False
        elif c == '"':
            quoted = True
        elif c in "{[":
            depth += 1
        elif c in "}]":
            depth -= 1
            if depth == 0:
                return i + 1
        i += 1
    return fallback


def _coerce(f: model.Field, value: Any) -> Any:
    """Привести запись модели к типу параметра: «4», "red", 1 вместо true."""
    if f.kind == "bool":
        if isinstance(value, str):
            return _ALIASES.get(value.strip().lower(), value)
        return bool(value) if value in (0, 1) else value
    if f.kind in ("int", "float") and isinstance(value, str):
        number = re.fullmatch(r"\s*(-?\d+(?:[.,]\d+)?)\s*(?:px|%|°|ms|мс|hz)?\s*", value, re.I)
        return float(number[1].replace(",", ".")) if number else value
    if f.kind == "choice" and isinstance(value, str):
        return value.strip().lower()
    if f.kind == "color":
        if value is None and f.optional:
            return ""
        if isinstance(value, str) and value.strip():
            return _color(value.strip()) or value
    return value


def _color(text: str) -> str:
    css = re.fullmatch(r"rgba?\(\s*(\d{1,3})\D+(\d{1,3})\D+(\d{1,3}).*\)", text)
    if css:
        return "#%02x%02x%02x" % tuple(min(int(v), 255) for v in css.groups())
    if re.fullmatch(r"#[0-9a-fA-F]{8}", text):
        return text[:7].lower()  # в CSS прозрачность стоит в конце
    c = QColor(text)
    return c.name() if c.isValid() else ""


def _show(value: Any) -> str:
    text = str(value)
    return text if len(text) <= 24 else text[:23] + "…"


def _interpret(data: dict) -> Found:
    notes: list[str] = []
    params = data.get("params")
    given = {k: v for k, v in data.items() if k in model.FIELDS}
    given |= params if isinstance(params, dict) else {}
    extra = {"name", "params", "draw", "pixels", "shapes", "symmetry", "center", "description",
             "comment"}
    unknown = [k for k in (*data, *given) if k not in model.FIELDS and k not in extra]

    changes: dict[str, Any] = {}
    for key, value in given.items():
        f = model.FIELDS.get(key)
        if f is None:
            continue
        if key in model.LOCAL_KEYS or f.kind == "cells":
            notes.append(f"{key}: в ответе нейросети не допускается, пропущено.")
            continue
        wanted = _coerce(f, value)
        clean = f.clean(wanted)
        if clean != wanted and not (f.kind == "int" and isinstance(wanted, float)
                                    and abs(clean - wanted) <= 0.5):
            notes.append(f"{key}: {_show(value)} заменено на {_show(clean) or 'основной'}.")
        changes[key] = clean
    if unknown:
        notes.append("Неизвестные параметры пропущены: "
                     + ", ".join(_show(k) for k in dict.fromkeys(unknown)) + ".")

    cells = _drawing(data, changes, notes)
    if cells:
        changes |= {"draw_on": True, "draw_cells": cells}
    # Если описан слой, но забыт его выключатель, слой подразумевается включенным.
    for section in model.SPEC:
        if section.toggle and section.toggle not in changes and section.toggle != "image_on":
            keys = {f.key for f in section.fields}
            if keys & changes.keys():
                changes[section.toggle] = True
    layers = ("rays_on", "outer_on", "dot_on", "ring_on", "ticks_on", "draw_on")
    if "rays_on" not in changes and any(changes.get(k) for k in layers):
        changes["rays_on"] = False
    ch = model.make(**changes)
    if not any(ch[k] for k in layers) or (ch["draw_on"] and not ch["draw_cells"]
                                          and not any(ch[k] for k in layers[:-1])):
        notes.append("Прицел пуст: ни один слой не включен.")
    name = data.get("name")
    name = " ".join(name.split())[:MAX_NAME] if isinstance(name, str) else ""
    return Found(name or DEFAULT_NAME, ch, notes)


# --- рисунок ---

def _drawing(data: dict, changes: dict, notes: list[str]) -> str:
    draw = data.get("draw") if isinstance(data.get("draw"), dict) else {}
    get = lambda key: draw.get(key, data.get(key))  # noqa: E731
    pixels, shapes = get("pixels"), get("shapes")
    center = str(get("center") or changes.get("draw_center") or "").lower()
    symmetry = str(get("symmetry") or "none").lower()
    if symmetry not in dict(drawing.SYMMETRIES):
        notes.append(f"Симметрия {_show(symmetry)} неизвестна, не применена.")
        symmetry = "none"
    painted: dict[drawing.Cell, str] = {}
    pixel = center == "pixel"
    if isinstance(pixels, str):
        pixels = pixels.strip("\n").splitlines()
    if isinstance(pixels, list) and pixels:
        painted, pixel = _pixels(pixels, notes)
    if isinstance(shapes, list):
        if len(shapes) > MAX_SHAPES:
            notes.append(f"Использованы первые {MAX_SHAPES} фигур.")
        bad = sum(not _shape(s, painted) for s in shapes[:MAX_SHAPES])
        if bad:
            notes.append(f"Фигур с ошибками пропущено: {bad}.")
    full: dict[drawing.Cell, str] = {}
    for tone in drawing.COLORS:
        group = [c for c, t in painted.items() if t == tone]
        full |= dict.fromkeys(drawing.mirror(group, symmetry, pixel), tone)
    # Явно заданная клетка важнее отражения другой.
    full |= {c: t for c, t in painted.items() if drawing.inside(c, pixel)}
    if any(not drawing.inside(c, pixel) for c in painted):
        notes.append(f"Рисунок обрезан: поле {drawing.GRID} x {drawing.GRID} клеток.")
    if full:
        changes["draw_center"] = "pixel" if pixel else "gap"
    return drawing.pack(full)


def _pixels(rows: list, notes: list[str]) -> tuple[dict, bool]:
    rows = ["".join(map(str, r)) if isinstance(r, list) else str(r) for r in rows]
    width, height = max(map(len, rows)), len(rows)
    if any(len(r) != width for r in rows):
        notes.append("Строки рисунка разной длины дополнены справа пустыми клетками.")
    if width % 2 != height % 2:
        notes.append("Четность ширины и высоты различалась, добавлен пустой край.")
        width, height = (width + 1, height) if width % 2 == 0 else (width, height + 1)
    painted, strange = {}, set()
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in _FILLED:
                painted[(x - width // 2, y - height // 2)] = _FILLED[c]
            elif c not in _EMPTY:
                strange.add(c)
    if strange:
        notes.append("Непонятные знаки в рисунке пропущены: " + " ".join(sorted(strange)[:8]))
    return painted, width % 2 == 1


def _cell(value: Any) -> drawing.Cell | None:
    if not isinstance(value, (list, tuple)) or len(value) != 2:
        return None
    if not all(isinstance(v, (int, float)) and not isinstance(v, bool)
               and (isinstance(v, int) or math.isfinite(v)) for v in value):
        return None
    reach = 2 * drawing.HALF
    x, y = (round(min(max(v, -reach), reach)) for v in value)
    return x, y


def _shape(shape: Any, painted: dict) -> bool:
    """Нанести фигуру. False, если ее описание непригодно."""
    if not isinstance(shape, dict):
        return False
    kind = str(shape.get("type", "")).lower()
    a, b = _cell(shape.get("from")), _cell(shape.get("to"))
    solid = shape.get("fill") is True
    if kind == "point":
        a = _cell(shape.get("at")) or a
        cells = [a] if a else []
    elif not a or not b:
        return False
    elif kind == "line":
        cells = drawing.line(a, b)
    elif kind == "rect":
        cells = drawing.solid_box(a, b) if solid else drawing.box(a, b)
    elif kind == "ellipse":
        cells = drawing.ellipse(a, b, solid)
    else:
        return False
    if shape.get("erase") is True:
        for c in cells:
            painted.pop(c, None)
        return bool(cells)
    tone = str(shape.get("color", 0))
    if tone not in drawing.COLORS or len(tone) != 1:
        return False
    painted.update(dict.fromkeys(cells, tone))
    return bool(cells)


def _symbol_rows(text: str) -> list[str]:
    """Самая большая группа строк, состоящих только из знаков рисунка."""
    best, group = [], []
    for line in [*text.splitlines(), "\0"]:
        body = line.rstrip()
        if len(body) >= 3 and all(c in _FILLED or c in _EMPTY for c in body):
            group.append(body)
            continue
        if len(group) >= 3 and len(group) > len(best) and any(c in _FILLED for r in group
                                                              for c in r):
            best = group
        group = []
    if not best:
        return []
    # Общий отступ слева — оформление ответа, а не часть рисунка.
    indent = min(len(r) - len(r.lstrip(" ")) for r in best)
    width = max(map(len, best))
    return [r.ljust(width, ".")[indent:] for r in best]


# --- SVG ---

def find_svg(text: str) -> str:
    found = re.search(r"<svg\b.*?</svg\s*>", text, re.S | re.I)
    return found[0] if found and len(text) <= MAX_TEXT else ""


def render_svg(svg: str) -> QImage:
    """Растеризовать SVG. Ссылки наружу запрещены: файл не должен обращаться к диску и сети."""
    if re.search(r"<!|<\?xml-stylesheet|<\s*(?:\w+:)?(?:image|script|foreignObject)\b|@import",
                 re.sub(r"<!--.*?-->", "", svg, flags=re.S), re.I):
        raise ValueError("SVG содержит вложенные изображения или внешние данные. "
                         "Нужны только простые фигуры.")
    for link in re.findall(r"""(?:href\s*=\s*|url\(\s*)["']?\s*([^"')\s]*)""", svg, re.I):
        if not link.startswith("#"):
            raise ValueError("SVG содержит внешнюю ссылку и не будет открыт.")
    if "xmlns=" not in svg.split(">", 1)[0]:
        svg = re.sub(r"<svg\b", '<svg xmlns="http://www.w3.org/2000/svg"', svg, count=1, flags=re.I)
    renderer = QSvgRenderer(QByteArray(svg.encode()))
    size = renderer.viewBoxF().size()
    if not renderer.isValid() or size.isEmpty():
        raise ValueError("SVG не прочитан: в коде ошибка.")
    k = SVG_SIDE / max(size.width(), size.height())
    image = QImage(max(1, round(size.width() * k)), max(1, round(size.height() * k)),
                   QImage.Format.Format_ARGB32_Premultiplied)
    image.fill(0)
    p = QPainter(image)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    renderer.render(p, QRectF(image.rect()))
    p.end()
    return image
