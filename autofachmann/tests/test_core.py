import json
from datetime import date
from types import SimpleNamespace

import pytest

import autofachmann_gui as af


def sched(plan=None, **cfg):
    return af.Schedule({**af._clone(af.DEFAULT_CONFIG), **cfg}, af.DEFAULT_FERIEN, plan or af.DEFAULT_PLAN)


@pytest.mark.parametrize("text", ["2026-3-7", "2026-03-07", "7.3.2026", "07.03.2026", "7.3.26", " 07.03.2026 "])
def test_parse_date(text):
    assert af.parse_date(text) == date(2026, 3, 7)


@pytest.mark.parametrize("text", ["", "2026-13-01", "31.02.2026", "heute", "03/07/2026"])
def test_parse_date_rejects(text):
    with pytest.raises(ValueError):
        af.parse_date(text)


def test_easter_known_values():
    for y, m, d in [(2024, 3, 31), (2025, 4, 20), (2026, 4, 5), (2027, 3, 28), (2028, 4, 16), (2038, 4, 25)]:
        assert af.easter_sunday(y) == date(y, m, d)


def test_hessen_holidays():
    h = af.hessen_holidays(2026)
    assert h[date(2026, 6, 4)] == "Fronleichnam"
    assert h[date(2026, 5, 14)] == "Christi Himmelfahrt"
    assert date(2026, 12, 24) in h and date(2026, 12, 31) in h
    for m, d in [(1, 6), (8, 15), (10, 31), (11, 1), (11, 18)]:
        assert date(2026, m, d) not in h


def test_schedule_fallback():
    s = sched()
    tue = s.resolve_day_slots(date(2026, 11, 10))  # KW 46
    assert tue.status_key == "half-school" and tue.label == "Berufsschule/Betrieb"
    assert [b.hours for b in tue.blocks] == [4, 4]
    assert s.resolve_day_slots(date(2026, 11, 17)).status_key == "full-present"  # KW 47
    fri = s.resolve_day_slots(date(2026, 11, 13))
    assert fri.status_key == "full-school" and not fri.cleaning_allowed
    ferien = s.resolve_day_slots(date(2026, 10, 9))
    assert ferien.status_key == "full-present" and ferien.cleaning_allowed
    assert not s.resolve_day_slots(date(2026, 10, 7)).cleaning_allowed  # Wednesday
    assert not s.resolve_day_slots(date(2026, 11, 14)).is_open
    assert not s.resolve_day_slots(date(2026, 12, 24)).is_open


def test_schedule_options():
    assert sched(tuesday_school_kw_parity="odd").resolve_day_slots(date(2026, 11, 17)).status_key == "half-school"
    assert sched(tuesday_school_kw_parity="every").resolve_day_slots(date(2026, 11, 17)).status_key == "half-school"
    assert not sched(skip_berufsschule=True).resolve_day_slots(date(2026, 11, 13)).is_open
    assert sched(skip_berufsschule=True).resolve_day_slots(date(2026, 11, 10)).is_open
    assert not sched(work_in_hessen_ferien=False).resolve_day_slots(date(2026, 10, 7)).is_open
    assert sched(use_hessen_holidays=False).resolve_day_slots(date(2026, 12, 24)).is_open
    assert not sched(excluded_dates=["11.11.2026"]).resolve_day_slots(date(2026, 11, 11)).is_open
    assert sched(tuesday_workshop_hours=0).resolve_day_slots(date(2026, 11, 10)).status_key == "full-school"


def test_plan_overrides_parity_and_ferien():
    plan = {"school_year_range": {"start": "2026-08-10", "end": "2027-06-25"},
            "school_tuesdays": ["2026-11-17", "2026-10-06"], "school_fridays": ["2026-11-13"]}
    s = sched(plan)
    assert s.resolve_day_slots(date(2026, 11, 17)).status_key == "half-school"
    assert s.resolve_day_slots(date(2026, 11, 10)).status_key == "full-present"
    assert s.resolve_day_slots(date(2026, 10, 6)).status_key == "half-school"
    ufrei = s.resolve_day_slots(date(2026, 11, 20))
    assert ufrei.status_key == "full-present" and ufrei.cleaning_allowed
    assert s.resolve_day_slots(date(2027, 9, 3)).status_key == "full-school"  # outside range: fallback
    with pytest.raises(ValueError):
        sched({**plan, "school_tuesdays": ["2026-11-18"]})


