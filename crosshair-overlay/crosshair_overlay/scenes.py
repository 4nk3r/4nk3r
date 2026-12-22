"""Нарисованные фоны: на них видно, как прицел читается в разных условиях."""

from __future__ import annotations

import math
import random
from functools import lru_cache

from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import (QColor, QLinearGradient, QPainter, QPixmap, QPolygonF,
                           QRadialGradient)

SCENES = (("dusk", "Закат"), ("forest", "Лес"), ("snow", "Снег"), ("city", "Ночь"),
          ("dark", "Темный"), ("light", "Светлый"))
_FLAT = {"dark": ("#1c212c", "#141821"), "light": ("#e9edf4", "#cfd6e2")}
# небо сверху, небо у горизонта, светило, дальний, средний и ближний план
_COLORS = {
    "dusk": ("#33295c", "#f2946b", "#ffe3b0", "#8a5273", "#5a3a5c", "#2a2239"),
    "forest": ("#7fb4cc", "#dcebdc", "#fffbe6", "#86ab97", "#4c7a5c", "#274733"),
    "snow": ("#a9c4de", "#eef4f8", "#ffffff", "#c3d3e2", "#dde7ef", "#f4f8fb"),
    "city": ("#0b1026", "#2c3d6b", "#dfe8ff", "#1f2b50", "#151e3b", "#0b1022"),
}


def _ridge(rng: random.Random, w: int, base: float, height: float, sharp: bool) -> list[QPointF]:
    waves = [(rng.uniform(0.6, 1.2) * f, rng.uniform(0, 7), 1 / f) for f in (1.3, 2.9, 6.1, 13)]
    points = []
    for i in range(65):
        t = i / 64
        v = sum(a * (1 - 2 * abs(((f * t + s) % 1) - 0.5) * 2 if sharp
                     else math.sin(2 * math.pi * f * t + s)) for f, s, a in waves)
        points.append(QPointF(w * t, base - height * (0.5 + 0.35 * v)))
    return points


@lru_cache(maxsize=48)
def scene(name: str, w: int, h: int) -> QPixmap:
    pix = QPixmap(max(w, 1), max(h, 1))
    p = QPainter(pix)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    p.setPen(Qt.PenStyle.NoPen)
    if name in _FLAT:
        g = QLinearGradient(0, 0, 0, h)
        g.setColorAt(0, QColor(_FLAT[name][0]))
        g.setColorAt(1, QColor(_FLAT[name][1]))
        p.fillRect(pix.rect(), g)
        p.end()
        return pix

    rng = random.Random(name)
    top, low, sun, far, middle, near = map(QColor, _COLORS[name])
    horizon = h * 0.62
    g = QLinearGradient(0, 0, 0, horizon)
    g.setColorAt(0, top)
    g.setColorAt(1, low)
    p.fillRect(pix.rect(), g)
    if name == "city":
        for _ in range(60):
            p.setBrush(QColor(255, 255, 255, rng.randint(40, 190)))
            r = rng.uniform(0.4, 1.1)
            p.drawEllipse(QPointF(rng.random() * w, rng.random() * horizon * 0.8), r, r)
    cx, cy, r = w * 0.72, h * (0.2 if name == "city" else 0.36), min(w, h) * 0.07
    halo = QRadialGradient(cx, cy, r * 5)
    glow = QColor(sun)
    glow.setAlpha(110)
    halo.setColorAt(0, glow)
    glow.setAlpha(0)
    halo.setColorAt(1, glow)
    p.fillRect(pix.rect(), halo)
    p.setBrush(sun)
    p.drawEllipse(QPointF(cx, cy), r, r)

    for color, base, height in ((far, 0.66, 0.24), (middle, 0.76, 0.17)):
        p.setBrush(color)
        if name == "city":
            x = -rng.random() * w * 0.05
            while x < w:
                bw = w * rng.uniform(0.05, 0.11)
                bh = h * height * rng.uniform(0.7, 2.1)
                p.setBrush(color)
                p.drawRect(QRectF(x, h * base - bh, bw + 1, h))
                p.setBrush(QColor(255, 214, 130, 150))
                step = max(h * 0.032, 4)
                for row in range(1, int(bh / step)):
                    for col in range(1, 4):
                        if rng.random() < 0.28:
                            p.drawRect(QRectF(x + bw * col / 4 - step / 6,
                                              h * base - bh + row * step, step / 3, step / 2.6))
                x += bw * rng.uniform(1.0, 1.25)
        else:
            line = _ridge(rng, w, h * base, h * height, name != "forest")
            p.drawPolygon(QPolygonF([*line, QPointF(w, h), QPointF(0, h)]))
            if name == "forest":
                for _ in range(46):
                    spot = line[rng.randrange(len(line))]
                    size = h * height * rng.uniform(0.35, 0.8)
                    x = spot.x() + rng.uniform(-8, 8)
                    p.drawPolygon(QPolygonF([QPointF(x, spot.y() - size),
                                             QPointF(x + size * 0.24, spot.y() + 6),
                                             QPointF(x - size * 0.24, spot.y() + 6)]))
    ground = QLinearGradient(0, h * 0.78, 0, h)
    ground.setColorAt(0, near.lighter(125))
    ground.setColorAt(1, near)
    p.setBrush(ground)
    line = _ridge(rng, w, h * 0.86, h * 0.07, False)
    p.drawPolygon(QPolygonF([*line, QPointF(w, h), QPointF(0, h)]))
    p.end()
    return pix
