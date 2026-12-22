# Структура проекта autoFACHMANN draft assistant

Документ для разработчика или ИИ-ассистента (Gemini и др.), который будет вносить небольшие изменения.
Вместе с ним нужно передать сам `autofachmann_gui.py`: здесь описано устройство, а не весь код.

## 1. Назначение

Windows-приложение на Python 3.11+. Берёт заметки ученика о реально выполненной работе, формулирует из них строки
для Berichtsheft, проверяет их по календарю и сохраняет **черновики** на `berichtsheft.autofachmann.de/kalender/v2`.
Отправку на проверку пользователь делает сам в портале.

Технологии: `customtkinter` (окно), `playwright` async (Chromium), `google-genai` + `pydantic` (структурированный JSON),
`pypdf` (импорт старых отчётов), `PyInstaller` (сборка).

## 2. Правила, которые нельзя ломать

1. **Ничего не отправляется на Freigabe.** Все клики в портале идут через `Portal.click()`. Сохранение идёт только через
   `Portal._save_draft()`. Портал отправляет день полем формы `approval=requested`, а не словом «Freigabe».
2. **Факты берутся только из заметок.** Каждая строка ссылается на заметки через `notiz_nr`. День без заметок не заполняется.
   Стилевые примеры из PDF дают только манеру письма, не содержание.
3. **Существующий текст не перезаписывается**, даже если `verify_portal_before_fill` выключен.
4. **Перед записью проверяется дата открытого дня** (`Portal._confirm_day`). Если портал её не показывает, день пропускается.
5. **При сомнении: ошибка до сохранения.** Неизвестная ситуация вызывает `PortalError`, день не записывается.
6. **Tk трогает только главный поток.** Рабочий поток пишет в `App.events` (очередь), читает её `App._poll()`.
7. **Личные данные не попадают в git.** Репозиторий публичный, список файлов задан в `.gitignore`.

## 3. Файлы

```
.github/workflows/build_windows_exe.yml   сборка .exe, тесты и самопроверка на Windows
autofachmann/
  autofachmann_gui.py       весь код приложения
  requirements.txt          зависимости приложения
  requirements-dev.txt      + PyInstaller, pytest, reportlab
  BUILD_WINDOWS_EXE.bat     локальная сборка, копирует JSON и browser_profile в dist
  RUN_WITHOUT_BUILD.bat     запуск без сборки
  README.md                 инструкция пользователя
  ARCHITECTURE.md           этот файл
  tests/test_core.py        даты, календарь, заметки, строки, Gemini, правила защиты, PDF
  tests/test_portal.py      прогоны в настоящем Chromium против макета портала
  tests/mock_portal.py      макет портала (два варианта формы: v2 и classic)
```

### Данные рядом со скриптом или .exe (`BASE_DIR`)

| Файл | Содержимое |
|---|---|
| `app_config.json` | настройки, селекторы, ключ Gemini открытым текстом |
| `tagesnotizen.json` | `{"2026-11-10": ["BS: LF 6 Zündanlage", "2h Bremsbeläge vorne"]}` |
| `history_berichte.json` | список фраз для стиля |
| `filled_drafts_log.json` | `{"filled": {дата: {saved_at, rows}}, "recent_texts": [], "previews": {дата: {key, rows}}}` |
| `hessen_ferien.json` | `{"ferien": [{"name", "start", "end"}]}` |
| `fes_11bm09_plan.json` | `{"class", "school_year_range": {"start", "end"}, "school_tuesdays": [], "school_fridays": []}` |
| `selector_report.json` | отчёт об элементах страницы портала, без содержимого полей |
| `browser_profile/` | сессия входа в Chromium |

## 4. Поток данных

```
Вкладка Daily notes -> text_to_notes() -> tagesnotizen.json
                                              |
Schedule.resolve_day_slots(date) -> DaySlots  |
                 |                            |
                 +--> parse_notes() -> [Note] -> check_notes() -- есть проблемы --> [HOLD], день пропущен
                                                      | проблем нет
             Drafter.draft(): build_prompt() -> Gemini -> plan_from_model()
                 нет ключа / use_ai выключен / 3 отказа -> plan_from_notes() (заметки дословно)
                                                      |
                                        DayReportPlan (не более 5 строк)
                                                      |
   Portal: open_day -> inspect -> fill_day -> _save_draft -> verify_saved -> filled_drafts_log.json
```

В режиме **Preview drafts** портал не открывается. Результат кешируется в `previews`, и потом записывается именно он.