@pytest.mark.parametrize("text", [
    "Werkstatt gründlich geputzt", "Halle gekehrt", "Reinigung der Werkstatt", "Arbeitsplatz aufgeräumt",
    "Boden in der Halle gewischt", "Werkstattreinigung", "Putzarbeiten"])
def test_cleaning_matches(text):
    assert af.CLEANING_RE.search(text)


@pytest.mark.parametrize("text", [
    "Bremssattel gereinigt und gangbar gemacht", "Drosselklappe gereinigt", "Altöl fachgerecht entsorgt",
    "Werkstattwagen zur Probefahrt vorbereitet", "Radnabe gereinigt, Räder in der Werkstatt montiert"])
def test_technical_cleaning_is_kept(text):
    assert not af.CLEANING_RE.search(text)


FRI_FERIEN, WED, TUE = date(2026, 10, 9), date(2026, 11, 11), date(2026, 11, 10)


def notes_for(d, *lines):
    s = sched().resolve_day_slots(d)
    n = af.parse_notes(list(lines), s)
    return s, n, af.check_notes(s, n)


def test_note_parsing():
    _, n, problems = notes_for(TUE, "BS: 1,5h LF 6 Zündanlage", "BS: Ohmsches Gesetz", "2h Bremsen vorne", "- Ölwechsel (1:30 h)")
    assert [(x.bereich, x.hours) for x in n] == [
        ("Berufsschule", 1.5), ("Berufsschule", None), ("Betrieb", 2), ("Betrieb", 1.5)]
    assert n[3].text == "Ölwechsel"
    assert problems == ["hours in the Betrieb notes add up to 3.5h, expected 4h"]
    assert notes_for(WED, "Zündkerzen mit 25 Nm angezogen")[1][0].hours is None


def test_notes_are_mandatory():
    assert notes_for(WED)[2] == ["no notes for Betrieb"]
    assert "BS:" in notes_for(TUE, "Bremsen vorne")[2][0]
    assert notes_for(WED, "BS: Mathe", "Bremsen")[2]
    assert notes_for(WED, "Fahrzeug nach Freigabe übergeben")[2]


def test_cleaning_rule():
    assert notes_for(FRI_FERIEN, "4h Werkstatt gründlich geputzt", "Räder gewechselt")[2] == []
    assert notes_for(FRI_FERIEN, "5h Werkstatt geputzt", "Räder gewechselt")[2]
    assert notes_for(WED, "Werkstatt geputzt", "Räder gewechselt")[2]


def test_notes_text_roundtrip():
    days = sched().days(date(2026, 10, 5), date(2026, 10, 11))
    text = af.notes_to_text(days, {"2026-10-05": ["Ölwechsel"]})
    back = af.text_to_notes(text)
    assert back["2026-10-05"] == ["Ölwechsel"] and back["2026-10-06"] == []
    assert back["2026-10-09"] == ["4h Werkstatt gründlich geputzt"]
    assert len(back) == 5
    with pytest.raises(ValueError):
        af.text_to_notes("Ölwechsel ohne Datum")


def model(*rows):
    return json.dumps({"rows": [dict(zip(("bereich", "taetigkeit", "dauer_stunden", "notiz_nr"), r)) for r in rows]})


def run_model(d, lines, *rows, blocked=(), recent=()):
    s, n, problems = notes_for(d, *lines)
    assert not problems
    return af.plan_from_model(model(*rows), s, n, list(blocked), list(recent)).rows


def test_model_hours_are_fitted():
    rows = run_model(WED, ["Bremsen vorne", "3h Ölwechsel"], ("Betrieb", "Bremsen vorne erneuert", 1.3, [1]),
                     ("Betrieb", "Motoröl und Filter gewechselt", 9, [2]))
    assert [r.dauer_stunden for r in rows] == [5, 3]


def test_model_must_be_grounded():
    ok = ("Betrieb", "Bremsen erneuert", 8, [1])
    for bad in [("Betrieb", "Klimaanlage befüllt", 8, [7]), ("Berufsschule", "LF 6", 8, [1]), ("Betrieb", "x y z", 8, [])]:
        with pytest.raises(af.PlanRejected):
            run_model(WED, ["Bremsen"], ok, bad)
    with pytest.raises(af.PlanRejected, match="figures"):
        run_model(WED, ["Bremsen"], ("Betrieb", "Bremsen mit 120 Nm montiert", 8, [1]))
    with pytest.raises(af.PlanRejected, match="not covered"):
        run_model(WED, ["Bremsen", "Ölwechsel"], ok)
    with pytest.raises(af.PlanRejected, match="repeated"):
        run_model(WED, ["Bremsen"], ok, recent=["bremsen erneuert"])


