import base64
import json
import random
import zlib

import pytest

from crosshair_overlay import model
from crosshair_overlay.presets import PRESETS


def pack(raw: bytes) -> str:
    return model.CODE_PREFIX + base64.urlsafe_b64encode(zlib.compress(raw)).decode().rstrip("=")


def test_defaults_are_valid():
    assert model.normalize(model.DEFAULTS) == model.DEFAULTS


def test_twenty_distinct_presets():
    assert len(PRESETS) == 20
    assert len({json.dumps(p, sort_keys=True) for p in PRESETS.values()}) == 20


@pytest.mark.parametrize("name", PRESETS)
def test_code_round_trip(name):
    assert model.decode(model.encode(PRESETS[name])) == PRESETS[name]


def test_code_survives_line_breaks():
    code = model.encode(PRESETS["Дробовик"])
    assert model.decode(f" {code[:20]}\n{code[20:]} ") == PRESETS["Дробовик"]


@pytest.mark.parametrize("code", [
    "", "CH1-", "CH1-@@@@", "CH2-abc", "привет", "CH1-" + "A" * 9000,
    pack(b"[1]"), pack(b"{"), pack(b"\xff\xfe"), pack(b"[" * 60000),
    pack(b'"' + b"a" * 10_000_000 + b'"'), model.encode(PRESETS["Дробовик"])[:-6],
])
def test_bad_codes_are_rejected(code):
    with pytest.raises(ValueError):
        model.decode(code)


def test_values_are_clamped_and_replaced():
    ch = model.normalize({"scale": 10**9, "rays_count": "4", "opacity": True, "color": "red",
                          "rays_length": float("nan"), "dot_shape": "?", "unknown": 1,
                          "rays_on": 1, "rays_color": "", "outline_color": ""})
    assert ch["scale"] == 400
    assert ch["rays_count"] == 4 and ch["opacity"] == 100 and ch["rays_length"] == 8
    assert ch["color"] == "#00ff66" and ch["outline_color"] == "#000000"
    assert ch["dot_shape"] == "circle" and ch["rays_on"] is True and ch["rays_color"] == ""
    assert ch.keys() == model.FIELDS.keys()


def test_cells_are_validated():
    assert model.make(draw_cells="01..23...")["draw_cells"] == "01..23"
    for bad in ("4", "0\n", "x", "0" * (65 * 65 + 1), 5):
        assert model.normalize({"draw_cells": bad})["draw_cells"] == ""


def test_dense_drawing_fits_into_a_code():
    rng = random.Random(1)
    ch = model.make(draw_on=True, draw_cells="".join(rng.choice("0123.") for _ in range(4224)) + "0")
    assert model.decode(model.encode(ch)) == ch


def test_image_path_never_travels():
    ch = model.make(image_on=True, image_path="C:/Users/secret/a.png")
    assert model.decode(model.encode(ch))["image_path"] == ""
    code = pack(json.dumps({"image_on": True, "image_path": "//host/share/a.png"}).encode())
    ch = model.decode(code)
    assert ch["image_path"] == "" and ch["image_on"] is False


def test_random_is_always_visible():
    for seed in range(500):
        ch = model.randomize(random.Random(seed))
        assert ch == model.normalize(ch)
        assert ch["rays_on"] or ch["dot_on"] or ch["ring_on"] or ch["draw_cells"]
