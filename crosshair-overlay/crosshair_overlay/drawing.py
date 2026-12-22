"""Рисунок по клеткам: хранение, инструменты, симметрия.

Рисунок — строка из GRID x GRID знаков по строкам сверху вниз: «.» — пусто,
«0»–«3» — номер цвета. Завершающие точки отброшены. Координаты клеток отсчитываются
от центра прицела: клетка (0, 0) при центре-пикселе лежит точно в центре, а при центре
между пикселями занимает место справа снизу от него.
"""

from __future__ import annotations

from collections.abc import Iterable

HALF = 32
GRID = 2 * HALF + 1
COLORS = "0123"

Cell = tuple[int, int]
SYMMETRIES = (
    ("none", "Нет"), ("x", "Лево и право"), ("y", "Верх и низ"),
    ("quad", "Четыре стороны"), ("spin", "Поворот на 90°"), ("oct", "Восемь сторон"),
)


def parse(cells: str) -> dict[Cell, str]:
    return {(i % GRID - HALF, i // GRID - HALF): c for i, c in enumerate(cells) if c != "."}


def pack(painted: dict[Cell, str]) -> str:
    row = ["."] * (GRID * GRID)
    for (x, y), c in painted.items():
        row[(y + HALF) * GRID + x + HALF] = c
    return "".join(row).rstrip(".")


def inside(cell: Cell, pixel_center: bool) -> bool:
    top = HALF if pixel_center else HALF - 1
    return -HALF <= cell[0] <= top and -HALF <= cell[1] <= top


def mirror(cells: Iterable[Cell], symmetry: str, pixel_center: bool) -> set[Cell]:
    """Клетки вместе с их отражениями."""
    m = (lambda v: -v) if pixel_center else (lambda v: -1 - v)
    out = set()
    for x, y in cells:
        group = [(x, y)]
        if symmetry in ("x", "quad", "oct"):
            group.append((m(x), y))
        if symmetry in ("y", "quad", "oct"):
            group += [(a, m(b)) for a, b in group]
        if symmetry == "oct":
            group += [(b, a) for a, b in group]
        if symmetry == "spin":
            for _ in range(3):
                a, b = group[-1]
                group.append((m(b), a))
        out.update(c for c in group if inside(c, pixel_center))
    return out


def line(a: Cell, b: Cell) -> list[Cell]:
    steps = max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1)
    return [(round(a[0] + (b[0] - a[0]) * i / steps), round(a[1] + (b[1] - a[1]) * i / steps))
            for i in range(steps + 1)]


def box(a: Cell, b: Cell) -> list[Cell]:
    left, right = sorted((a[0], b[0]))
    top, bottom = sorted((a[1], b[1]))
    return [(x, y) for y in range(top, bottom + 1) for x in range(left, right + 1)
            if x in (left, right) or y in (top, bottom)]


def solid_box(a: Cell, b: Cell) -> list[Cell]:
    left, right = sorted((a[0], b[0]))
    top, bottom = sorted((a[1], b[1]))
    return [(x, y) for y in range(top, bottom + 1) for x in range(left, right + 1)]


def ellipse(a: Cell, b: Cell, solid: bool = False) -> list[Cell]:
    """Эллипс, вписанный в прямоугольник: контур в одну клетку или сплошной."""
    left, right = sorted((a[0], b[0]))
    top, bottom = sorted((a[1], b[1]))
    cx, cy = (left + right) / 2, (top + bottom) / 2
    rx, ry = (right - left + 1) / 2, (bottom - top + 1) / 2

    def full(x: int, y: int) -> bool:
        return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1

    return [(x, y) for y in range(top, bottom + 1) for x in range(left, right + 1)
            if full(x, y) and (solid or not all(full(x + dx, y + dy)
                                      for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))))]


def fill(painted: dict[Cell, str], start: Cell, pixel_center: bool) -> list[Cell]:
    """Связная область одного цвета. Незамкнутая пустая область не заливается."""
    if not inside(start, pixel_center):
        return []
    target = painted.get(start)
    seen, stack = {start}, [start]
    while stack:
        x, y = stack.pop()
        for near in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if near in seen or painted.get(near) != target:
                continue
            if not inside(near, pixel_center):
                if target is None:
                    return []
                continue
            seen.add(near)
            stack.append(near)
    return list(seen)


def contours(cells: Iterable[Cell]) -> list[list[Cell]]:
    """Замкнутые границы области в вершинах сетки. Вершина (x, y) — левый верхний угол клетки."""
    cells = set(cells)
    edges: dict[Cell, list[Cell]] = {}
    for x, y in cells:
        for near, a, b in (((x, y - 1), (x, y), (x + 1, y)),
                           ((x + 1, y), (x + 1, y), (x + 1, y + 1)),
                           ((x, y + 1), (x + 1, y + 1), (x, y + 1)),
                           ((x - 1, y), (x, y + 1), (x, y))):
            if near not in cells:
                edges.setdefault(a, []).append(b)
    loops = []
    while edges:
        start = here = next(iter(edges))
        loop = []
        while True:
            targets = edges[here]
            there = targets.pop()
            if not targets:
                del edges[here]
            # Промежуточные точки прямого отрезка не нужны.
            if len(loop) > 1 and ((loop[-2][0] == loop[-1][0] == here[0])
                                  or (loop[-2][1] == loop[-1][1] == here[1])):
                loop[-1] = here
            else:
                loop.append(here)
            here = there
            if here == start:
                break
        loops.append(loop)
    return loops