def test_model_cleaning_is_replaced_by_note():
    rows = run_model(WED, ["Bremsen vorne"], ("Betrieb", "Bremsen erneuert und Werkstatt geputzt", 8, [1]))
    assert rows[0].taetigkeit == "Bremsen vorne"


def test_overflow_is_merged():
    lines = [f"Arbeit {c}" for c in "ABCDEFG"]
    rows = run_model(WED, lines, *[("Betrieb", f"Arbeit {c}", 1, [i]) for i, c in enumerate("ABCDEFG", 1)])
    assert len(rows) == 5 and rows[-1].taetigkeit == "Arbeit E; Arbeit F; Arbeit G"
    assert sum(r.dauer_stunden for r in rows) == 8 and rows[-1].notiz_nr == [5, 6, 7]


def test_half_school_shares_rows():
    lines = [f"BS: Thema {c}" for c in "ABCD"] + [f"Arbeit {c}" for c in "ABCD"]
    s, n, _ = notes_for(TUE, *lines)
    rows = af.plan_from_notes(s, n, []).rows
    assert len(rows) == 5
    for area in ("Berufsschule", "Betrieb"):
        assert sum(r.dauer_stunden for r in rows if r.bereich == area) == 4


def test_blocked_terms_and_length():
    rows = run_model(WED, ["Bosch Batterie geprüft"], ("Betrieb", "Batterie (Bosch) geprüft " + "sorgfältig " * 40, 8, [1]),
                     blocked=["Bosch"])
    assert "Bosch" not in rows[0].taetigkeit and len(rows[0].taetigkeit) <= 235


def test_durations():
    assert af.format_duration(1.5, "hh:mm") == "01:30" and af.format_duration(4, "decimal") == "4,0"


class FakeClient:
    def __init__(self, *answers):
        self.answers, self.prompts = list(answers), []
        self.models = SimpleNamespace(generate_content=self.call)

    def call(self, model, contents, config):
        self.prompts.append(contents)
        a = self.answers.pop(0)
        if isinstance(a, Exception):
            raise a
        return SimpleNamespace(text=a)


def api_error(code):
    from google.genai import errors
    return errors.APIError(code, {"error": {"message": "x", "status": "x"}})


def test_retry_and_fallback():
    s, n, _ = notes_for(WED, "Bremsen")
    good = model(("Betrieb", "Bremsen erneuert", 8, [1]))
    waits = []
    c = FakeClient(api_error(429), api_error(503), good)
    d = af.Drafter(af._clone(af.DEFAULT_CONFIG), print, client=c, sleep=waits.append)
    assert d.draft(s, n, [], []).rows[0].taetigkeit == "Bremsen erneuert" and waits == [2, 4]
    c = FakeClient(*[model(("Betrieb", "Getriebe zerlegt", 8, [9]))] * 3)
    d = af.Drafter(af._clone(af.DEFAULT_CONFIG), print, client=c)
    assert d.draft(s, n, [], []).rows[0].taetigkeit == "Bremsen"
    assert "ABGELEHNT" in c.prompts[1]
    with pytest.raises(Exception):
        af.Drafter(af._clone(af.DEFAULT_CONFIG), print, client=FakeClient(api_error(403))).draft(s, n, [], [])


def test_schema_is_accepted_by_sdk():
    from google import genai
    from google.genai import _transformers
    schema = _transformers.t_schema(genai.Client(api_key="x")._api_client, af.DayReportPlan)
    dumped = json.dumps(schema.model_dump(mode="json", exclude_none=True))
    assert '"max_items": 5' in dumped and '"max_length": 235' in dumped


