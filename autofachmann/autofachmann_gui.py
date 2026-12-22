"""autoFACHMANN draft assistant.

Turns the trainee's own daily notes into Berichtsheft drafts, checks them against the
school/holiday calendar and stores them as *drafts* on berichtsheft.autofachmann.de.

Two rules are built into the code and have no setting:
  * nothing is ever submitted for approval (DOM guard + network guard + button allowlist);
  * every generated row must cite a note written by the user. Days without notes are skipped.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import queue
import re
import sys
import threading
import time
from collections import Counter
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Callable, Literal
from urllib.parse import parse_qsl, unquote_plus, urlsplit

from playwright.async_api import Error as PlaywrightError
from pydantic import BaseModel, Field, ValidationError

# ---------------------------------------------------------------------------
# Paths and JSON stores
# ---------------------------------------------------------------------------
if getattr(sys, "frozen", False):
    BASE_DIR = Path(sys.executable).resolve().parent
else:
    BASE_DIR = Path(__file__).resolve().parent

# A frozen Playwright looks for browsers inside its own bundle unless told otherwise.
if "PLAYWRIGHT_BROWSERS_PATH" not in os.environ:
    _candidates = [BASE_DIR / "browsers"]
    if os.environ.get("LOCALAPPDATA"):
        _candidates.append(Path(os.environ["LOCALAPPDATA"]) / "ms-playwright")
    for _c in _candidates:
        if _c.exists():
            os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(_c)
            break

CONFIG_NAME = "app_config.json"
HISTORY_NAME = "history_berichte.json"
STATE_NAME = "filled_drafts_log.json"
FERIEN_NAME = "hessen_ferien.json"
PLAN_NAME = "fes_11bm09_plan.json"
NOTES_NAME = "tagesnotizen.json"
PROFILE_NAME = "browser_profile"

MAX_ROWS = 5
MAX_ROW_CHARS = 235
PORTAL_CHAR_LIMIT = 1275

WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
          "August", "September", "Oktober", "November", "Dezember"]

DEFAULT_CONFIG = {
    "api_key": "",
    "use_ai": True,
    "model_name": "gemini-flash-latest",
    "api_retries": 4,
    "lehrjahr": 2,
    "blocked_terms": [],
    "duration_format": "hh:mm",
    "abteilung_betrieb": "Werkstatt",
    "abteilung_schule": "Berufsschule",
    "login_url": "https://lernwelt.vogel.de/",
    "calendar_url": "https://berichtsheft.autofachmann.de/kalender/v2",
    "day_url_template": "",
    "start_date": "",
    "end_date": "",
    "verify_portal_before_fill": True,
    "skip_berufsschule": False,
    "use_hessen_holidays": True,
    "work_in_hessen_ferien": True,
    "tuesday_school_kw_parity": "even",
    "tuesday_school_hours": 4.0,
    "tuesday_workshop_hours": 4.0,
    "friday_school_hours": 8.0,
    "betrieb_hours": 8.0,
    "excluded_dates": [],
    "max_days_per_run": 5,
    "pause_between_days_s": 3.0,
    "pause_between_steps_ms": 250,
    "page_timeout_s": 20.0,
    "login_wait_s": 300.0,
    "status_values": {
        "half-school": "half-school",
        "full-present": "full-present",
        "full-school": "full-school",
    },
    "selectors": {
        "main": "#mainwrapper",
        "day_title": "#mainwrapper h1, #mainwrapper h2, #mainwrapper h3, #mainwrapper .day-title",
        "edit_button": "#edit_button",
        # description_N, duration_N, department_N, presence and btn-* are taken from the portal's own form script.
        "activity": "[id^='activity_edit'], textarea[name^='description_']",
        "duration": "[id^='duration_edit'], input[name^='duration_']",
        "department": "[id^='department_edit'], input[name^='department_']",
        "status": "input[name='presence'], select[id*='status'], select[name*='status']",
        "add_row": "a[data-infinity-id='btn-add-activity']",
        "save": "[data-infinity-id='btn-save__close']",
        "calendar_prev": "[aria-label*='Vorheriger'], .calendar-prev",
        "calendar_next": "[aria-label*='Nächster'], .calendar-next",
    },
}

# Source: https://kultus.hessen.de/schulsystem/ferien/ferientermine (2025/26: KMK list).
# "Bewegliche Ferientage" are set by each school: enter them as excluded dates or via the school plan.
DEFAULT_FERIEN = {
    "ferien": [
        {"name": "Herbstferien", "start": "2025-10-06", "end": "2025-10-18"},
        {"name": "Weihnachtsferien", "start": "2025-12-22", "end": "2026-01-10"},
        {"name": "Osterferien", "start": "2026-03-30", "end": "2026-04-10"},
        {"name": "Sommerferien", "start": "2026-06-29", "end": "2026-08-07"},
        {"name": "Herbstferien", "start": "2026-10-05", "end": "2026-10-17"},
        {"name": "Weihnachtsferien", "start": "2026-12-23", "end": "2027-01-12"},
        {"name": "Osterferien", "start": "2027-03-22", "end": "2027-04-02"},
        {"name": "Sommerferien", "start": "2027-06-28", "end": "2027-08-06"},
        {"name": "Herbstferien", "start": "2027-10-04", "end": "2027-10-16"},
        {"name": "Weihnachtsferien", "start": "2027-12-23", "end": "2028-01-11"},
        {"name": "Osterferien", "start": "2028-04-03", "end": "2028-04-14"},
        {"name": "Sommerferien", "start": "2028-07-03", "end": "2028-08-11"},
        {"name": "Herbstferien", "start": "2028-10-09", "end": "2028-10-20"},
        {"name": "Weihnachtsferien", "start": "2028-12-27", "end": "2029-01-12"},
        {"name": "Osterferien", "start": "2029-03-29", "end": "2029-04-13"},
        {"name": "Sommerferien", "start": "2029-07-16", "end": "2029-08-24"},
        {"name": "Herbstferien", "start": "2029-10-15", "end": "2029-10-26"},
        {"name": "Weihnachtsferien", "start": "2029-12-24", "end": "2030-01-11"},
        {"name": "Osterferien", "start": "2030-04-08", "end": "2030-04-22"},
        {"name": "Sommerferien", "start": "2030-07-22", "end": "2030-08-30"},
    ]
}

# Empty lists mean "no plan known": the engine then falls back to Ferien + KW parity.
DEFAULT_PLAN = {
    "class": "11BM09",
    "school_year_range": {"start": "", "end": ""},
    "school_tuesdays": [],
    "school_fridays": [],
}

DEFAULT_STATE = {"filled": {}, "recent_texts": [], "previews": {}}


def _clone(obj):
    return json.loads(json.dumps(obj))


class Stores:
    """All JSON files next to the script / .exe. Writes are atomic."""

    def __init__(self, base: Path = BASE_DIR):
        self.base = Path(base)
        self._lock = threading.Lock()

    def path(self, name: str) -> Path:
        return self.base / name

    def read(self, name: str, default):
        p = self.path(name)
        if not p.exists():
            return _clone(default)
        try:
            return json.loads(p.read_text(encoding="utf-8-sig"))
        except ValueError as exc:
            # Falling back to defaults would silently overwrite the user's data later.
            raise ValueError(f"{name} is not valid JSON: {exc}") from exc

    def write(self, name: str, data) -> None:
        p = self.path(name)
        tmp = p.with_suffix(p.suffix + ".tmp")
        with self._lock:
            tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
            os.replace(tmp, p)

    def config(self) -> dict:
        cfg = _clone(DEFAULT_CONFIG)
        for key, val in self.read(CONFIG_NAME, {}).items():
            if key not in cfg:
                continue
            if isinstance(cfg[key], dict) and isinstance(val, dict):
                cfg[key].update(val)
            else:
                cfg[key] = val
        return cfg

    def state(self) -> dict:
        raw = self.read(STATE_NAME, DEFAULT_STATE)
        state = _clone(DEFAULT_STATE)
        state.update({k: raw[k] for k in state if k in raw})
        for iso in raw.get("filled_dates", []):  # format of the earlier script
            state["filled"].setdefault(iso, {"source": "imported"})
        return state


# ---------------------------------------------------------------------------
# Dates, holidays, schedule
# ---------------------------------------------------------------------------
def parse_date(text: str) -> date:
    """Accepts YYYY-M-D, D.M.YYYY and D.M.YY."""
    s = str(text).strip()
    m = re.fullmatch(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})", s)
    if m:
        return date(int(m[1]), int(m[2]), int(m[3]))
    m = re.fullmatch(r"(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})", s)
    if m:
        year = int(m[3]) + (2000 if len(m[3]) == 2 else 0)
        return date(year, int(m[2]), int(m[1]))
    raise ValueError(f"Invalid date '{s}'. Use YYYY-M-D or DD.MM.YYYY.")


def easter_sunday(year: int) -> date:
    """Meeus/Jones/Butcher algorithm (Gregorian)."""
    a = year % 19
    b, c = divmod(year, 100)
    d, e = divmod(b, 4)
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    month, day = divmod(h + l - 7 * m + 114, 31)
    return date(year, month, day + 1)


def hessen_holidays(year: int) -> dict[date, str]:
    """Public holidays in Hessen plus 24.12./31.12.

    24.12. and 31.12. are not public holidays; they are treated as company-closed days.
    Not observed in Hessen: Heilige Drei Könige, Mariä Himmelfahrt, Reformationstag,
    Allerheiligen, Buß- und Bettag.
    """
    e = easter_sunday(year)
    return {
        date(year, 1, 1): "Neujahr",
        e - timedelta(days=2): "Karfreitag",
        e + timedelta(days=1): "Ostermontag",
        date(year, 5, 1): "Tag der Arbeit",
        e + timedelta(days=39): "Christi Himmelfahrt",
        e + timedelta(days=50): "Pfingstmontag",
        e + timedelta(days=60): "Fronleichnam",
        date(year, 10, 3): "Tag der Deutschen Einheit",
        date(year, 12, 24): "Heiligabend (betriebsfrei)",
        date(year, 12, 25): "1. Weihnachtstag",
        date(year, 12, 26): "2. Weihnachtstag",
        date(year, 12, 31): "Silvester (betriebsfrei)",
    }


Bereich = Literal["Betrieb", "Berufsschule"]


@dataclass(frozen=True)
class Block:
    bereich: str
    hours: float


@dataclass(frozen=True)
class DaySlots:
    day: date
    status_key: str  # half-school | full-present | full-school | closed
    blocks: tuple[Block, ...]
    reason: str

    @property
    def is_open(self) -> bool:
        return bool(self.blocks)

    @property
    def label(self) -> str:
        return "/".join(b.bereich for b in self.blocks) or "geschlossen"

    @property
    def cleaning_allowed(self) -> bool:
        """Friday spent in the workshop because there is no school (Ferien/Ufrei)."""
        return self.day.weekday() == 4 and self.status_key == "full-present"

    def describe(self) -> str:
        hours = " + ".join(f"{b.bereich} {b.hours:g}h" for b in self.blocks)
        head = f"{self.day.isoformat()} {WEEKDAYS[self.day.weekday()]} KW{self.day.isocalendar().week:02d}"
        return f"{head} | {hours or 'geschlossen'} | {self.reason}"


class Schedule:
    def __init__(self, cfg: dict, ferien: dict, plan: dict):
        self.cfg = cfg
        self.ferien = [
            (parse_date(f["start"]), parse_date(f["end"]), f.get("name", "Ferien"))
            for f in ferien.get("ferien", [])
        ]
        self.school_days = {
            1: {parse_date(d) for d in plan.get("school_tuesdays", [])},
            4: {parse_date(d) for d in plan.get("school_fridays", [])},
        }
        for weekday, days in self.school_days.items():
            wrong = sorted(d.isoformat() for d in days if d.weekday() != weekday)
            if wrong:
                raise ValueError(f"{PLAN_NAME}: not a {WEEKDAYS[weekday]}: {', '.join(wrong)}")
        rng = plan.get("school_year_range") or {}
        if isinstance(rng, list):
            rng = dict(zip(("start", "end"), rng))
        self.plan_range = (
            (parse_date(rng["start"]), parse_date(rng["end"]))
            if rng.get("start") and rng.get("end") else None
        )
        self.excluded = {parse_date(d) for d in cfg.get("excluded_dates", [])}

    def ferien_name(self, d: date) -> str | None:
        return next((name for start, end, name in self.ferien if start <= d <= end), None)

    def _is_school_day(self, d: date) -> tuple[bool, str]:
        wd = d.weekday()
        if wd not in (1, 4):
            return False, "Betriebstag"
        days = self.school_days[wd]
        if days and self.plan_range and self.plan_range[0] <= d <= self.plan_range[1]:
            return (True, "Schulplan") if d in days else (False, "Ufrei laut Schulplan")
        name = self.ferien_name(d)
        if name:
            return False, name
        if wd == 4:
            return True, "regulärer Schulfreitag"
        parity = self.cfg["tuesday_school_kw_parity"]
        even = d.isocalendar().week % 2 == 0
        school = parity == "every" or even == (parity == "even")
        return school, f"KW-Parität ({parity})"

    def resolve_day_slots(self, d: date) -> DaySlots:
        def closed(reason: str) -> DaySlots:
            return DaySlots(d, "closed", (), reason)

        if d.weekday() > 4:
            return closed("Wochenende")
        if d in self.excluded:
            return closed("ausgeschlossenes Datum")
        if self.cfg["use_hessen_holidays"]:
            holiday = hessen_holidays(d.year).get(d)
            if holiday:
                return closed(holiday)

        school, source = self._is_school_day(d)
        if school:
            if d.weekday() == 1:
                sh = float(self.cfg["tuesday_school_hours"])
                wh = float(self.cfg["tuesday_workshop_hours"])
            else:
                sh, wh = float(self.cfg["friday_school_hours"]), 0.0
            if wh <= 0 and self.cfg["skip_berufsschule"]:
                return closed("Berufsschule (skip_berufsschule)")
            blocks = [Block("Berufsschule", sh)]
            if wh > 0:
                blocks.append(Block("Betrieb", wh))
            return DaySlots(d, "half-school" if wh > 0 else "full-school", tuple(blocks), source)

        name = self.ferien_name(d)
        if name and not self.cfg["work_in_hessen_ferien"]:
            return closed(f"{name} (work_in_hessen_ferien = aus)")
        return DaySlots(d, "full-present", (Block("Betrieb", float(self.cfg["betrieb_hours"])),), name or source)

    def days(self, start: date, end: date) -> list[DaySlots]:
        return [self.resolve_day_slots(start + timedelta(days=i)) for i in range((end - start).days + 1)]


# ---------------------------------------------------------------------------
# Text cleaning
# ---------------------------------------------------------------------------
LIGATURES = str.maketrans({
    "\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl",
    "\ufb05": "st", "\ufb06": "st", "\u00ad": "", "\u00a0": " ", "\u200b": "",
})

# Submission vocabulary. "Überprüfung" is the label the portal documentation uses.
SUBMIT_RE = re.compile(
    r"(freigabe|freigeben|freigegeben|einreichen|eingereicht|abschicken|zur[\s_+-]*(?:über|ueber)prüfung"
    r"|release|submit[\s_-]*for[\s_-]*approval|btn-save__request)",
    re.IGNORECASE,
)
# The portal form submits a day by posting approval=requested. "approval" alone is also part of every draft.
APPROVAL_VALUE_RE = re.compile(r"request|approv|submit|grant|accept|eingereicht|freig", re.IGNORECASE)

# Janitorial work only; "Bremssattel gereinigt" is a technical activity and must not match.
_PLACE = r"(?:werkstatt\w*|halle\w*|hof\w*|(?:hallen|werkstatt)?boden|böden|sozialr[aä]um\w*|arbeitspl[aä]tz\w*|hebebühnen?\w*)"
_CLEAN = r"(?:geputzt|putzen|gereinigt|reinigen|reinigung|gekehrt|kehren|gefegt|fegen|gewischt|wischen|aufgeräumt|aufräumen|gesäubert|säubern|sauber)"
CLEANING_RE = re.compile(
    rf"(\b{_PLACE}\b(?:\W+\w+){{0,3}}?\W+{_CLEAN}\b|\b{_CLEAN}\b(?:\W+\w+){{0,2}}?\W+{_PLACE}\b"
    r"|\bwerkstattreinigung\b|\bputz(?:arbeiten|dienst)\b|\baufräumarbeiten\b|\bmüll\s+(?:entsorgt|rausgebracht)\b"
    r"|\b(?:gekehrt|gefegt)\b)",
    re.IGNORECASE,
)


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.translate(LIGATURES)).strip()


def remove_blocked_terms(text: str, terms: list[str]) -> str:
    for term in terms:
        if term.strip():
            text = re.sub(rf"(?<!\w){re.escape(term.strip())}(?!\w)", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\(\s*\)", "", text)
    text = re.sub(r"\s+([,.;:])", r"\1", text)
    return re.sub(r"\s+", " ", text).strip(" ,;-")


def clip(text: str, limit: int = MAX_ROW_CHARS) -> str:
    if len(text) <= limit:
        return text
    return text[:limit + 1].rsplit(" ", 1)[0][:limit].rstrip(" ,;-")


_HOURS_SUFFIX = re.compile(
    r"[\s(|]+(?:\d{1,2}[.,]\d{1,2}|\d{1,2}:\d{2}|\d{1,2})\s*(?:h|std\.?|stunden?)?\)?\s*$", re.IGNORECASE)
_HOURS_UNIT = re.compile(r"(?:\d[.,:]\d+|\b\d{1,2}\s*(?:h|std\.?|stunden?))\)?\s*$", re.IGNORECASE)
_HEADER = re.compile(
    r"^(?:ausbildungsnachweis|berichtsheft|name\b|vorname\b|ausbildungs(?:jahr|beruf|betrieb|woche|zeit)|lehrjahr"
    r"|seite\s*\d|\d+\s*(?:/|von)\s*\d+$|kw\s*\d|kalenderwoche|woche\s+vom|datum\b|unterschrift|abteilung\b|t[aä]tigkeit(?:en)?\b\W*(?:dauer|$)"
    r"|dauer\b|gesamt|summe|status\b|erstellt|gedruckt|https?:|www\.)", re.IGNORECASE)
_NOISE = re.compile(
    r"\b(?:berufsschule|unterricht|lernfeld|lf\s*\d+|deutsch|englisch|religion|ethik|sport|powi|politik|mathe\w*"
    r"|wirtschaftskunde|sozialkunde|klassenarbeit|urlaub|krank\w*|feiertag|freigegeben|eingereicht|entwurf)\b", re.IGNORECASE)
_DAY_PREFIX = re.compile(
    r"^(?:(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|mo|di|mi|do|fr)\b[.,:]?\s*)?"
    r"(?:\d{1,2}\.\d{1,2}\.(?:\d{2,4})?\s*)?(?:(?:werkstatt|betrieb)\s*[:|-]\s*)?[-•*·–]?\s*", re.IGNORECASE)
_DANGLING = re.compile(r"(?:[-,/(&+]|\b(?:und|oder|mit|für|von|der|die|das|den|dem|des|am|an|im|in|zur|zum|bei|auf|nach|sowie))$",
                       re.IGNORECASE)


def clean_history_pages(pages: list[str]) -> list[str]:
    """Extracts complete workshop phrases from the raw text of old report PDFs."""
    page_lines = [[normalize_text(x) for x in p.splitlines() if x.strip()] for p in pages]
    repeated: set[str] = set()
    if len(page_lines) >= 3:
        # Only the outer lines of a page can be running headers or footers.
        edge = Counter(x for lines in page_lines for x in {*lines[:3], *lines[-3:]})
        repeated = {x for x, n in edge.items() if n >= 0.6 * len(page_lines)}

    out: list[str] = []
    buf = ""

    def flush():
        nonlocal buf
        text, buf = buf.strip(" ,;|"), ""
        if (len(text) >= 10 and len(text.split()) >= 2 and not text[0].islower()
                and not _DANGLING.search(text) and not _NOISE.search(text)):
            out.append(clip(text))

    for lines in page_lines:
        for raw in lines:
            if raw in repeated or _HEADER.match(raw):
                flush()
                continue
            starts_entry = bool(re.match(r"^[-•*·–]\s", raw)) or _DAY_PREFIX.match(raw).end() > 0
            line = raw[_DAY_PREFIX.match(raw).end():]
            ends_entry = bool(_HOURS_UNIT.search(line))
            if ends_entry:
                line = _HOURS_SUFFIX.sub("", line).strip()
            if not line:
                flush()
                continue
            continues = bool(buf) and not starts_entry and (line[0].islower() or _DANGLING.search(buf))
            if not continues:
                flush()
                buf = line
            elif buf.endswith("-") and line[0].islower() and not re.match(r"(und|oder|bzw)\b", line):
                buf = buf[:-1] + line
            elif buf.endswith("-") and line[0].isupper():
                buf += line
            else:
                buf += " " + line
            if ends_entry:
                flush()
        flush()
    return list(dict.fromkeys(out))


def import_pdf_history(paths: list[str], stores: Stores) -> tuple[int, int]:
    from pypdf import PdfReader

    found: list[str] = []
    for p in paths:
        found += clean_history_pages([page.extract_text() or "" for page in PdfReader(p).pages])
    old = stores.read(HISTORY_NAME, [])
    merged = list(dict.fromkeys([normalize_text(x) for x in old] + found))
    stores.write(HISTORY_NAME, merged)
    return len(merged) - len(set(old)), len(merged)


# ---------------------------------------------------------------------------
# Notes: the only source of facts
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class Note:
    nr: int
    bereich: str
    text: str
    hours: float | None = None


_NOTE_AREA = re.compile(r"^(bs|schule|berufsschule|betrieb|werkstatt)\s*:\s*", re.IGNORECASE)
_NOTE_HOURS_PRE = re.compile(r"^(?:(\d{1,2}):(\d{2})|(\d{1,2}(?:[.,]\d+)?))\s*(?:h|std\.?|stunden?)\b\s*[:\-–]?\s*", re.IGNORECASE)
_NOTE_HOURS_POST = re.compile(r"\s*\(?(?:(\d{1,2}):(\d{2})|(\d{1,2}(?:[.,]\d+)?))\s*(?:h|std\.?|stunden?)\)?\s*$", re.IGNORECASE)


def parse_notes(lines: list[str], slots: DaySlots) -> list[Note]:
    """'2h Bremsbeläge vorne' / 'BS: LF 6 Zündanlage (1,5h)' -> Note objects."""
    default = "Betrieb" if any(b.bereich == "Betrieb" for b in slots.blocks) else "Berufsschule"
    notes: list[Note] = []
    for line in lines:
        text = normalize_text(line).lstrip("-•* ").strip()
        bereich = default
        m = _NOTE_AREA.match(text)
        if m:
            bereich = "Berufsschule" if m[1].lower() in ("bs", "schule", "berufsschule") else "Betrieb"
            text = text[m.end():]
        hours = None
        for rx in (_NOTE_HOURS_PRE, _NOTE_HOURS_POST):
            m = rx.search(text)
            if m:
                hours = int(m[1]) + int(m[2]) / 60 if m[1] else float(m[3].replace(",", "."))
                text = (text[:m.start()] + text[m.end():]).strip()
                break
        if text:
            notes.append(Note(len(notes) + 1, bereich, text, hours))
    return notes


def check_notes(slots: DaySlots, notes: list[Note]) -> list[str]:
    """Reasons why a day cannot be drafted from these notes (empty = fine)."""
    problems: list[str] = []
    areas = {b.bereich for b in slots.blocks}
    for n in notes:
        if n.bereich not in areas:
            problems.append(f"note '{n.text}' is marked {n.bereich}, but the calendar says {slots.label}")
        if n.hours is not None and (n.hours <= 0 or n.hours * 2 % 1):
            problems.append(f"note '{n.text}': use 0.5h steps")
        if SUBMIT_RE.search(n.text):
            problems.append(f"note '{n.text}' contains a submission keyword the guard would block; rephrase it")
        if CLEANING_RE.search(n.text):
            if not slots.cleaning_allowed:
                problems.append(f"cleaning note '{n.text}' is only allowed on workshop Fridays (Ferien/Ufrei)")
            elif (n.hours or 0) > 4:
                problems.append("cleaning is limited to 4h on workshop Fridays")
    for b in slots.blocks:
        own = [n for n in notes if n.bereich == b.bereich]
        if not own:
            hint = " (prefix school lines with 'BS:')" if len(slots.blocks) > 1 and b.bereich == "Berufsschule" else ""
            problems.append(f"no notes for {b.bereich}{hint}")
            continue
        fixed = sum(n.hours or 0 for n in own)
        open_notes = sum(n.hours is None for n in own)
        if fixed + 0.5 * bool(open_notes) > b.hours or (not open_notes and fixed != b.hours):
            problems.append(f"hours in the {b.bereich} notes add up to {fixed:g}h, expected {b.hours:g}h")
    return problems


def notes_to_text(days: list[DaySlots], notes: dict[str, list[str]]) -> str:
    out = []
    for s in days:
        if not s.is_open:
            continue
        lines = notes.get(s.day.isoformat())
        if lines is None:
            lines = ["4h Werkstatt gründlich geputzt"] if s.cleaning_allowed else []
        hours = " + ".join(f"{b.bereich} {b.hours:g}h" for b in s.blocks)
        out.append(f"## {s.day.isoformat()} {WEEKDAYS[s.day.weekday()]} | {hours}\n" + "\n".join(lines))
    return "\n\n".join(out) + ("\n" if out else "")


def text_to_notes(text: str) -> dict[str, list[str]]:
    notes: dict[str, list[str]] = {}
    current: list[str] | None = None
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("##"):
            head = line.lstrip("# ").split()
            if not head:
                raise ValueError("Header line '##' without a date")
            current = notes.setdefault(parse_date(head[0]).isoformat(), [])
        elif line:
            if current is None:
                raise ValueError(f"Text before the first '## date' header: '{line}'")
            current.append(line)
    return notes


# ---------------------------------------------------------------------------
# Structured generation
# ---------------------------------------------------------------------------
class ActivityRow(BaseModel):
    bereich: Bereich
    taetigkeit: str = Field(min_length=3, max_length=MAX_ROW_CHARS,
                            description="Sachliche Formulierung ausschließlich der zitierten Notizen")
    dauer_stunden: float = Field(ge=0.5, description="Dauer in 0,5-Stunden-Schritten")
    notiz_nr: list[int] = Field(min_length=1, description="Nummern der Notizen, auf denen die Zeile beruht")


class DayReportPlan(BaseModel):
    rows: list[ActivityRow] = Field(min_length=1, max_length=MAX_ROWS)


class PlanRejected(Exception):
    """The model output is not usable; ask again."""


def distribute_hours(target: float, weights: list[float], fixed: list[float | None]) -> list[float]:
    """Splits target into 0.5h steps (min. 0.5 each). Fixed entries keep their value."""
    units = round(target * 2)
    result = [round(f * 2) if f is not None else 0 for f in fixed]
    free = [i for i, f in enumerate(fixed) if f is None]
    rest = units - sum(result)
    if rest < len(free) or (not free and rest):
        raise PlanRejected(f"hours do not fit into {target:g}h")
    if free:
        spare = rest - len(free)
        total = sum(max(weights[i], 0.01) for i in free)
        shares = {i: spare * max(weights[i], 0.01) / total for i in free}
        for i in free:
            result[i] = 1 + int(shares[i])
        left = units - sum(result)
        for i in sorted(free, key=lambda i: shares[i] - int(shares[i]), reverse=True)[:left]:
            result[i] += 1
    return [u / 2 for u in result]


def _row_caps(slots: DaySlots, rows: list[dict]) -> dict[str, int]:
    """Shares the five portal rows between the blocks of a day."""
    counts = {b.bereich: sum(r["bereich"] == b.bereich for r in rows) for b in slots.blocks}
    caps = {b.bereich: min(counts[b.bereich], int(b.hours * 2)) for b in slots.blocks}
    while sum(caps.values()) > MAX_ROWS:
        caps[max(caps, key=caps.get)] -= 1
    return caps


def finalize_rows(rows: list[dict], slots: DaySlots, notes: list[Note], blocked: list[str]) -> DayReportPlan:
    """Merges overflow rows, fits the hours per block and validates the result."""
    by_nr = {n.nr: n for n in notes}
    cites = Counter(nr for r in rows for nr in set(r["notiz_nr"]))
    caps = _row_caps(slots, rows)
    final: list[dict] = []
    for b in slots.blocks:
        own = [dict(r) for r in rows if r["bereich"] == b.bereich]
        if not own:
            raise PlanRejected(f"no rows for {b.bereich}")
        for r in own:
            cited = [by_nr[nr] for nr in dict.fromkeys(r["notiz_nr"])]
            exact = all(n.hours is not None and cites[n.nr] == 1 for n in cited)
            r["fixed"] = sum(n.hours for n in cited) if exact else None
        keep, overflow = own[:caps[b.bereich]], own[caps[b.bereich]:]
        for r in overflow:
            last = keep[-1]
            last["taetigkeit"] += "; " + r["taetigkeit"]
            last["dauer_stunden"] += r["dauer_stunden"]
            last["notiz_nr"] = last["notiz_nr"] + r["notiz_nr"]
            last["fixed"] = (last["fixed"] + r["fixed"]
                             if last["fixed"] is not None and r["fixed"] is not None else None)
        hours = distribute_hours(b.hours, [r["dauer_stunden"] for r in keep], [r["fixed"] for r in keep])
        for r, h in zip(keep, hours):
            text = clip(remove_blocked_terms(normalize_text(r["taetigkeit"]), blocked))
            final.append({"bereich": b.bereich, "taetigkeit": text, "dauer_stunden": h,
                          "notiz_nr": sorted(set(r["notiz_nr"]))})
    try:
        return DayReportPlan.model_validate({"rows": final})
    except ValidationError as exc:
        raise PlanRejected(str(exc)) from exc


def plan_from_notes(slots: DaySlots, notes: list[Note], blocked: list[str]) -> DayReportPlan:
    """Draft without AI: the notes themselves become the rows."""
    rows = [{"bereich": n.bereich, "taetigkeit": n.text[0].upper() + n.text[1:],
             "dauer_stunden": n.hours or 1.0, "notiz_nr": [n.nr]} for n in notes]
    return finalize_rows(rows, slots, notes, blocked)


def plan_from_model(raw: str, slots: DaySlots, notes: list[Note], blocked: list[str],
                    recent: list[str]) -> DayReportPlan:
    """Checks model output against the notes. Raises PlanRejected if it is not grounded."""
    try:
        data = json.loads(raw)
        rows = [{"bereich": r["bereich"], "taetigkeit": normalize_text(str(r["taetigkeit"])),
                 "dauer_stunden": float(r["dauer_stunden"]),
                 "notiz_nr": [int(x) for x in r["notiz_nr"]]} for r in data["rows"]]
    except (ValueError, KeyError, TypeError) as exc:
        raise PlanRejected(f"malformed JSON: {exc}") from exc

    by_nr = {n.nr: n for n in notes}
    for r in rows:
        cited = [by_nr.get(nr) for nr in r["notiz_nr"]]
        if not cited or None in cited or any(n.bereich != r["bereich"] for n in cited):
            raise PlanRejected(f"row without a valid note: '{r['taetigkeit']}'")
        source = " ".join(n.text for n in cited)
        invented = set(re.findall(r"\d+", r["taetigkeit"])) - set(re.findall(r"\d+", source))
        if invented:
            raise PlanRejected(f"figures not in the notes: {', '.join(sorted(invented))}")
        # A cleaning phrase the model added on its own is replaced by the note's wording.
        if CLEANING_RE.search(r["taetigkeit"]) and not CLEANING_RE.search(source):
            r["taetigkeit"] = "; ".join(n.text for n in cited)
        if SUBMIT_RE.search(r["taetigkeit"]):
            raise PlanRejected("submission keyword in the text")
    missing = set(by_nr) - {nr for r in rows for nr in r["notiz_nr"]}
    if missing:
        raise PlanRejected("notes not covered: " + ", ".join(by_nr[m].text for m in sorted(missing)))
    plan = finalize_rows(rows, slots, notes, blocked)
    seen = {t.casefold() for t in recent}
    repeated = [r.taetigkeit for r in plan.rows if r.taetigkeit.casefold() in seen]
    if repeated:
        raise PlanRejected(f"wording repeated from a recent day: '{repeated[0]}'")
    return plan


def build_prompt(slots: DaySlots, notes: list[Note], style: list[str], recent: list[str], cfg: dict,
                 complaint: str = "") -> str:
    blocks = "\n".join(f"- {b.bereich}: {b.hours:g} Stunden" for b in slots.blocks)
    listed = "\n".join(
        f"{n.nr}. [{n.bereich}] {n.text}" + (f" ({n.hours:g} h)" if n.hours else "") for n in notes)
    cleaning = (
        "Werkstattreinigung darf nur vorkommen, wenn sie in den Notizen steht (höchstens 4,0 Stunden)."
        if slots.cleaning_allowed else
        "Keine Putz-, Kehr- oder Aufräumarbeiten nennen.")
    banned = ", ".join(cfg["blocked_terms"]) or "keine"
    return f"""Du formulierst die Notizen eines Kfz-Mechatroniker-Auszubildenden ({cfg['lehrjahr']}. Lehrjahr) als Tageseintrag für den Ausbildungsnachweis.

