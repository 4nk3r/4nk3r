"""End-to-end runs in real Chromium against the mock portal."""
import asyncio
import threading
from datetime import date

import pytest

import autofachmann_gui as af
from mock_portal import MockPortal

TUE, WED, THU = "2026-11-10", "2026-11-11", "2026-11-12"


@pytest.fixture
def env(tmp_path):
    portal, stores = MockPortal(), af.Stores(tmp_path)
    cfg = af._clone(af.DEFAULT_CONFIG)
    cfg.update(calendar_url=portal.url, start_date=TUE, end_date=THU, use_ai=False, pause_between_days_s=0,
               pause_between_steps_ms=0, page_timeout_s=4, login_wait_s=3)
    stores.write(af.NOTES_NAME, {
        TUE: ["BS: LF 6 Zündanlage", "2h Bremsbeläge vorne erneuert", "Ölwechsel, zyklische Prüfung übernommen"],
        WED: ["Räder gewechselt"], THU: ["Batterie geprüft"]})
    logs = []

    def run(task="run_fill", **kw):
        engine = af.Engine(cfg, stores, logs.append, lambda v: None, threading.Event(), headless=True, today=date(2026, 12, 22))
        asyncio.run(getattr(engine, task)(**kw))
        return "\n".join(logs)

    yield portal, stores, cfg, run
    portal.server.shutdown()


def test_fill_saves_drafts(env):
    portal, stores, cfg, run = env
    log = run()
    assert "3 draft(s) saved" in log, log
    day = portal.days[TUE]
    assert day["state"] == "Entwurf" and day["status"] == "half-school"
    assert day["rows"] == [{"text": "LF 6 Zündanlage", "dur": "04:00"},
                           {"text": "Bremsbeläge vorne erneuert", "dur": "02:00"},
                           {"text": "Ölwechsel, zyklische Prüfung übernommen", "dur": "02:00"}]
    assert portal.days[WED]["status"] == "full-present"
    assert set(stores.state()["filled"]) == {TUE, WED, THU}
    n = len(portal.writes())
    run()
    assert len(portal.writes()) == n == 3


def test_closed_and_filled_days_are_untouched(env):
    portal, _, _, run = env
    portal.days = {TUE: {"rows": [], "status": "", "state": "Freigegeben"},
                   WED: {"rows": [], "status": "", "state": "Urlaub"},
                   THU: {"rows": [{"text": "alt", "dur": "08:00"}], "status": "full-present", "state": "Entwurf"}}
    log = run()
    assert "closed: Freigegeben" in log and "closed: Urlaub" in log and "filled: 3/1275" in log
    assert not portal.writes()


def test_days_without_notes_are_held(env):
    portal, stores, _, run = env
    stores.write(af.NOTES_NAME, {WED: ["Räder gewechselt"]})
    log = run()
    assert log.count("[HOLD]") == 2 and set(portal.days) == {WED}


def test_preview_does_not_touch_portal_and_is_reused(env):
    portal, stores, _, run = env
    run(preview=True)
    assert not portal.requests and not stores.state()["filled"]
    state = stores.state()
    state["previews"][WED]["rows"][0]["taetigkeit"] = "Räder gewechselt (Vorschau)"
    stores.write(af.STATE_NAME, state)
    run()
    assert portal.days[WED]["rows"][0]["text"] == "Räder gewechselt (Vorschau)"


def test_failures_are_not_logged_as_filled(env):
    portal, stores, _, run = env
    portal.save_status = 500
    assert "HTTP 500" in run()
    assert not stores.state()["filled"]


def test_unconfirmed_day_is_refused(env):
    portal, _, _, run = env
    portal.wrong_title = True
    assert "does not confirm" in run()
    assert not portal.writes()


def test_inactive_release_flag_is_a_draft(env):
    portal, _, _, run = env
    portal.release_flag = True
    assert "3 draft(s) saved" in run()


def test_run_stops_if_portal_submits_on_save(env):
    portal, _, _, run = env
    portal.submit_on_save = True
    with pytest.raises(af.SubmissionDetected):
        run()
    assert len(portal.writes()) == 1


def test_selector_mismatch_fails_before_saving(env):
    portal, _, cfg, run = env
    cfg["selectors"]["duration"] = "#nope"
    assert "0 duration fields" in run()
    assert not portal.writes()


def test_check_is_read_only(env):
    portal, _, _, run = env
    assert run("run_check").count("ready to draft") == 3
    assert not portal.writes()