@pytest.mark.parametrize("method,url,body,blocked", [
    ("POST", "/api/day", '{"rows":[],"released":false,"release_date":null}', False),
    ("POST", "/api/day", '{"rows":[],"released":true}', True),
    ("POST", "/api/day", '{"action":"submit_for_approval"}', True),
    ("POST", "/api/day", '{"a":"zur \\u00dcberpr\\u00fcfung"}', True),
    ("POST", "/api/day", '{"p":"{\\"status\\":\\"eingereicht\\"}"}', True),
    ("PATCH", "/api/day/5/freigabe", "", True),
    ("PUT", "/api/day", "status=zur+%C3%9Cberpr%C3%BCfung", True),
    ("POST", "/api/day", "status=draft&text=Bremsen", False),
    ("POST", "/tag", "presence=full-present&approval=&description_0=Bremsen", False),
    ("POST", "/tag", "presence=full-present&approval=requested&description_0=Bremsen", True),
    ("POST", "/tag", "released=0&description_0=Bremsen", False),
    ("POST", "/tag", '{"approval":"requested"}', True),
    ("POST", "/tag", '{"approval":"draft"}', False),
    ("POST", "/tag", '--x\r\nContent-Disposition: form-data; name="approval"\r\n\r\nrequested\r\n--x--', True),
    ("POST", "/tag", '--x\r\nContent-Disposition: form-data; name="approval"\r\n\r\n\r\n--x--', False),
    ("GET", "/tag/5/freigeben", None, True),
    ("GET", "/tag/5/release", None, True),
    ("GET", "/assets/release/app.js", None, False),
])
def test_guard_rules(method, url, body, blocked):
    assert af.is_submission(method, "https://x.de" + url, body.encode() if body is not None else None) is blocked


def test_save_label_allowlist():
    for ok in ("Speichern", "Entwurf speichern", "Als Entwurf speichern", "Entwurf"):
        assert af.SAVE_LABEL_RE.fullmatch(ok)
    for bad in ("Speichern und einreichen", "Speichern & weiter", "Freigeben"):
        assert not af.SAVE_LABEL_RE.fullmatch(bad)


PAGE = """Ausbildungsnachweis Nr. {n}
Name: Max Mustermann
Montag 02.03.2026
Bremsbel\u00e4ge vorne erneuert und Brems-
fl\u00fcssigkeit gewechselt 3,5 h
\ufb02\u00fcssigkeiten
Pr\u00fcfung der Beleuchtung durchgef\u00fchrt 02:00
Batterie gepr\u00fcft und Lade-
und Startstrom gemessen 2,5
Freitag
Berufsschule LF 6 Z\u00fcndanlage 8,0 h
Zylinderkopfschrauben mit
Gesamt 8,0
Seite {n} von 3"""


def test_history_cleaning():
    out = af.clean_history_pages([PAGE.format(n=i) for i in (1, 2, 3)])
    assert out == ["Bremsbel\u00e4ge vorne erneuert und Bremsfl\u00fcssigkeit gewechselt",
                   "Pr\u00fcfung der Beleuchtung durchgef\u00fchrt",
                   "Batterie gepr\u00fcft und Lade- und Startstrom gemessen"]
    assert af.normalize_text("O\ufb00ene \ufb01lter \ufb02ansch") == "Offene filter flansch"


def test_pdf_import(tmp_path):
    from reportlab.pdfgen import canvas
    pdf = tmp_path / "a.pdf"
    c = canvas.Canvas(str(pdf))
    for y, line in enumerate(["Ausbildungsnachweis Nr. 1", "Bremsscheiben vorne erneuert 4,0 h", "Berufsschule Deutsch 2,0 h"]):
        c.drawString(50, 780 - 20 * y, line)
    c.save()
    stores = af.Stores(tmp_path)
    assert af.import_pdf_history([str(pdf)], stores) == (1, 1)
    assert af.import_pdf_history([str(pdf)], stores) == (0, 1)
    assert stores.read(af.HISTORY_NAME, []) == ["Bremsscheiben vorne erneuert"]


def test_stores(tmp_path):
    s = af.Stores(tmp_path)
    s.write(af.CONFIG_NAME, {"lehrjahr": 3, "selectors": {"main": "#x"}, "unknown": 1})
    cfg = s.config()
    assert cfg["lehrjahr"] == 3 and cfg["selectors"]["main"] == "#x" and cfg["selectors"]["edit_button"] == "#edit_button"
    s.write(af.STATE_NAME, {"filled_dates": ["2026-11-02"], "recent_texts": ["a"]})
    assert "2026-11-02" in s.state()["filled"]
    s.path(af.CONFIG_NAME).write_text("{broken")
    with pytest.raises(ValueError):
        s.config()
