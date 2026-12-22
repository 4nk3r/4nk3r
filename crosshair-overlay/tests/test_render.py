import random

import pytest
from PySide6.QtGui import QColor, QImage, QPainter

from crosshair_overlay import drawing, model, render
from crosshair_overlay.presets import PRESETS


def paint(ch, frame=render.Frame(), half=None):
    half = half or render.extent(ch)
    image = QImage(2 * half, 2 * half, QImage.Format.Format_ARGB32_Premultiplied)
    image.fill(0)
    p = QPainter(image)
    p.translate(half, half)
    render.draw(p, ch, frame)
    p.end()
    return image


def pixels(image):
    return {(x, y): image.pixelColor(x, y) for y in range(image.height())
            for x in range(image.width()) if image.pixelColor(x, y).alpha()}


def box(px):
    xs, ys = [x for x, _ in px], [y for _, y in px]
    return min(xs), min(ys), max(xs), max(ys)


def test_classic_cross_is_exact():
    """2 px толщина, отступ 4, длина 8: симметрия и отсутствие размытия."""
    ch = model.make(outline_on=False)
    half = 20
    px = pixels(paint(ch, half=half))
    expected = set()
    for a in range(4, 12):
        for b in (-1, 0):
            expected |= {(half + a, half + b), (half - 1 - a, half + b),
                         (half + b, half + a), (half + b, half - 1 - a)}
    assert set(px) == expected
    assert all(c == QColor("#00ff66") for c in px.values())


@pytest.mark.parametrize("thickness", [1, 2, 3, 4, 5])
@pytest.mark.parametrize("scale", [50, 100, 125, 150, 300])
def test_straight_lines_stay_crisp(thickness, scale):
    ch = model.make(rays_thickness=thickness, scale=scale, outline_on=False, dot_on=True,
                    dot_shape="square", dot_size=2, ring_on=True, ring_shape="square",
                    ring_thickness=1, ticks_on=True, outer_on=True, outer_thickness=1)
    assert {c.alpha() for c in pixels(paint(ch)).values()} == {255}


@pytest.mark.parametrize("name", PRESETS)
def test_presets_fit_their_window(name):
    ch = PRESETS[name]
    half = render.extent(ch)
    for frame in (render.Frame(), render.Frame(time=0.5, spread=1)):
        px = pixels(paint(ch, frame, half + 20))
        assert px
        left, top, right, bottom = box(px)
        assert min(left, top) >= 20 and max(right, bottom) < 2 * half + 20


def test_random_fits_its_window():
    for seed in range(40):
        ch = model.randomize(random.Random(seed))
        half = render.extent(ch)
        px = pixels(paint(ch, half=half + 10))
        assert px and min(box(px)[:2]) >= 10 and max(box(px)[2:]) < 2 * half + 10


def test_hidden_rays():
    ch = model.make(hide_top=True, outline_on=False)
    half = 20
    px = pixels(paint(ch, half=half))
    assert not any(y < half - 1 for _, y in px)
    assert any(y > half + 4 for _, y in px)


def test_zero_length_draws_nothing():
    assert not pixels(paint(model.make(rays_length=0)))


def test_spread_and_fire_color():
    ch = PRESETS["Динамический"]
    calm, fired = pixels(paint(ch)), pixels(paint(ch, render.Frame(spread=1)))
    assert box(fired)[0] == box(calm)[0] - 10
    assert QColor("#ff2d55") in fired.values() and QColor("#ff2d55") not in calm.values()


def test_ads_modes():
    aim = render.Frame(ads=True)
    assert not pixels(paint(model.make(ads="hide"), aim))
    assert pixels(paint(model.make(ads="none"), aim))
    px = pixels(paint(model.make(ads="dot", dot_on=True, dot_size=2, outline_on=False), aim))
    assert 0 < len(px) <= 4


def test_outline_does_not_show_through():
    ch = model.make(color="#ffffff", rays_opacity=50, outline_opacity=100)
    half = 30
    c = paint(ch, half=half).pixelColor(half, half + 7)
    assert c.alpha() in (127, 128) and c.red() > 250


def test_image(tmp_path):
    path = tmp_path / "a.png"
    image = QImage(20, 10, QImage.Format.Format_ARGB32)
    image.fill(QColor("red"))
    image.save(str(path))
    ch = model.make(rays_on=False, image_on=True, image_path=str(path), image_size=40)
    left, top, right, bottom = box(pixels(paint(ch)))
    assert (right - left + 1, bottom - top + 1) == (40, 20)
    ch["image_path"] = str(tmp_path / "missing.png")
    assert not pixels(paint(ch))
    (tmp_path / "bad.png").write_text("x")
    ch["image_path"] = str(tmp_path / "bad.png")
    assert not pixels(paint(ch))


@pytest.mark.parametrize("center", ["gap", "pixel"])
@pytest.mark.parametrize("scale", [100, 200, 300])
def test_drawing_is_exact(center, scale):
    """Каждая клетка занимает ровно scale x scale пикселей и распознается обратно."""
    painted = {(0, 0): "0", (3, -2): "1", (4, -2): "1", (-5, 6): "2", (4, -1): "3"}
    ch = model.make(rays_on=False, outline_on=False, scale=scale, draw_on=True,
                    draw_center=center, draw_cells=drawing.pack(painted))
    half = render.extent(ch)
    px = pixels(paint(ch, half=half))
    k = scale // 100
    assert len(px) == len(painted) * k * k
    tones = {"0": ch["color"], "1": ch["draw_c1"], "2": ch["draw_c2"], "3": ch["draw_c3"]}
    for (x, y), color in px.items():
        cell = render.cell_at(ch, x - half, y - half)
        assert color == QColor(tones[painted[cell]])


def test_drawing_center():
    for center, side in (("pixel", 1), ("gap", 2)):
        pixel = center == "pixel"
        cells = drawing.mirror([(0, 0)], "quad", pixel)
        ch = model.make(rays_on=False, outline_on=False, draw_on=True, draw_center=center,
                        draw_cells=drawing.pack(dict.fromkeys(cells, "0")))
        assert len(pixels(paint(ch))) == side * side


def test_cell_under_rotation():
    ch = model.make(draw_on=True, rotation=90)
    assert render.cell_at(ch, 5, 0) == (0, -6)


def test_every_choice_draws():
    for shape, _ in model.FIELDS["dot_shape"].choices:
        assert pixels(paint(model.make(rays_on=False, dot_on=True, dot_shape=shape, dot_size=12)))
    for shape, _ in model.FIELDS["ring_shape"].choices:
        for fill in (50, 100):
            assert pixels(paint(model.make(rays_on=False, ring_on=True, ring_shape=shape,
                                           ring_fill=fill)))
    for shape, _ in model.RAY_SHAPES:
        assert pixels(paint(model.make(rays_shape=shape)))