Datum: {slots.day.isoformat()} ({WEEKDAYS[slots.day.weekday()]})
Blöcke:
{blocks}

NOTIZEN (einzige Faktenquelle):
{listed}

REGELN:
1. Formuliere nur, was in den Notizen steht. Erfinde keine Arbeiten, Bauteile, Fahrzeuge, Messwerte, Diagnosen oder Unterrichtsthemen. Bleibt eine Notiz knapp, bleibt die Zeile knapp.
2. Jede Zeile nennt in `notiz_nr` die Notizen, auf denen sie beruht. Jede Notiz muss vorkommen. Notizen verschiedener Blöcke nicht mischen.
3. Insgesamt höchstens {MAX_ROWS} Zeilen, je höchstens {MAX_ROW_CHARS} Zeichen.
4. `dauer_stunden` in 0,5er-Schritten; die Summe je Block entspricht exakt den Blockstunden. Stundenangaben in Notizen übernehmen.
5. {cleaning}
6. Nicht verwenden: {banned}.

STILBEISPIELE (nur Satzbau und Fachsprache übernehmen, niemals Inhalte):
{json.dumps(style, ensure_ascii=False)}

ZULETZT VERWENDETE FORMULIERUNGEN (nicht wortgleich wiederholen):
{json.dumps(recent[-30:], ensure_ascii=False)}
{f"{chr(10)}DER LETZTE VERSUCH WURDE ABGELEHNT: {complaint}" if complaint else ""}"""


RETRY_CODES = {429, 500, 503}


class Drafter:
    def __init__(self, cfg: dict, log: Callable[[str], None], check_stop: Callable[[], None] = lambda: None,
                 client=None, sleep: Callable[[float], None] | None = None):
        self.cfg, self.log, self.check_stop, self._client = cfg, log, check_stop, client
        self.sleep = sleep or self._sleep

    def _sleep(self, seconds: float):
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            self.check_stop()
            time.sleep(0.2)

    @property
    def api_key(self) -> str:
        return self.cfg["api_key"].strip() or os.environ.get("GEMINI_API_KEY", "")

    def _call(self, prompt: str) -> str:
        from google.genai import errors, types

        if self._client is None:
            from google import genai
            self._client = genai.Client(api_key=self.api_key)
        config = types.GenerateContentConfig(
            response_mime_type="application/json", response_schema=DayReportPlan, temperature=0.3)
        retries = int(self.cfg["api_retries"])
        for attempt in range(retries + 1):
            self.check_stop()
            try:
                resp = self._client.models.generate_content(
                    model=self.cfg["model_name"], contents=prompt, config=config)
                return resp.text or ""
            except errors.APIError as exc:
                if exc.code not in RETRY_CODES or attempt == retries:
                    raise
                wait = min(60, 2 ** (attempt + 1))
                self.log(f"  [API] HTTP {exc.code}, retry in {wait}s ({attempt + 1}/{retries})")
                self.sleep(wait)
        raise AssertionError("unreachable")

    def draft(self, slots: DaySlots, notes: list[Note], history: list[str], recent: list[str]) -> DayReportPlan:
        blocked = self.cfg["blocked_terms"]
        if not self.cfg["use_ai"] or not (self.api_key or self._client):
            return plan_from_notes(slots, notes, blocked)
        # Deterministic spread over the corpus instead of a random sample.
        step = max(1, len(history) // 20)
        style = history[::step][:20]
        complaint = ""
        for _ in range(3):
            raw = self._call(build_prompt(slots, notes, style, recent, self.cfg, complaint))
            try:
                return plan_from_model(raw, slots, notes, blocked, recent)
            except PlanRejected as exc:
                complaint = str(exc)
                self.log(f"  [QA] model output rejected: {complaint}")
        self.log("  [QA] using the notes verbatim instead")
        return plan_from_notes(slots, notes, blocked)


def format_duration(hours: float, style: str) -> str:
    if style == "hh:mm":
        minutes = round(hours * 60)
        return f"{minutes // 60:02d}:{minutes % 60:02d}"
    return f"{hours:.1f}".replace(".", ",")


# ---------------------------------------------------------------------------
# Submission guard
# ---------------------------------------------------------------------------
def _json_submits(value) -> bool:
    if isinstance(value, dict):
        for k, v in value.items():
            # {"released": false} is an ordinary draft; any truthy value is not.
            if SUBMIT_RE.search(str(k)) and v not in (None, False, 0, "", "0", "false", [], {}):
                return True
            if "approval" in str(k).lower() and (v is True or APPROVAL_VALUE_RE.search(str(v))):
                return True
            if _json_submits(v):
                return True
        return False
    if isinstance(value, list):
        return any(_json_submits(v) for v in value)
    if isinstance(value, str):
        if value[:1] in "{[" and len(value) > 1:  # JSON nested in a string
            try:
                return _json_submits(json.loads(value))
            except ValueError:
                pass
        return bool(SUBMIT_RE.search(value))
    return False


def _form_fields(text: str) -> dict[str, list[str]]:
    """Fields of a multipart or urlencoded body; empty if the body is neither."""
    pairs = re.findall(r'name="([^"]*)"[^\r\n]*\r?\n(?:[^\r\n]+\r?\n)*\r?\n(.*?)\r?\n--', text, re.DOTALL)
    if not pairs and re.match(r"[^\s=&]+=", text):
        pairs = parse_qsl(text, keep_blank_values=True)
    fields: dict[str, list[str]] = {}
    for k, v in pairs:
        fields.setdefault(k, []).append(v)
    return fields


def is_submission(method: str, url: str, body: bytes | None) -> bool:
    if method.upper() not in ("POST", "PUT", "PATCH", "DELETE"):
        # Links such as /tag/5/freigeben would submit through a plain GET.
        return bool(re.search(r"/(?:(?:freigeben|einreichen|submit[_-]for[_-]approval)(?:/|$)|release/?$)",
                              unquote_plus(urlsplit(url).path), re.IGNORECASE))
    if SUBMIT_RE.search(unquote_plus(url)):
        return True
    text = (body or b"").decode("utf-8", "replace")
    try:
        return _json_submits(json.loads(text))
    except ValueError:
        pass
    fields = _form_fields(text)
    if fields:
        return any(_json_submits({k: v}) for k, values in fields.items() for v in values)
    return bool(SUBMIT_RE.search(text) or SUBMIT_RE.search(unquote_plus(text)))


# Capture-phase listener: matching buttons and forms are dead for scripts and for the mouse.
DOM_GUARD_JS = """
(() => {
  const re = new RegExp(%s, 'i');
  const hit = el => el && re.test([el.innerText, el.value, el.id, el.name, el.title,
      el.getAttribute && el.getAttribute('aria-label'), el.getAttribute && el.getAttribute('href'),
      el.getAttribute && el.getAttribute('formaction'), el.getAttribute && el.getAttribute('data-infinity-id')].filter(x => typeof x === 'string').join(' '));
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); console.warn('[GUARD] blocked'); };
  for (const type of ['pointerdown', 'mousedown', 'click'])
    window.addEventListener(type, e => {
      const el = e.target.closest && e.target.closest('button, a, input[type=submit], input[type=button], [role=button]');
      if (hit(el)) stop(e);
    }, true);
  const requested = form => [...form.querySelectorAll('input[name*=approval], [data-infinity-id=approval]')]
      .some(i => new RegExp(%s, 'i').test(i.value || ''));
  window.addEventListener('submit', e => {
    if (hit(e.submitter) || re.test(e.target.getAttribute('action') || '') || requested(e.target)) stop(e);
  }, true);
})();
""" % (json.dumps(SUBMIT_RE.pattern), json.dumps(APPROVAL_VALUE_RE.pattern))

SAVE_LABEL_RE = re.compile(r"(als\s+)?entwurf(\s+speichern)?|speichern(\s+als\s+entwurf)?", re.IGNORECASE)

CLOSED_RE = re.compile(
    r"\b(Freigegeben|Eingereicht|Genehmigt|Bestätigt|Fertig zur Freigabe|In Überprüfung|Urlaub|Krank(?:heit)?|Feiertag)\b",
    re.IGNORECASE)
COUNTER_RE = re.compile(rf"(\d+)\s*/\s*{PORTAL_CHAR_LIMIT}\b")

# Visible text without option lists and buttons: a dropdown offering "Urlaub" is not a state.
STATE_TEXT_JS = """root => {
  const out = [];
  const walk = n => {
    if (n.nodeType === 3) { if (n.textContent.trim()) out.push(n.textContent.trim()); return; }
    if (n.nodeType !== 1) return;
    if (n.tagName === 'SELECT') { const o = n.options[n.selectedIndex]; if (o) out.push(o.text.trim()); return; }
    if (['BUTTON', 'SCRIPT', 'STYLE', 'TEXTAREA', 'TEMPLATE', 'NOSCRIPT', 'HEADER', 'FOOTER', 'NAV'].includes(n.tagName)) return;
    const radio = n.querySelector(':scope > input[type=radio]');  // unselected status options are not a state
    if (radio && !radio.checked) return;
    if (n.getClientRects().length === 0 && getComputedStyle(n).display !== 'contents') return;
    n.childNodes.forEach(walk);
  };
  walk(root);
  return out.join('\\n');
}"""

READ_VALUE_JS = "e => ('value' in e ? e.value : e.innerText) || ''"

STRUCTURE_JS = """root => [...root.querySelectorAll('input,select,textarea,button,a[role=button],[contenteditable=true],[id*=edit]')]
  .slice(0, 200).map(e => ({tag: e.tagName.toLowerCase(), id: e.id, name: e.getAttribute('name'), type: e.getAttribute('type'),
    class: e.getAttribute('class'), placeholder: e.getAttribute('placeholder'), visible: e.getClientRects().length > 0,
    label: e.tagName === 'BUTTON' ? e.innerText.trim().slice(0, 60) : undefined,
    options: e.tagName === 'SELECT' ? [...e.options].map(o => [o.value, o.text.trim()]) : undefined}))"""


class PortalError(Exception):
    """This day could not be handled; nothing was saved."""


class SubmissionDetected(Exception):
    """The portal shows a submitted state after a draft save: stop the whole run."""


@dataclass
class DayState:
    kind: str  # closed | filled | empty
    reason: str
    collapsed: bool = False


class Portal:
    """One persistent Chromium profile, always with the submission guard installed."""

    def __init__(self, cfg: dict, stores: Stores, log, stop_event: threading.Event, headless: bool = False):
        self.cfg, self.stores, self.log, self.stop_event = cfg, stores, log, stop_event
        self.headless = headless
        self.sel = cfg["selectors"]
        self.blocked: list[str] = []
        self.page = None
        self.logging_in = False

    def check_stop(self):
        if self.stop_event.is_set():
            raise asyncio.CancelledError

    async def sleep(self, seconds: float):
        end = time.monotonic() + seconds
        while (left := end - time.monotonic()) > 0:
            self.check_stop()
            await asyncio.sleep(min(0.2, left))

    async def step(self):
        await self.sleep(float(self.cfg["pause_between_steps_ms"]) / 1000)

    async def open(self):
        from playwright.async_api import async_playwright

        self._pw = await async_playwright().start()
        try:
            self.ctx = await self._pw.chromium.launch_persistent_context(
                user_data_dir=str(self.stores.path(PROFILE_NAME)),
                headless=self.headless,
                viewport={"width": 1440, "height": 900},
                locale="de-DE",
                timezone_id="Europe/Berlin",
                service_workers="block",  # service-worker requests would bypass route()
                executable_path=os.environ.get("AUTOFACHMANN_CHROMIUM") or None,
            )
        except BaseException:
            await self._pw.stop()
            raise
        self.ctx.set_default_timeout(float(self.cfg["page_timeout_s"]) * 1000)
        portal_host = urlsplit(self.cfg["calendar_url"]).hostname

        async def guard(route):
            req = route.request
            # During a manual login only the portal itself is filtered, so SSO keeps working.
            in_scope = not self.logging_in or urlsplit(req.url).hostname == portal_host
            if in_scope and is_submission(req.method, req.url, req.post_data_buffer):
                self.blocked.append(req.url)
                self.log(f"[GUARD] blocked {req.method} {req.url.split('?')[0]}")
                await route.abort()
            else:
                await route.continue_()

        await self.ctx.route("**/*", guard)
        await self.ctx.add_init_script(DOM_GUARD_JS)
        self.page = self.ctx.pages[0] if self.ctx.pages else await self.ctx.new_page()

    async def close(self):
        try:
            await self.ctx.close()
        except Exception:
            pass  # window already closed by the user
        await self._pw.stop()

    async def click(self, locator):
        """The only click helper. Refuses anything that looks like a submission."""
        self.check_stop()
        label = await locator.evaluate(
            "e => [e.innerText, e.value, e.id, e.name, e.title, e.getAttribute('aria-label'), "
            "e.getAttribute('data-infinity-id'), e.getAttribute('href')].filter(x => typeof x === 'string').join(' ')")
        if SUBMIT_RE.search(label):
            raise PortalError(f"guard refused to click '{label.strip()[:60]}'")
        await locator.click()
        await self.step()

    async def visible(self, selector: str) -> list:
        if not selector:
            return []
        return [x for x in await self.page.locator(selector).all() if await x.is_visible()]

    # -- navigation --------------------------------------------------------
    async def logged_in(self) -> bool:
        """#mainwrapper also exists on the public 404 page, so look for the login link instead."""
        if urlsplit(self.page.url).hostname != urlsplit(self.cfg["calendar_url"]).hostname:
            return False
        if not await self.page.locator(self.sel["main"]).count() or await self.visible("input[type=password]"):
            return False
        return not await self.page.locator("a[href='/login/'], a[href='/login']").count()

    async def goto_calendar(self):
        await self.page.goto(self.cfg["calendar_url"], wait_until="domcontentloaded")
        if await self.logged_in():
            return
        self.logging_in = True
        try:
            parts = urlsplit(self.cfg["calendar_url"])
            await self.page.goto(f"{parts.scheme}://{parts.netloc}/login/", wait_until="domcontentloaded")
            self.log("[!] Not logged in. Complete the login in the browser window; the run then continues.")
            deadline = time.monotonic() + float(self.cfg["login_wait_s"])
            while True:
                try:
                    if await self.logged_in():
                        break
                except PlaywrightError:
                    pass  # page is navigating
                if time.monotonic() > deadline:
                    raise PortalError("not logged in")
                await self.sleep(0.5)
        finally:
            self.logging_in = False
        await self.page.goto(self.cfg["calendar_url"], wait_until="domcontentloaded")

    async def _shown_month(self) -> tuple[int, int] | None:
        text = await self.page.locator(self.sel["main"]).first.inner_text()
        m = re.search(rf"\b({'|'.join(MONTHS)})\s+(\d{{4}})\b", text)
        return (int(m[2]), MONTHS.index(m[1]) + 1) if m else None

    async def open_day(self, d: date):
        self.check_stop()
        if self.cfg["day_url_template"]:
            await self.page.goto(self.cfg["day_url_template"].format(date=d.isoformat()),
                                 wait_until="domcontentloaded")
        else:
            await self.goto_calendar()
            for _ in range(24):
                iso, de = d.isoformat(), d.strftime("%d.%m.%Y")
                hits = await self.visible(f"[data-date='{iso}'], a[href*='{iso}'], [aria-label*='{de}']")
                if hits:
                    await self.click(hits[0])
                    break
                shown = await self._shown_month()
                if not shown or shown == (d.year, d.month):
                    raise PortalError("day not found in the calendar (set day_url_template or the selectors)")
                nav = await self.visible(self.sel["calendar_prev" if shown > (d.year, d.month) else "calendar_next"])
                if not nav:
                    raise PortalError("calendar month navigation not found (check the selectors)")
                await self.click(nav[0])
            else:
                raise PortalError("month not reached")
        await self._confirm_day(d)

    async def _confirm_day(self, d: date):
        """Never touch a day unless the portal itself shows its date."""
        rx = re.compile(
            rf"\b0?{d.day}\.\s?0?{d.month}\.\s?{d.year}\b|\b0?{d.day}\.\s*{MONTHS[d.month - 1]}\s+{d.year}\b|{d.isoformat()}")
        for _ in range(20):
            titles = [await x.inner_text() for x in await self.visible(self.sel["day_title"])]
            if any(rx.search(t) for t in titles) or d.isoformat() in self.page.url:
                return
            await self.sleep(0.25)
        raise PortalError(f"portal does not confirm that {d.isoformat()} is open")

    # -- inspection --------------------------------------------------------
    async def state_text(self) -> str:
        return await self.page.locator(self.sel["main"]).first.evaluate(STATE_TEXT_JS)

    async def approval_requested(self) -> bool:
        values = await self.page.locator("input[name*='approval'], [data-infinity-id='approval']").evaluate_all(
            "els => els.map(e => e.value || '')")
        return any(APPROVAL_VALUE_RE.search(v) for v in values)

    async def inspect(self, check_closed: bool = True) -> DayState:
        text = await self.state_text()
        if check_closed and await self.approval_requested():
            return DayState("closed", "submitted or approved")
        if check_closed and (m := CLOSED_RE.search(text)):
            return DayState("closed", m[1])
        m = COUNTER_RE.search(text)
        count = int(m[1]) if m else None
        editors = await self.visible(self.sel["activity"])
        for e in editors:
            value = (await e.evaluate(READ_VALUE_JS)).strip()
            if value:
                return DayState("filled", f"'{value[:40]}'")
        if count:
            return DayState("filled", f"{count}/{PORTAL_CHAR_LIMIT} characters")
        if not editors and count is None and not await self.visible(self.sel["edit_button"]):
            raise PortalError("neither editor, character counter nor edit button found (check the selectors)")
        return DayState("empty", "0 characters", collapsed=not editors)

    # -- input -------------------------------------------------------------
    async def _enter(self, loc, value: str):
        kind = await loc.evaluate("e => e.tagName === 'SELECT' ? 'select' : (e.type || '')")
        if kind == "select":
            await loc.select_option(label=value)
            return
        if kind == "time":  # segmented widget, ignores inserted text
            await loc.fill(value)
        else:
            await loc.click()
            await self.page.keyboard.press("ControlOrMeta+A")
            # insert_text sends no key codes, so Y/Z and umlauts do not depend on the layout.
            await self.page.keyboard.insert_text(value)
        await loc.dispatch_event("change")
        await loc.blur()  # closes the portal's time picker
        actual = normalize_text(await loc.evaluate(READ_VALUE_JS))
        if actual != value:
            raise PortalError(f"field shows '{actual[:40]}' instead of '{value[:40]}'")
        await self.step()

    async def _set_status(self, wanted: str):
        controls = await self.page.locator(self.sel["status"]).all()
        if not controls:
            raise PortalError("status field not found (check the selectors)")
        if await controls[0].evaluate("e => e.tagName") == "SELECT":
            options = await controls[0].evaluate("e => [...e.options].map(o => o.value)")
            if wanted in options:
                await controls[0].select_option(value=wanted)
        else:
            options = [await c.evaluate("e => e.value") for c in controls]
            if wanted in options:
                # The radios sit in a collapsed dropdown, so they are triggered directly.
                radio = controls[options.index(wanted)]
                await radio.evaluate("e => e.click()")
                if not await radio.is_checked():
                    raise PortalError(f"status '{wanted}' could not be selected")
        if wanted not in options:
            raise PortalError(f"status value '{wanted}' not offered; portal has {options}")
        await self.step()

    async def fill_day(self, slots: DaySlots, plan: DayReportPlan):
        """Fills an empty day and saves it as a draft. Raises before saving if anything is off."""
        if not await self.visible(self.sel["activity"]):
            edit = await self.visible(self.sel["edit_button"])
            if not edit:
                raise PortalError("edit button not found")
            await self.click(edit[0])
            await self.page.locator(self.sel["activity"]).first.wait_for(state="visible")

        state = await self.inspect(check_closed=False)
        if state.kind != "empty":
            raise PortalError(f"day already contains text ({state.reason}); not overwritten")

        if self.sel["status"]:
            await self._set_status(self.cfg["status_values"][slots.status_key])

        while len(fields := await self.visible(self.sel["activity"])) < len(plan.rows):
            add = await self.visible(self.sel["add_row"])
            if not add:
                raise PortalError(f"only {len(fields)} activity rows available, {len(plan.rows)} needed")
            await self.click(add[0])
            if len(await self.visible(self.sel["activity"])) <= len(fields):
                raise PortalError("'add row' had no effect")
        durations = await self.visible(self.sel["duration"])
        if len(durations) != len(fields):
            raise PortalError(f"{len(fields)} activity fields but {len(durations)} duration fields (check the selectors)")
        departments = await self.visible(self.sel["department"])

        for i, row in enumerate(plan.rows):
            if len(departments) == len(fields):
                key = "abteilung_schule" if row.bereich == "Berufsschule" else "abteilung_betrieb"
                await self._enter(departments[i], self.cfg[key])
            await self._enter(fields[i], row.taetigkeit)
            await self._enter(durations[i], format_duration(row.dauer_stunden, self.cfg["duration_format"]))
        await self._save_draft()

    async def _save_draft(self):
        if await self.approval_requested():
            raise PortalError("the form is set to request approval; not saved")
        # Allowlist, not blocklist: the known save button or a label that means exactly "save draft".
        buttons = [(-1, i, b) for i, b in enumerate(await self.visible(self.sel["save"]))]
        for b in await self.visible("button, input[type=submit], input[type=button], a[role=button]"):
            label = normalize_text(await b.evaluate("e => e.innerText || e.value || ''"))
            if SAVE_LABEL_RE.fullmatch(label):
                buttons.append((0 if "entwurf" in label.lower() else 1, len(buttons), b))
        if not buttons:
            raise PortalError("no 'Speichern'/'Entwurf' button found")
        blocked_before = len(self.blocked)
        failed: list[int] = []
        answered = asyncio.Event()

        def on_response(resp):
            if resp.request.method in ("POST", "PUT", "PATCH"):
                if resp.status >= 400:
                    failed.append(resp.status)
                answered.set()

        self.page.on("response", on_response)
        try:
            await self.click(min(buttons, key=lambda x: x[:2])[2])
            for _ in range(int(float(self.cfg["page_timeout_s"]) * 5)):
                if answered.is_set() or len(self.blocked) > blocked_before:
                    break
                await self.sleep(0.2)
        finally:
            self.page.remove_listener("response", on_response)
        if len(self.blocked) > blocked_before:
            raise PortalError("the guard blocked the save request because it contained a submission marker")
        if failed:
            raise PortalError(f"portal answered HTTP {failed[0]} to the save request")
        if not answered.is_set():
            raise PortalError("no save request observed; check this day by hand")
        await self.step()

    async def verify_saved(self, d: date):
        """Re-opens the day and reads the result back from the portal."""
        await self.open_day(d)
        if await self.approval_requested():
            raise SubmissionDetected(f"{d.isoformat()} is marked as submitted after saving")
        text = await self.state_text()
        m = re.search(r"\b(Freigegeben|Eingereicht|Fertig zur Freigabe|In Überprüfung)\b", text, re.IGNORECASE)
        if m:
            raise SubmissionDetected(f"{d.isoformat()} shows '{m[1]}' after saving")
        if (await self.inspect(check_closed=False)).kind != "filled":
            raise PortalError("day is still empty after saving")