## 5. `autofachmann_gui.py` по разделам (в порядке следования)

### 5.1 Пути и хранилище
- `BASE_DIR`, имена файлов (`CONFIG_NAME`, `NOTES_NAME`, ...), лимиты `MAX_ROWS = 5`, `MAX_ROW_CHARS = 235`, `PORTAL_CHAR_LIMIT = 1275`.
- `DEFAULT_CONFIG`, `DEFAULT_FERIEN`, `DEFAULT_PLAN`, `DEFAULT_STATE`: значения по умолчанию.
- `Stores`: чтение и атомарная запись JSON. `config()` накладывает сохранённый файл на `DEFAULT_CONFIG` и отбрасывает неизвестные ключи.

### 5.2 Календарь
- `parse_date()`: `YYYY-M-D`, `D.M.YYYY`, `D.M.YY`.
- `easter_sunday()`, `hessen_holidays()`: праздники Hessen плюс 24.12. и 31.12. как нерабочие дни.
- `Block(bereich, hours)`: часть дня. `DaySlots`: день целиком (`status_key`, `blocks`, `reason`, `cleaning_allowed`).
- `Schedule.resolve_day_slots()` проверяет по порядку: выходной, исключённая дата, праздник, школьный день, Ferien, рабочий день.
- `Schedule._is_school_day()`: внутри `school_year_range` решает план школы, если список для этого дня недели не пуст; иначе Ferien, затем пятница или чётность KW.

| `status_key` | День | Блоки |
|---|---|---|
| `half-school` | школьный вторник | Berufsschule 4 ч + Betrieb 4 ч |
| `full-school` | школьная пятница | Berufsschule 8 ч |
| `full-present` | цех | Betrieb 8 ч |
| `closed` | выходной, праздник, исключение | нет |

### 5.3 Тексты
- `SUBMIT_RE`, `APPROVAL_VALUE_RE`: признаки отправки. `CLEANING_RE`: уборка цеха; технические фразы вроде «Bremssattel gereinigt» не должны совпадать.
- `normalize_text()`, `remove_blocked_terms()`, `clip()`.
- `clean_history_pages()`, `import_pdf_history()`: очистка PDF от колонтитулов, часов, школьных строк и обрывков.

### 5.4 Заметки
- `Note(nr, bereich, text, hours)`.
- `parse_notes()`: префикс `BS:` означает школу, `2h ...` или `... (1,5h)` задаёт часы.
- `check_notes()`: список причин, по которым день нельзя заполнить. Пустой список = всё в порядке.
- `notes_to_text()` / `text_to_notes()`: формат вкладки Daily notes (`## 2026-11-10 Di | ...`).

### 5.5 Генерация
- `ActivityRow(bereich, taetigkeit, dauer_stunden, notiz_nr)`, `DayReportPlan(rows)`: схема ответа Gemini.
- `build_prompt()`: весь промпт (на немецком).
- `plan_from_model()`: проверяет ответ. Отклоняет строки без заметки, числа не из заметок, пропущенные заметки и повторы. Причина отказа уходит в следующий запрос.
- `finalize_rows()`: объединяет лишние строки, подгоняет часы (`distribute_hours()`), валидирует.
- `Drafter`: вызов API. Повторы при 429/500/503 с паузой, не более 3 попыток получить пригодный ответ.
- `format_duration()`: `hh:mm` или `1,5`.

### 5.6 Защита от отправки (три уровня)
1. `Portal.click()` отказывается нажимать подозрительные элементы; `_save_draft()` нажимает только известную кнопку сохранения или кнопку с точной подписью из `SAVE_LABEL_RE`.
2. `DOM_GUARD_JS` гасит клики и `submit` внутри страницы.
3. `is_submission()` проверяет сетевые запросы, маршрут в `Portal.open()` обрывает совпавшие. Поля `released: false` и пустой `approval` считаются черновиком.

### 5.7 `Portal` (Playwright)
- `open()` / `close()`: постоянный профиль, service workers отключены, чтобы не обходить перехват.
- `logged_in()`: ищет ссылку `/login/`. Проверять только `#mainwrapper` нельзя: он есть и на публичной странице 404.
- `goto_calendar()`: при отсутствии входа ждёт ручной логин до `login_wait_s`.
- `open_day()`: по `day_url_template` или кликом в календаре с переключением месяца, затем `_confirm_day()`.
- `inspect()` возвращает `DayState` с `kind` = `closed`, `filled` или `empty`; `collapsed` означает, что редактор свёрнут.
- `fill_day()`: при необходимости `#edit_button`, статус (`_set_status()`), строки, поля (`_enter()` через `insert_text`, с проверкой результата), сохранение.
- `verify_saved()`: открывает день снова. Если он отмечен как отправленный, `SubmissionDetected` останавливает весь прогон.

