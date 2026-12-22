# autoFACHMANN draft assistant

Turns your own daily notes into Berichtsheft drafts, checks them against the Hessen/school calendar and saves
them as **drafts** on `berichtsheft.autofachmann.de/kalender/v2`. It never submits anything for approval.

## Start (Windows, Python 3.11+)

- `RUN_WITHOUT_BUILD.bat` starts the app directly.
- `BUILD_WINDOWS_EXE.bat` builds `dist\AutoFACHMANN_Agent\AutoFACHMANN_Agent.exe`.

The build command inside the batch file:

```
pyinstaller --noconfirm --onedir --windowed --name AutoFACHMANN_Agent --collect-all customtkinter --collect-all playwright --collect-all google.genai autofachmann_gui.py
```

The app reads its data from the folder of the `.exe`. The JSON files and `browser_profile` must therefore be in
`dist\AutoFACHMANN_Agent\`. The batch file copies them there and keeps the data of an earlier build; after a manual
PyInstaller run, copy them yourself. Chromium is taken from a `browsers` folder next to the `.exe`, otherwise from
`%LOCALAPPDATA%\ms-playwright`.

## First run against the real portal

1. **Log in**: complete the Vogel Lernwelt login in the browser window, open the Berichtsheft, close the window.
2. **Export selector report** (API & Formatting): open an empty day, click `Bearbeiten`, close the window.
   `selector_report.json` lists element ids, names, button labels and status options, but no field contents.
   `activity`, `duration` and `status` need at least one match; correct the selectors in the same tab if not.
   What the defaults are based on:
   - project specification: `#mainwrapper`, `#edit_button`, `activity_edit*`, the `X/1275` counter
   - the portal's public `activity.min.js`: `description_N`, `duration_N`, `department_N`, `presence`,
     `btn-add-activity`, `btn-save__close`, `btn-save__request`
   - assumptions: day titles, calendar links, month navigation, `duration_edit*`, `department_edit*`

   A selector that does not match stops the day with an error before anything is saved.
3. Set "Maximum drafts per run" to 1, run **Start**, and compare that day in the portal.

## Daily use

1. **Daily notes** > *Load days of date range*, then write what was done, one item per line:

   ```
   ## 2026-11-10 Di | Berufsschule 4h + Betrieb 4h
   BS: LF 6 Zündanlage, Übungsaufgaben
   2h Bremsbeläge vorne erneuert
   Ölwechsel mit Filter
   ```

   Hours are optional. Missing hours are estimated so that the day adds up, so state them where you know them.
2. **Preview drafts** shows the rows without opening the portal. The same rows are written later.
3. **Start: save drafts**, then review the drafts in the portal and submit them there yourself.

**Check portal** compares calendar, notes and portal state without changing anything.

## Rules

| Topic | Behaviour |
|---|---|
| Submission | The portal submits a day by posting `approval=requested`. This and the keywords Freigabe, Einreichen, Überprüfung, release and submit_for_approval are blocked by a button allowlist, a DOM listener and network interception of POST/PUT/PATCH/DELETE. An inactive flag such as `"released": false` is still a draft. If a day shows a submitted state after saving, the run stops. |
| Facts | Each generated row must cite a note. Rows without a valid note and figures that are not in the notes are rejected. After three rejections the notes are used verbatim. This check does not judge meaning, so read each draft. |
| Existing entries | Never overwritten, also with "Verify portal before fill" off. |
| School days | `fes_11bm09_plan.json` (Schedule tab) wins inside its school year. Otherwise: Ferien, then Tuesday KW parity and school Fridays. |
| Bewegliche Ferientage | Set by each school and not included. Add them as excluded dates or through the school plan. |
| Holidays | Public holidays in Hessen. 24.12. and 31.12. are not public holidays, but are treated as company-closed. |
| "Work in Hessen Ferien" off | All weekdays in the Ferien are skipped. |
| "Skip Berufsschule days" | Skips full school days. Half school days stay, because they contain workshop hours. |
| Cleaning | Accepted only in notes for workshop Fridays (Ferien/Ufrei), max. 4h. On other days the day is held until the note is changed. |

## Files next to the app

`app_config.json` (contains the Gemini key in plain text), `tagesnotizen.json`, `history_berichte.json`,
`filled_drafts_log.json`, `hessen_ferien.json`, `fes_11bm09_plan.json`, `browser_profile/` (login session).
All are excluded from git. When Gemini is on, notes, style examples and recent row texts are sent to Google; keep
customer names, license plates and VINs out of the notes.

## Tests

```
pip install -r requirements-dev.txt
playwright install chromium
pytest tests
```

The portal tests run in real Chromium against `tests/mock_portal.py`, not against the live site.