def test_submission_is_blocked_everywhere(env):
    portal, stores, cfg, _ = env

    async def attack():
        p = af.Portal(cfg, stores, print, threading.Event(), headless=True)
        await p.open()
        try:
            await p.open_day(date(2026, 11, 11))
            await p.click(p.page.locator("#edit_button"))
            with pytest.raises(af.PortalError):
                await p.click(p.page.locator("#submit_btn"))
            await p.page.locator("#submit_btn").click()                       # DOM guard, real mouse
            await p.page.evaluate("document.getElementById('submit_btn').click()")  # DOM guard, script
            assert not p.blocked
            await p.page.evaluate("send('/api/day', {action: 'submit_for_approval'})")  # network guard
            for m in ("POST", "PUT", "PATCH"):
                await p.page.evaluate("m => fetch('/api/tag/freigabe', {method: m, body: '{}'}).catch(() => 0)", m)
            assert len(p.blocked) == 4
        finally:
            await p.close()

    asyncio.run(attack())
    assert not portal.writes()


def test_classic_form(env):
    portal, _, cfg, run = env
    portal.classic = True
    log = run()
    assert "3 draft(s) saved" in log, log
    assert portal.days[TUE] == {"status": "half-school", "state": "Entwurf", "rows": [
        {"text": "LF 6 Zündanlage", "dur": "04:00", "dep": "Berufsschule"},
        {"text": "Bremsbeläge vorne erneuert", "dur": "02:00", "dep": "Werkstatt"},
        {"text": "Ölwechsel, zyklische Prüfung übernommen", "dur": "02:00", "dep": "Werkstatt"}]}


def test_classic_requested_day_is_closed(env):
    portal, _, _, run = env
    portal.classic = True
    portal.days = {d: {"rows": [], "status": "full-present", "state": "requested"} for d in (TUE, WED, THU)}
    assert run().count("closed: submitted or approved") == 3
    assert not portal.writes()


def test_classic_submission_is_blocked(env):
    portal, stores, cfg, _ = env
    portal.classic = True

    async def attack():
        p = af.Portal(cfg, stores, print, threading.Event(), headless=True)
        await p.open()
        try:
            await p.open_day(date(2026, 11, 11))
            button = p.page.locator("[data-infinity-id='btn-save__request']")  # label "Fertig" is harmless
            with pytest.raises(af.PortalError):
                await p.click(button)
            await button.click()
            await p.page.evaluate("request()")  # skips the button: submit listener
            assert not p.blocked
            await p.page.evaluate("document.querySelector('form').submit()")  # no submit event: network guard
            await asyncio.sleep(0.5)
            assert len(p.blocked) == 1
        finally:
            await p.close()

    asyncio.run(attack())
    assert not portal.writes()


def test_logged_out_portal_is_detected(env):
    portal, _, cfg, run = env
    portal.logged_in, cfg["login_wait_s"] = False, 1
    with pytest.raises(af.PortalError, match="not logged in"):
        run()
    assert portal.login_visits == 1 and not portal.writes()


def test_run_continues_after_manual_login(env):
    portal, _, cfg, run = env
    portal.logged_in, cfg["login_wait_s"] = False, 15

    threading.Timer(3, lambda: setattr(portal, "logged_in", True)).start()
    # The user finishes the login in the window and lands on the portal again.
    original = af.Portal.logged_in

    async def returned(self):
        if portal.logged_in and self.page.url.endswith("/login/"):
            await self.page.goto(portal.url)
        return await original(self)
    af.Portal.logged_in = returned
    try:
        assert "3 draft(s) saved" in run()
    finally:
        af.Portal.logged_in = original


@pytest.mark.parametrize("task", ["run_login", "run_inspect"])
def test_manual_window_tasks_end_when_closed(env, monkeypatch, task):
    portal, stores, cfg, run = env
    portal.classic = True
    cfg["login_url"] = cfg["calendar_url"] = f"{portal.url}/tag/{WED}"
    original = af.Portal.open

    async def open_then_close(self):
        await original(self)

        async def close():
            await asyncio.sleep(3)
            for p in list(self.ctx.pages):
                await p.close()
        self.closer = asyncio.create_task(close())
    monkeypatch.setattr(af.Portal, "open", open_then_close)
    run(task)
    if task == "run_inspect":
        report = stores.read("selector_report.json", {})
        assert report["matches"]["activity"] == 1 and report["matches"]["status"] == 5
        assert "Bremsen" not in str(report)
    assert not portal.writes()
