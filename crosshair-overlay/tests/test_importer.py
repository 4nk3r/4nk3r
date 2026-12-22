import json
from pathlib import Path

import pytest

from crosshair_overlay import drawing, importer, model, prompts
from crosshair_overlay.importer import read_text
from crosshair_overlay.presets import PRESETS


def one(data) -> importer.Found:
    found = read_text(data if isinstance(data, str) else json.dumps(data))
    assert len(found) == 1
    return found[0]


def cells(data) -> dict:
    return drawing.parse(one(data).ch["draw_cells"])


@pytest.mark.parametrize("example", prompts.EXAMPLES)
def test_examples_of_the_instruction_are_valid(example):
    item = one(f"Готово:\n```json\n{example}\n```\nЕще вариант?")
    assert item.notes == [] and item.name in example


def test_instruction_lists_every_parameter():
    text = prompts.for_code("синяя точка")
    assert "синяя точка" in text and "[ОПИШИТЕ" not in text
    for key, f in model.FIELDS.items():
        hidden = key.startswith("image_") or f.kind == "cells"
        assert (f"- {key}:" in text) != hidden


def test_instruction_file_is_current():
    path = Path(__file__).parent.parent / "AI_INSTRUCTION.md"
    assert path.read_text(encoding="utf-8") == prompts.document()


def test_list_wrapper_and_neighbours():
    a, b = {"name": "A", "params": {"dot_on": True}}, {"name": "B", "params": {"ring_on": True}}
    for text in (json.dumps([a, b]), json.dumps({"crosshairs": [a, b]}),
                 json.dumps({"result": [a, b]}), f"1) {json.dumps(a)}\n2) {json.dumps(b)}"):
        assert [f.name for f in read_text(text)] == ["A", "B"]


def test_sloppy_json_is_repaired():
    item = one('''Конечно, вот "прицел":
    {
      “name”: “Мой”, // название
      "params": {"dot_on": True, "dot_size": "6px", /* цвет */ "color": "red",
                 "dot_shape": "Diamond", "outline_on": 0,},
    }''')
    ch = item.ch
    assert item.name == "Мой" and item.notes == []
    assert (ch["dot_size"], ch["color"], ch["dot_shape"]) == (6, "#ff0000", "diamond")
    assert ch["dot_on"] and not ch["outline_on"] and not ch["rays_on"]


@pytest.mark.parametrize("text, color", [
    ("#0F8", "#00ff88"), ("#11223380", "#112233"), ("rgba(1, 2, 300, 0.5)", "#0102ff"),
    ("Cyan", "#00ffff")])
def test_colors(text, color):
    assert one({"params": {"dot_on": True, "color": text}}).ch["color"] == color


def test_problems_are_reported():
    item = one({"params": {"dot_on": True, "dot_size": 9999, "laser": 5, "color": "никакой",
                           "scale": 10 ** 400, "image_on": True,
                           "image_path": "//host/share/a.png"}})
    notes = "\n".join(item.notes)
    assert item.ch["dot_size"] == 100 and item.ch["scale"] == 400
    assert item.ch["image_path"] == "" and not item.ch["image_on"]
    for key in ("dot_size", "laser", "color", "scale", "image_path"):
        assert key in notes
    assert "пуст" in one({"params": {"rays_on": False}}).notes[-1]


def test_layer_switch_is_implied():
    assert one({"params": {"ring_radius": 20}}).ch["ring_on"]
    assert not one({"params": {"ring_radius": 20}}).ch["rays_on"]
    assert not one({"params": {"ring_radius": 20, "ring_on": False, "dot_on": True}}).ch["ring_on"]
    assert one({"params": {"color": "#ff0000"}}).ch["rays_on"]


def test_shapes():
    data = {"draw": {"center": "pixel", "symmetry": "quad", "shapes": [
        {"type": "line", "from": [3, 0], "to": [5, 0], "color": 1},
        {"type": "point", "at": [0, 0]},
        {"type": "point", "at": [5, 0], "erase": True},
        {"type": "star", "from": [0, 0], "to": [1, 1]}, {"type": "line", "from": [0]}, 7]}}
    assert cells(data) == {(0, 0): "0", (3, 0): "1", (4, 0): "1", (-3, 0): "1", (-4, 0): "1"}
    assert "пропущено: 3" in one(data).notes[0]
    solid = {"draw": {"shapes": [{"type": "rect", "from": [0, 0], "to": [3, 3], "fill": True}]}}
    assert len(cells(solid)) == 16 and one(solid).ch["draw_center"] == "gap"


def test_huge_shapes_stay_cheap():
    data = {"draw": {"shapes": [{"type": "ellipse", "from": [-10 ** 9, -1e300], "to": [1e9, 9e9],
                                 "fill": True}]}}
    item = one(data)
    assert len(drawing.parse(item.ch["draw_cells"])) == 64 * 64 and "обрезан" in item.notes[0]


def test_pixel_rows():
    assert cells({"pixels": [".0.", "010", ".0."]}) == {
        (0, -1): "0", (-1, 0): "0", (0, 0): "1", (1, 0): "0", (0, 1): "0"}
    assert set(cells({"pixels": "00\n00"})) == {(-1, -1), (0, -1), (-1, 0), (0, 0)}
    item = one({"draw": {"pixels": ["0", "0?0"]}})
    assert len(item.notes) == 3  # разная длина, четность, неизвестный знак


def test_symbol_art():
    item = one("Вот прицел:\n```\n  ..#..\n  ..#..\n  ##.##\n  ..#..\n  ..#..\n```\nНравится?")
    assert item.notes == [] and item.ch["draw_center"] == "pixel"
    assert set(drawing.parse(item.ch["draw_cells"])) == {
        (0, -2), (0, -1), (-2, 0), (-1, 0), (1, 0), (2, 0), (0, 1), (0, 2)}


def test_share_codes():
    found = read_text(f"A: {model.encode(PRESETS['Точка'])}\nB: {model.encode(PRESETS['Ромб'])}")
    assert [f.ch for f in found] == [PRESETS["Точка"], PRESETS["Ромб"]]


@pytest.mark.parametrize("text", [
    "", "просто текст", '{"params": {"dot_on": tru', "{" * 5000, "[" * 100_000, '{"a": 1}',
    "CH1-xxxx", "---\n---\n---", "x" * 400_000, '{"params": 5}x{"shapes": '])
def test_useless_text(text):
    try:
        found = read_text(text)
    except ValueError as exc:
        assert str(exc)
    else:
        assert text.startswith('{"params": 5}') and len(found) == 1


def test_svg():
    svg = importer.find_svg('Держите:\n<svg viewBox="0 0 32 32">\n<circle cx="16" cy="16" r="10" '
                            'stroke="red" fill="none" stroke-width="3"/></svg> вот')
    image = importer.render_svg(svg)
    assert image.width() == image.height() == importer.SVG_SIDE
    assert image.pixelColor(384, 384).alpha() == 0 and image.pixelColor(384, 144).red() == 255


@pytest.mark.parametrize("body", [
    '<image href="//host/share/a.png"/>', '<svg:image href="#a"/>', '<use href="file:///c:/a"/>',
    '<use xlink:href = "http://x"/>', '<rect fill="url(http://x)"/>', "<!ENTITY a 'b'>",
    '<style>@import "a.css";</style>', "<script/>", "<rect"])
def test_unsafe_or_broken_svg(body):
    with pytest.raises(ValueError):
        importer.render_svg(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9">{body}</svg>')