# ---------------------------------------------------------------------------
# Tasks started from the UI
# ---------------------------------------------------------------------------
class Engine:
    def __init__(self, cfg: dict, stores: Stores, log, progress, stop_event: threading.Event,
                 headless: bool = False, client=None, today: date | None = None):
        self.cfg, self.stores, self.log, self.progress = cfg, stores, log, progress
        self.stop_event, self.headless, self.client = stop_event, headless, client
        self.today = today or date.today()
        self.schedule = Schedule(cfg, stores.read(FERIEN_NAME, DEFAULT_FERIEN), stores.read(PLAN_NAME, DEFAULT_PLAN))

    def _portal(self) -> Portal:
        return Portal(self.cfg, self.stores, self.log, self.stop_event, self.headless)

    def _check_stop(self):
        if self.stop_event.is_set():
            raise asyncio.CancelledError

    def range_days(self) -> list[DaySlots]:
        start, end = parse_date(self.cfg["start_date"]), parse_date(self.cfg["end_date"])
        if end < start:
            raise ValueError("end_date is before start_date")
        if end > self.today:
            self.log(f"[i] end_date limited to today ({self.today.isoformat()}): no entries for future days")
            end = self.today
        return self.schedule.days(start, end) if end >= start else []

    async def run_login(self):
        portal = self._portal()
        portal.logging_in = True
        await portal.open()
        try:
            await portal.page.goto(self.cfg["login_url"])
            self.log("[!] Log in (tick 'Angemeldet bleiben'), open the Berichtsheft once, then close the window.")
            while portal.ctx.pages:
                await portal.sleep(0.5)
        finally:
            await portal.close()
        self.log(f"[+] Session stored in {PROFILE_NAME}")

    async def run_inspect(self):
        """Exports element ids/names of the open day so that selectors can be adjusted."""
        portal = self._portal()
        await portal.open()
        report = None
        try:
            await portal.page.goto(self.cfg["calendar_url"], wait_until="domcontentloaded")
            self.log("[!] Open an empty day and click 'Bearbeiten', then close the window.")
            while portal.ctx.pages:
                try:
                    page = portal.ctx.pages[-1]
                    main = page.locator(self.cfg["selectors"]["main"])
                    if await main.count():
                        report = {
                            "path": urlsplit(page.url).path,
                            "matches": {k: await page.locator(s).count()
                                        for k, s in self.cfg["selectors"].items() if s},
                            "elements": await main.first.evaluate(STRUCTURE_JS),
                        }
                except Exception:
                    pass  # page navigated or closed between two calls
                await portal.sleep(1)
        finally:
            await portal.close()
            if report:
                self.stores.write("selector_report.json", report)
                self.log(f"[+] selector_report.json written; matches: {report['matches']}")
            else:
                self.log("[!] #mainwrapper was never visible; no report written")

    async def run_check(self):
        """Read-only QA: calendar expectation vs. portal state vs. notes."""
        days = [s for s in self.range_days() if s.is_open]
        notes = self.stores.read(NOTES_NAME, {})
        counts: Counter = Counter()
        portal = self._portal()
        await portal.open()
        try:
            for i, s in enumerate(days, 1):
                try:
                    await portal.open_day(s.day)
                    st = await portal.inspect()
                    line = f"{st.kind}: {st.reason}"
                    if st.kind == "empty":
                        problems = check_notes(s, parse_notes(notes.get(s.day.isoformat(), []), s))
                        line += " | " + ("ready to draft" if not problems else "; ".join(problems))
                    counts[st.kind] += 1
                except PortalError as exc:
                    counts["error"] += 1
                    line = f"error: {exc}"
                self.log(f"[QA] {s.describe()} -> {line}")
                self.progress(i / len(days))
        finally:
            await portal.close()
        self.log("[+] Check finished: " + (", ".join(f"{k} {v}" for k, v in counts.items()) or "no open days"))

    async def run_fill(self, preview: bool = False):
        notes_db = self.stores.read(NOTES_NAME, {})
        history = self.stores.read(HISTORY_NAME, [])
        state = self.stores.state()
        limit = max(1, int(self.cfg["max_days_per_run"]))

        ready: list[tuple[DaySlots, list[Note]]] = []
        waiting = 0
        for s in self.range_days():
            iso = s.day.isoformat()
            if not s.is_open:
                if s.day.weekday() < 5:
                    self.log(f"[-] {s.describe()}")
                continue
            if iso in state["filled"] and not preview:
                continue
            notes = parse_notes(notes_db.get(iso, []), s)
            problems = check_notes(s, notes)
            if problems:
                waiting += 1
                self.log(f"[HOLD] {s.describe()} -> {'; '.join(problems)}")
            else:
                ready.append((s, notes))
        self.log(f"[*] {len(ready)} day(s) ready, {waiting} on hold, limit {limit} per run")
        if not ready:
            self.progress(1.0)
            return

        drafter = Drafter(self.cfg, self.log, self._check_stop, self.client)
        if self.cfg["use_ai"] and not (drafter.api_key or self.client):
            self.log("[i] No Gemini key set: notes are used verbatim")

        portal = None if preview else self._portal()
        done = 0
        try:
            if portal:
                await portal.open()
                await portal.goto_calendar()
            for s, notes in ready:
                if done >= limit:
                    self.log("[i] Limit per run reached")
                    break
                self._check_stop()
                self.log(f"[*] {s.describe()}")
                try:
                    if portal:
                        await portal.open_day(s.day)
                        st = await portal.inspect(check_closed=self.cfg["verify_portal_before_fill"])
                        if st.kind != "empty":
                            self.log(f"  [SKIP] {st.kind}: {st.reason}")
                            continue
                    plan = await self._plan(drafter, s, notes, history, state)
                    if portal:
                        await portal.fill_day(s, plan)
                        await portal.verify_saved(s.day)
                        state["filled"][s.day.isoformat()] = {
                            "saved_at": datetime.now().isoformat(timespec="seconds"),
                            "rows": [r.model_dump() for r in plan.rows]}
                        state["previews"].pop(s.day.isoformat(), None)
                        state["recent_texts"] = (state["recent_texts"] + [r.taetigkeit for r in plan.rows])[-90:]
                        self.stores.write(STATE_NAME, state)
                        self.log("  [+] saved as draft, not submitted")
                except PortalError as exc:
                    self.log(f"  [ERROR] {exc}")
                    continue
                done += 1
                self.progress(done / min(limit, len(ready)))
                if portal:
                    await portal.sleep(float(self.cfg["pause_between_days_s"]))
        finally:
            if portal:
                await portal.close()
        self.progress(1.0)
        self.log(f"[+] Finished: {done} draft(s) {'previewed' if preview else 'saved. Review them in the portal'}")

    async def _plan(self, drafter: Drafter, s: DaySlots, notes: list[Note], history, state) -> DayReportPlan:
        """What was previewed is what gets written, as long as notes and schedule are unchanged."""
        iso = s.day.isoformat()
        key = hashlib.sha256(repr((s.status_key, s.blocks, notes, sorted(self.cfg["blocked_terms"]),
                                   self.cfg["use_ai"])).encode()).hexdigest()
        cached = state["previews"].get(iso)
        if cached and cached["key"] == key:
            plan = DayReportPlan.model_validate({"rows": cached["rows"]})
        else:
            plan = await asyncio.to_thread(drafter.draft, s, notes, history, state["recent_texts"])
            state["previews"][iso] = {"key": key, "rows": [r.model_dump() for r in plan.rows]}
            self.stores.write(STATE_NAME, state)
        for r in plan.rows:
            self.log(f"    [{r.bereich} {r.dauer_stunden:g}h] {r.taetigkeit}")
        return plan


