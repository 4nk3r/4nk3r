import random

from crosshair_overlay import drawing as d


def test_pack_and_parse():
    painted = {(-32, -32): "0", (32, 32): "3", (0, 0): "1"}
    assert d.parse(d.pack(painted)) == painted
    assert d.pack({}) == "" and d.parse("") == {}


def test_symmetry_counts():
    for pixel in (False, True):
        for symmetry, count in (("none", 1), ("x", 2), ("y", 2), ("quad", 4), ("spin", 4),
                                ("oct", 8)):
            cells = d.mirror([(5, 2)], symmetry, pixel)
            assert len(cells) == count
            assert d.mirror(cells, symmetry, pixel) == cells
    assert d.mirror([(0, 0)], "oct", True) == {(0, 0)}


def test_out_of_range_is_dropped():
    assert d.mirror([(32, 0)], "none", False) == set()
    assert d.mirror([(32, 0)], "none", True) == {(32, 0)}


def test_shapes():
    assert d.line((0, 0), (3, 0)) == [(0, 0), (1, 0), (2, 0), (3, 0)]
    assert len(d.box((0, 0), (3, 3))) == 12 and d.box((1, 1), (1, 1)) == [(1, 1)]
    ring = set(d.ellipse((-5, -5), (4, 4)))
    assert ring == d.mirror(ring, "oct", False) and (0, 0) not in ring and (4, 0) in ring


def test_fill():
    ring = dict.fromkeys(d.box((-3, -3), (3, 3)), "0")
    assert len(d.fill(ring, (0, 0), True)) == 25
    assert d.fill(ring, (10, 10), True) == []  # наружная область не замкнута
    assert len(d.fill(ring, (3, 3), True)) == len(ring)


def test_contours_cover_the_same_area():
    rng = random.Random(3)
    for _ in range(50):
        cells = {(rng.randrange(8), rng.randrange(8)) for _ in range(rng.randrange(1, 40))}
        area = sum(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1]))
                   for loop in d.contours(cells)) / 2
        assert area == len(cells)
    assert len(d.contours({(0, 0), (1, 0), (2, 0)})[0]) in (4, 5)