### 5.8 `Engine`: задачи кнопок

| Кнопка | Метод | Меняет портал |
|---|---|---|
| Log in | `run_login()` | нет |
| Check portal | `run_check()` | нет |
| Preview drafts | `run_fill(preview=True)` | нет |
| Start: save drafts | `run_fill()` | да, черновики |
| Export selector report | `run_inspect()` | нет |

Даты после сегодняшней отсекает `range_days()`.

### 5.9 Окно: `build_app()` -> `App`
- Вкладки: `_tab_run`, `_tab_notes`, `_tab_schedule`, `_tab_timing`, `_tab_api`.
- `_entry()` и `_flag()` создают поле и привязывают его к ключу настроек; `collect()` собирает их автоматически.
- `start(task)` сохраняет настройки и заметки и запускает поток; `stop()` ставит `stop_event`.
- `selftest()` (ключ `--selftest`): проверка собранного .exe.

## 6. Портал: что подтверждено

| Источник | Элементы |
|---|---|
| ТЗ пользователя | `#mainwrapper`, `#edit_button`, `activity_edit*`, счётчик `X/1275` |
| публичный скрипт портала `activity.min.js` | `description_N`, `duration_N`, `department_N`, `presence`, `btn-add-activity`, `btn-save__close`, `btn-save__request`, скрытое поле `approval` |
| **предположения** | заголовок дня, ссылки в календаре, переключение месяцев, `duration_edit*`, `department_edit*` |

Страница `kalender/v2` после входа и реальные запросы к Gemini ещё не проверялись. Ошибки там вероятнее всего в селекторах.
Для исправления нужен `selector_report.json`.

## 7. Где что менять

| Задача | Место |
|---|---|
| Тон и правила формулировок | `build_prompt()` |
| Модель, ключ, запрещённые слова, формат часов | вкладка API & Formatting, код не нужен |
| Селекторы и значения статуса | та же вкладка, раздел Portal selectors |
| Часы, чётность KW, даты школы, отпуск | вкладка Schedule |
| Праздники | `hessen_holidays()` |
| Ferien | `hessen_ferien.json` |
| Логика школьных дней | `Schedule._is_school_day()` |
| Слова, относящиеся к уборке | `_PLACE`, `_CLEAN`, `CLEANING_RE` + тесты `test_cleaning_matches`, `test_technical_cleaning_is_kept` |
| Мусорные строки из PDF | `_HEADER`, `_NOISE` |
| Новая настройка | ключ в `DEFAULT_CONFIG` + `_entry()` или `_flag()` в нужной вкладке |
| Новая кнопка-задача | метод в `Engine` + словарь в `App.start()` + `_action()` |
| Подписи и вид окна | методы `_tab_*` |

## 8. Подводные камни

- `app_config.json` важнее `DEFAULT_CONFIG`. После первого сохранения изменение умолчания в коде не подействует, пока ключ есть в файле. Это касается и селекторов.
- Готовые предпросмотры не сбрасываются при изменении промпта или модели. Чтобы получить новый текст, измените заметку дня или удалите его запись из `previews` в `filled_drafts_log.json`. Кнопка Clear draft log очищает и список уже сохранённых дней.
- `google-genai` не принимает в схеме `gt=`; используйте `ge=`. Это проверяет `test_schema_is_accepted_by_sdk`.
- 2026 год содержит 53 недели: KW 53 и KW 1 обе нечётные, чередование вторников может сдвинуться.
- В собранном .exe Chromium ищется в папке `browsers` рядом с ним, затем в `%LOCALAPPDATA%\ms-playwright`.

## 9. Проверка после изменений

```
pip install -r requirements-dev.txt
playwright install chromium
pytest tests
```

Затем `Preview drafts`, затем один день при `Maximum drafts per run = 1` и сверка в портале.

## 10. Готовый запрос для Gemini

> Прикладываю ARCHITECTURE.md и autofachmann_gui.py. Прочитай оба файла. Внеси только это изменение: [описание].
> Соблюдай раздел 2. Не переписывай незатронутый код. Покажи изменённые функции целиком и назови тесты, которые нужно
> добавить или поправить. Если нужных сведений о портале нет, не угадывай селекторы, а запроси selector_report.json.