# ---------------------------------------------------------------------------
# UI
# ---------------------------------------------------------------------------
PRESETS = ["Custom", "This week", "Last 14 days", "Last 30 days"]
PARITY = {"even": "Even KW", "odd": "Odd KW", "every": "Every week"}


def build_app(stores: Stores):
    import customtkinter as ctk
    from tkinter import filedialog, messagebox

    class App(ctk.CTk):
        def __init__(self):
            super().__init__()
            self.title("autoFACHMANN draft assistant")
            self.geometry("1100x780")
            self.minsize(960, 680)
            self.cfg = stores.config()
            if not self.cfg["start_date"]:
                self.cfg["start_date"] = (date.today() - timedelta(days=date.today().weekday())).isoformat()
                self.cfg["end_date"] = date.today().isoformat()
            self.events: queue.Queue = queue.Queue()
            self.stop_event = threading.Event()
            self.worker: threading.Thread | None = None
            self.entries: dict[str, tuple[ctk.CTkEntry, type]] = {}
            self.flags: dict[str, ctk.BooleanVar] = {}
            self.actions: list[ctk.CTkButton] = []

            self.grid_columnconfigure(0, weight=1)
            self.grid_rowconfigure(0, weight=1)
            self.tabs = ctk.CTkTabview(self)
            self.tabs.grid(row=0, column=0, padx=12, pady=(8, 4), sticky="nsew")
            self._tab_run(self.tabs.add("Run & Logs"))
            self._tab_notes(self.tabs.add("Daily notes"))
            self._tab_schedule(self.tabs.add("Schedule"))
            self._tab_timing(self.tabs.add("Timing"))
            self._tab_api(self.tabs.add("API & Formatting"))
            foot = ctk.CTkFrame(self, fg_color="transparent")
            foot.grid(row=1, column=0, padx=14, pady=(0, 8), sticky="ew")
            foot.grid_columnconfigure(0, weight=1)
            ctk.CTkLabel(foot, text="Drafts only. Submitting for approval is blocked.").grid(row=0, column=0, sticky="w")
            ctk.CTkButton(foot, text="Save settings", command=self.save).grid(row=0, column=1)

            week = date.today().isocalendar()
            self.log(f"[i] Today: KW {week.week} ({'even' if week.week % 2 == 0 else 'odd'})")
            if date(week.year, 12, 28).isocalendar().week == 53:
                self.log(f"[!] {week.year} has 53 weeks: KW 53 and KW 1 are both odd. "
                         "Check the Tuesday parity for the new year or enter the school plan dates.")
            self.protocol("WM_DELETE_WINDOW", self._quit)
            self.after(100, self._poll)

        # -- widget helpers
        def _entry(self, parent, row, label, key, kind=str, width=140, col=0, **kw):
            ctk.CTkLabel(parent, text=label).grid(row=row, column=col, padx=8, pady=5, sticky="w")
            e = ctk.CTkEntry(parent, width=width, **kw)
            e.insert(0, str(self.cfg[key]))
            e.grid(row=row, column=col + 1, padx=8, pady=5, sticky="ew" if width > 250 else "w")
            self.entries[key] = (e, kind)
            return e

        def _flag(self, parent, row, label, key, col=0, span=2):
            var = ctk.BooleanVar(value=bool(self.cfg[key]))
            ctk.CTkCheckBox(parent, text=label, variable=var).grid(
                row=row, column=col, columnspan=span, padx=8, pady=5, sticky="w")
            self.flags[key] = var

        def _action(self, parent, col, text, task):
            b = ctk.CTkButton(parent, text=text, command=lambda: self.start(task))
            b.grid(row=0, column=col, padx=5, pady=8, sticky="ew")
            parent.grid_columnconfigure(col, weight=1)
            self.actions.append(b)

        # -- tabs
        def _tab_run(self, t):
            t.grid_columnconfigure(0, weight=1)
            t.grid_rowconfigure(3, weight=1)
            top = ctk.CTkFrame(t)
            top.grid(row=0, column=0, padx=6, pady=6, sticky="ew")
            self._entry(top, 0, "Start date", "start_date", width=120)
            self._entry(top, 0, "End date", "end_date", width=120, col=2)
            ctk.CTkLabel(top, text="Preset").grid(row=0, column=4, padx=8)
            self.preset = ctk.CTkOptionMenu(top, values=PRESETS, command=self._preset)
            self.preset.grid(row=0, column=5, padx=8)
            self._flag(top, 1, "Verify portal before fill", "verify_portal_before_fill")
            self._flag(top, 1, "Skip Berufsschule days", "skip_berufsschule", col=2)
            self._flag(top, 2, "Use Hessen holidays", "use_hessen_holidays")
            self._flag(top, 2, "Work in Hessen Ferien", "work_in_hessen_ferien", col=2)

            bar = ctk.CTkFrame(t)
            bar.grid(row=1, column=0, padx=6, pady=4, sticky="ew")
            for i, (text, task) in enumerate([("Log in", "login"), ("Check portal", "check"),
                                              ("Preview drafts", "preview"), ("Start: save drafts", "fill")]):
                self._action(bar, i, text, task)
            self.btn_stop = ctk.CTkButton(bar, text="Stop", fg_color="#b91c1c", hover_color="#991b1b",
                                          state="disabled", command=self.stop)
            self.btn_stop.grid(row=0, column=4, padx=5, pady=8, sticky="ew")
            bar.grid_columnconfigure(4, weight=1)

            self.bar = ctk.CTkProgressBar(t)
            self.bar.set(0)
            self.bar.grid(row=2, column=0, padx=10, pady=4, sticky="ew")
            self.box = ctk.CTkTextbox(t, font=ctk.CTkFont(family="Consolas", size=13), wrap="word", state="disabled")
            self.box.grid(row=3, column=0, padx=6, pady=6, sticky="nsew")

        def _tab_notes(self, t):
            t.grid_columnconfigure(0, weight=1)
            t.grid_rowconfigure(1, weight=1)
            ctk.CTkLabel(t, justify="left", anchor="w", text=(
                "Write what was actually done, one item per line. Hours are optional: '2h Bremsbeläge vorne erneuert'.\n"
                "On days with school and workshop, prefix school lines with 'BS:'. Days without notes are not drafted."
            )).grid(row=0, column=0, padx=8, pady=6, sticky="ew")
            self.notes_box = ctk.CTkTextbox(t, font=ctk.CTkFont(family="Consolas", size=13), undo=True)
            self.notes_box.grid(row=1, column=0, padx=6, pady=4, sticky="nsew")
            bar = ctk.CTkFrame(t, fg_color="transparent")
            bar.grid(row=2, column=0, sticky="ew")
            ctk.CTkButton(bar, text="Load days of date range", command=self.load_notes).pack(side="left", padx=6, pady=6)
            ctk.CTkButton(bar, text="Save notes", command=self.save_notes).pack(side="left", padx=6)

        def _tab_schedule(self, t):
            t.grid_columnconfigure((0, 1), weight=1)
            t.grid_rowconfigure(0, weight=1)
            plan = {**_clone(DEFAULT_PLAN), **stores.read(PLAN_NAME, DEFAULT_PLAN)}
            left = ctk.CTkFrame(t)
            left.grid(row=0, column=0, padx=6, pady=6, sticky="nsew")
            ctk.CTkLabel(left, text=f"Class {plan['class']} - weekly pattern").grid(
                row=0, column=0, columnspan=2, padx=8, pady=6, sticky="w")
            ctk.CTkLabel(left, text="School Tuesdays (fallback)").grid(row=1, column=0, padx=8, sticky="w")
            self.parity = ctk.CTkOptionMenu(left, values=list(PARITY.values()))
            self.parity.set(PARITY[self.cfg["tuesday_school_kw_parity"]])
            self.parity.grid(row=1, column=1, padx=8, pady=5, sticky="w")
            for i, (label, key) in enumerate([
                ("School Tuesday: school hours", "tuesday_school_hours"),
                ("School Tuesday: workshop hours", "tuesday_workshop_hours"),
                ("School Friday: hours", "friday_school_hours"),
                ("Workshop day: hours", "betrieb_hours"),
            ], 2):
                self._entry(left, i, label, key, float, 80)
            ctk.CTkLabel(left, text="Excluded dates (one per line, e.g. vacation)").grid(
                row=6, column=0, columnspan=2, padx=8, pady=(8, 0), sticky="w")
            self.excluded = ctk.CTkTextbox(left, height=120)
            self.excluded.grid(row=7, column=0, columnspan=2, padx=8, pady=6, sticky="nsew")
            self.excluded.insert("1.0", "\n".join(self.cfg["excluded_dates"]))
            left.grid_rowconfigure(7, weight=1)
            ctk.CTkButton(left, text="Show calendar in log", command=self.show_calendar).grid(
                row=8, column=0, padx=8, pady=8, sticky="w")

            right = ctk.CTkFrame(t)
            right.grid(row=0, column=1, padx=6, pady=6, sticky="nsew")
            right.grid_columnconfigure((0, 1), weight=1)
            right.grid_rowconfigure(3, weight=1)
            ctk.CTkLabel(right, justify="left", text=(
                "School plan (takes priority inside the school year).\nEmpty lists: Ferien and KW parity apply.")).grid(
                row=0, column=0, columnspan=2, padx=8, pady=6, sticky="w")
            rng = plan["school_year_range"]
            self.plan_start = ctk.CTkEntry(right, placeholder_text="School year start")
            self.plan_end = ctk.CTkEntry(right, placeholder_text="School year end")
            for col, (e, key) in enumerate(((self.plan_start, "start"), (self.plan_end, "end"))):
                e.grid(row=1, column=col, padx=8, pady=5, sticky="ew")
                if rng.get(key):
                    e.insert(0, rng[key])
            self.plan_boxes = {}
            for col, (key, label) in enumerate((("school_tuesdays", "School Tuesdays"), ("school_fridays", "School Fridays"))):
                ctk.CTkLabel(right, text=label).grid(row=2, column=col, padx=8, sticky="w")
                box = ctk.CTkTextbox(right)
                box.grid(row=3, column=col, padx=8, pady=6, sticky="nsew")
                box.insert("1.0", "\n".join(plan[key]))
                self.plan_boxes[key] = box

        def _tab_timing(self, t):
            for i, (label, key, kind) in enumerate([
                ("Maximum drafts per run", "max_days_per_run", int),
                ("Pause between days (s)", "pause_between_days_s", float),
                ("Pause between form steps (ms)", "pause_between_steps_ms", int),
                ("Page timeout (s)", "page_timeout_s", float),
                ("Wait for manual login (s)", "login_wait_s", float),
                ("Gemini retries on 429/500/503", "api_retries", int),
            ]):
                self._entry(t, i, label, key, kind, 100)
            ctk.CTkLabel(t, text="Pauses give the portal time to process each step.").grid(
                row=9, column=0, columnspan=2, padx=8, pady=8, sticky="w")

        def _tab_api(self, t):
            t.grid_columnconfigure(1, weight=1)
            t.grid_rowconfigure(11, weight=1)
            self._flag(t, 0, "Phrase notes with Gemini (off: notes are used verbatim)", "use_ai")
            self._entry(t, 1, "Gemini API key (or GEMINI_API_KEY)", "api_key", width=400, show="*")
            self._entry(t, 2, "Model", "model_name", width=260)
            self._entry(t, 3, "Lehrjahr", "lehrjahr", int, 80)
            ctk.CTkLabel(t, text="Blocked terms / brands (comma-separated)").grid(row=4, column=0, padx=8, sticky="w")
            self.blocked = ctk.CTkEntry(t)
            self.blocked.insert(0, ", ".join(self.cfg["blocked_terms"]))
            self.blocked.grid(row=4, column=1, padx=8, pady=5, sticky="ew")
            ctk.CTkLabel(t, text="Duration format").grid(row=5, column=0, padx=8, sticky="w")
            self.duration = ctk.CTkOptionMenu(t, values=["hh:mm", "decimal"])
            self.duration.set(self.cfg["duration_format"])
            self.duration.grid(row=5, column=1, padx=8, pady=5, sticky="w")
            self._entry(t, 6, "Calendar URL", "calendar_url", width=400)
            self._entry(t, 7, "Day URL template (optional, {date})", "day_url_template", width=400)
            tools = ctk.CTkFrame(t, fg_color="transparent")
            tools.grid(row=8, column=0, columnspan=2, sticky="ew")
            self._action(tools, 0, "Export selector report", "inspect")
            ctk.CTkButton(tools, text="Import old reports (PDF)", command=self.import_pdf).grid(
                row=0, column=1, padx=5, sticky="ew")
            ctk.CTkButton(tools, text="Clear draft log", command=self.clear_log).grid(row=0, column=2, padx=5, sticky="ew")
            tools.grid_columnconfigure((1, 2), weight=1)
            frame = ctk.CTkScrollableFrame(t, label_text="Portal selectors and status values")
            frame.grid(row=11, column=0, columnspan=2, padx=8, pady=6, sticky="nsew")
            frame.grid_columnconfigure(1, weight=1)
            self.map_entries = []
            items = [(g, k) for g in ("selectors", "status_values") for k in self.cfg[g]]
            for i, (group, key) in enumerate(items):
                ctk.CTkLabel(frame, text=key).grid(row=i, column=0, padx=6, pady=3, sticky="w")
                e = ctk.CTkEntry(frame)
                e.insert(0, self.cfg[group][key])
                e.grid(row=i, column=1, padx=6, pady=3, sticky="ew")
                self.map_entries.append((group, key, e))

        # -- data
        def collect(self) -> dict:
            cfg = _clone(self.cfg)
            for key, (entry, kind) in self.entries.items():
                raw = entry.get().strip()
                try:
                    cfg[key] = kind(raw.replace(",", ".")) if kind is not str else raw
                except ValueError:
                    raise ValueError(f"{key}: '{raw}' is not a number") from None
            for key in ("tuesday_school_hours", "tuesday_workshop_hours", "friday_school_hours", "betrieb_hours"):
                if cfg[key] < 0 or cfg[key] * 2 % 1 or (cfg[key] == 0 and key != "tuesday_workshop_hours"):
                    raise ValueError(f"{key}: use positive 0.5h steps")
            for key, var in self.flags.items():
                cfg[key] = bool(var.get())
            for group, key, entry in self.map_entries:
                cfg[group][key] = entry.get().strip()
            for key in ("start_date", "end_date"):
                cfg[key] = parse_date(cfg[key]).isoformat()
            lines = self.excluded.get("1.0", "end").split()
            cfg["excluded_dates"] = sorted({parse_date(x).isoformat() for x in lines})
            cfg["tuesday_school_kw_parity"] = next(k for k, v in PARITY.items() if v == self.parity.get())
            cfg["blocked_terms"] = [x.strip() for x in self.blocked.get().split(",") if x.strip()]
            cfg["duration_format"] = self.duration.get()
            return cfg

        def collect_plan(self) -> dict:
            plan = {**_clone(DEFAULT_PLAN), **stores.read(PLAN_NAME, DEFAULT_PLAN)}
            for key, box in self.plan_boxes.items():
                plan[key] = sorted({parse_date(x).isoformat() for x in box.get("1.0", "end").split()})
            rng = {k: e.get().strip() for k, e in (("start", self.plan_start), ("end", self.plan_end))}
            plan["school_year_range"] = {k: parse_date(v).isoformat() if v else "" for k, v in rng.items()}
            if (plan["school_tuesdays"] or plan["school_fridays"]) and not all(rng.values()):
                raise ValueError("School plan dates need a school year start and end")
            return plan

        def save(self, quiet: bool = False) -> bool:
            try:
                cfg, plan = self.collect(), self.collect_plan()
                Schedule(cfg, stores.read(FERIEN_NAME, DEFAULT_FERIEN), plan)
                stores.write(CONFIG_NAME, cfg)
                stores.write(PLAN_NAME, plan)
            except (ValueError, OSError) as exc:
                messagebox.showerror("Settings", str(exc))
                return False
            self.cfg = cfg
            if not quiet:
                self.log("[+] Settings saved")
            return True

        def schedule(self) -> Schedule:
            return Schedule(self.cfg, stores.read(FERIEN_NAME, DEFAULT_FERIEN), stores.read(PLAN_NAME, DEFAULT_PLAN))

        def _days(self) -> list[DaySlots]:
            return self.schedule().days(parse_date(self.cfg["start_date"]), parse_date(self.cfg["end_date"]))

        def show_calendar(self):
            if self.save(quiet=True):
                for s in self._days():
                    if s.day.weekday() < 5:
                        self.log(s.describe())
                self.tabs.set("Run & Logs")

        def load_notes(self):
            # Saving first keeps edits that are still only in the text box.
            if self.save(quiet=True) and self.save_notes(quiet=True):
                self.notes_box.delete("1.0", "end")
                self.notes_box.insert("1.0", notes_to_text(self._days(), stores.read(NOTES_NAME, {})))

        def save_notes(self, quiet: bool = False) -> bool:
            try:
                new = text_to_notes(self.notes_box.get("1.0", "end"))
                db = stores.read(NOTES_NAME, {})
                db.update(new)
                stores.write(NOTES_NAME, {k: v for k, v in sorted(db.items()) if v})
            except (ValueError, OSError) as exc:
                messagebox.showerror("Notes", str(exc))
                return False
            if not quiet:
                self.log("[+] Notes saved")
            return True

        def import_pdf(self):
            paths = filedialog.askopenfilenames(filetypes=[("PDF", "*.pdf")])
            if paths:
                try:
                    added, total = import_pdf_history(list(paths), stores)
                    self.log(f"[+] Style corpus: {added} new, {total} total")
                except Exception as exc:
                    messagebox.showerror("PDF import", str(exc))

        def clear_log(self):
            if messagebox.askyesno("Draft log", "Forget which days were already saved? The portal is not changed."):
                stores.write(STATE_NAME, DEFAULT_STATE)
                self.log("[+] Draft log cleared")

        def _preset(self, choice: str):
            today = date.today()
            start = {"This week": today - timedelta(days=today.weekday()),
                     "Last 14 days": today - timedelta(days=13),
                     "Last 30 days": today - timedelta(days=29)}.get(choice)
            if start:
                for key, d in (("start_date", start), ("end_date", today)):
                    self.entries[key][0].delete(0, "end")
                    self.entries[key][0].insert(0, d.isoformat())

        # -- worker
        def log(self, msg: str):
            self.events.put(("log", f"[{datetime.now():%H:%M:%S}] {msg}"))

        def start(self, task: str):
            if (self.worker and self.worker.is_alive()) or not self.save(quiet=True) or not self.save_notes(quiet=True):
                return
            self.stop_event.clear()
            self._running(True)
            self.tabs.set("Run & Logs")
            cfg = _clone(self.cfg)

            def run():
                try:
                    engine = Engine(cfg, stores, self.log, lambda v: self.events.put(("progress", v)), self.stop_event)
                    asyncio.run({"login": engine.run_login, "inspect": engine.run_inspect, "check": engine.run_check,
                                 "fill": engine.run_fill, "preview": lambda: engine.run_fill(preview=True)}[task]())
                except asyncio.CancelledError:
                    self.log("[!] Stopped")
                except Exception as exc:
                    self.log(f"[ERROR] {type(exc).__name__}: {exc}")
                finally:
                    self.events.put(("done", None))

            self.worker = threading.Thread(target=run, daemon=True)
            self.worker.start()

        def stop(self):
            self.stop_event.set()
            self.log("[*] Stopping after the current step")

        def _running(self, on: bool):
            for b in self.actions:
                b.configure(state="disabled" if on else "normal")
            self.btn_stop.configure(state="normal" if on else "disabled")
            if on:
                self.bar.set(0)

        def _poll(self):
            # Tk is only touched here, on the main thread.
            while True:
                try:
                    kind, value = self.events.get_nowait()
                except queue.Empty:
                    break
                if kind == "log":
                    self.box.configure(state="normal")
                    self.box.insert("end", value + "\n")
                    self.box.configure(state="disabled")
                    self.box.see("end")
                elif kind == "progress":
                    self.bar.set(max(0.0, min(1.0, value)))
                else:
                    self._running(False)
            self.after(100, self._poll)

        def _quit(self):
            self.stop_event.set()
            if self.worker and self.worker.is_alive():
                self.worker.join(timeout=5)
            self.destroy()

    return App()


def selftest(stores: Stores):
    """Checks a packaged build: window, Chromium, guard. Result goes to selftest.json."""
    result = {"ok": False}
    try:
        app = build_app(stores)
        app.update()
        app.destroy()

        async def browser():
            portal = Portal(stores.config(), stores, lambda m: None, threading.Event(), headless=True)
            await portal.open()
            try:
                await portal.page.goto("data:text/html,<p>ok</p>")
                await portal.page.evaluate(
                    "fetch('http://127.0.0.1:9/x/freigabe', {method: 'POST', mode: 'no-cors'}).catch(() => 0)")
                return portal.blocked
            finally:
                await portal.close()

        result = {"ok": len(asyncio.run(browser())) == 1}
    except Exception as exc:
        result["error"] = f"{type(exc).__name__}: {exc}"
    stores.write("selftest.json", result)
    sys.exit(0 if result["ok"] else 1)


def main():
    stores = Stores()
    for name, default in ((FERIEN_NAME, DEFAULT_FERIEN), (PLAN_NAME, DEFAULT_PLAN)):
        if not stores.path(name).exists():
            stores.write(name, default)
    if "--selftest" in sys.argv:
        selftest(stores)
    build_app(stores).mainloop()


if __name__ == "__main__":
    main()
