import pytest
from PySide6.QtCore import QPointF
from PySide6.QtGui import QColor, QImage, QPainter, QPen

from crosshair_overlay import drawing, imagery
from crosshair_overlay.imagery import Options, Source


def canvas(side=600, background="#000000"):
    image = QImage(side, side, QImage.Format.Format_ARGB32)
    image.fill(QColor(background))
    return image


def ring(image, dx=0):
    p = QPainter(image)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    p.setPen(QPen(QColor("#ff3030"), 28))
    p.drawEllipse(QPointF(300 + dx, 300), 200, 200)
    p.setPen(QPen(QColor("#00c0ff"), 28))
    p.drawLine(300 + dx, 60, 300 + dx, 220)
    p.end()
    return image


def checkerboard():
    image = canvas(background="#ffffff")
    p = QPainter(image)
    for y in range(0, 600, 20):
        for x in range(y // 20 % 2 * 20, 600, 40):
            p.fillRect(x, y, 20, 20, QColor("#cccccc"))
    p.end()
    return image


@pytest.mark.parametrize("make", [
    canvas, lambda: canvas(background="#ffffff"), lambda: canvas(background="#00000000"),
    checkerboard], ids=["black", "white", "transparent", "checkerboard"])
def test_background_is_removed(make):
    ch = imagery.to_pixels(Source(ring(make())), Options(size=31))
    painted = drawing.parse(ch["draw_cells"])
    assert (0, 0) not in painted and (-15, -15) not in painted
    assert len(set(painted.values())) == 2  # на стыке нет третьего, смешанного цвета
    assert QColor(ch["color"]).red() > 200 and QColor(ch["draw_c1"]).blue() > 200
    assert painted[(0, -14)] == "1" and painted[(0, 14)] == "0"
    assert ch["draw_center"] == "pixel" and not ch["rays_on"]


def test_size_and_parity():
    source = Source(ring(canvas()))
    for size in (5, 16, 33, 64, 65):
        ch = imagery.to_pixels(source, Options(size=size))
        painted = drawing.parse(ch["draw_cells"])
        assert (ch["draw_center"] == "pixel") == (size % 2 == 1)
        assert all(drawing.inside(c, size % 2 == 1) for c in painted)
        ys = [y for _, y in painted]
        assert max(ys) - min(ys) + 1 <= size


def test_centering():
    source = Source(ring(canvas(), dx=60))
    by_content = drawing.parse(imagery.to_pixels(source, Options(31))["draw_cells"])
    by_image = drawing.parse(imagery.to_pixels(source, Options(31, centering="image"))["draw_cells"])
    middle = lambda cells: (min(x for x, _ in cells) + max(x for x, _ in cells)) / 2  # noqa: E731
    assert abs(middle(by_content)) <= 0.5 and middle(by_image) > 2


def test_pixel_art_keeps_its_size():
    image = canvas(24)
    for i in range(4, 20):
        image.setPixelColor(i, 11, QColor("#00ff00"))
        image.setPixelColor(11, i, QColor("#ffffff"))
    source = Source(image)
    assert imagery.native_size(source) == 16
    ch = imagery.to_pixels(source, Options(size=16))
    painted = drawing.parse(ch["draw_cells"])
    assert len(painted) == 31 and {ch["color"], ch["draw_c1"]} == {"#00ff00", "#ffffff"}


def test_symmetry_vote():
    full = dict.fromkeys(drawing.mirror([(3, 1)], "quad", True), "0")
    damaged = dict(list(full.items())[:3]) | {(7, 7): "1"}
    assert imagery.symmetrize(damaged, "quad", True) == full
    assert imagery.symmetrize(damaged, "none", True) == damaged


def test_picture_mode():
    image, ch = imagery.to_picture(Source(ring(canvas())), Options(size=63))
    assert image.width() == image.height() == 128 and ch["image_size"] == 64 and ch["image_on"]
    assert image.pixelColor(64, 64).alpha() == 0 and image.pixelColor(0, 0).alpha() == 0
    assert image.pixelColor(64, 124).red() > 200
    edges = [image.pixelColor(x, y) for x in range(128) for y in range(70, 128)]
    # Кайма от черного фона дала бы темные полупрозрачные точки.
    assert all(c.red() > 150 for c in edges if 80 < c.alpha() < 255)


def test_hopeless_images(tmp_path):
    with pytest.raises(ValueError):
        Source(QImage())
    with pytest.raises(ValueError):
        imagery.to_pixels(Source(canvas()), Options())
    (tmp_path / "a.png").write_text("нет")
    with pytest.raises(ValueError):
        imagery.read_file(str(tmp_path / "a.png"))
