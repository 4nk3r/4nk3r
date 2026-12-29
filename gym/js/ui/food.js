import { ask, fullProfile, remove, save, state, today } from '../store.js';
import { button, dialog, field, h, notice, numberInput, readImage, section, toast } from './dom.js';
import { meter } from './charts.js';
import { addDays, formatDate, formatNumber, pad, parseNumber, uid } from '../core/util.js';
import { cleanItem, dayTotals, isInconsistent, nutritionTargets, rescale, sumItems } from '../core/nutrition.js';
import { mealRequest, readMeal } from '../ai/tasks.js';

const ui = { date: '', openedOn: '', text: '', files: [], busy: false, error: '' };
const macros = (t) => `${formatNumber(t.kcal)} ккал, Б ${formatNumber(t.protein)}, Ж ${formatNumber(t.fat)}, У ${formatNumber(t.carbs)}`;

export function foodView(refresh) {
  const now = today();
  if (ui.openedOn !== now) { ui.openedOn = now; ui.date = now; } // приложение осталось открытым после полуночи
  const totals = dayTotals(state.meals, ui.date);
  const target = nutritionTargets(fullProfile());
  const go = (n) => { ui.date = addDays(ui.date, n); refresh(); };
  const meals = state.meals.filter((m) => m.date === ui.date).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  return h('div', {}, h('h1', {}, 'Питание'),
    h('div', { class: 'day-nav' }, button('Назад', () => go(-1), '', { 'aria-label': 'Предыдущий день' }),
      h('strong', {}, ui.date === now ? 'Сегодня' : formatDate(ui.date, true)), button('Вперёд', () => go(1), '', { disabled: ui.date >= now, 'aria-label': 'Следующий день' })),
    h('div', { class: 'meters' },
      meter('Калории', totals.kcal, target?.kcal, 'ккал'), meter('Белок', totals.protein, target?.protein, 'г'),
      meter('Жиры', totals.fat, target?.fat, 'г'), meter('Углеводы', totals.carbs, target?.carbs, 'г')),
    target?.notes.map((n) => notice('info', n)),
    !target && notice('info', h('p', {}, 'Цель не рассчитана: нужны пол, возраст, рост и вес.'), h('a', { class: 'btn', href: '#more' }, 'Заполнить профиль')),
    addSection(refresh),
    section('Записи',
      meals.length ? h('ul', { class: 'list' }, meals.map((m) => h('li', { class: 'meal' },
        h('div', {}, h('strong', {}, m.title), h('span', { class: 'hint' }, `${m.time ? `${m.time}, ` : ''}${macros(sumItems(m.items))}`)),
        h('div', { class: 'actions' }, button('Изменить', () => mealDialog(refresh, m)),
          button('Удалить', async () => { if (confirm(`Удалить «${m.title}»?`)) { await remove('meals', m.id); refresh(); } }, 'quiet')))))
        : h('p', { class: 'hint' }, 'Записей за этот день нет.')),
    recentSection(refresh));
}

function newMeal(data) {
  const d = new Date();
  return { id: uid(), date: ui.date, time: ui.date === today() ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '', title: '', items: [], ...data };
}

function addSection(refresh) {
  const estimate = async () => {
    if (!ui.text.trim() && !ui.files.length) { toast('Опишите еду или добавьте фото.'); return; }
    ui.busy = true; ui.error = ''; refresh();
    let meal;
    try {
      const images = await Promise.all(ui.files.map((f) => readImage(f, 1280)));
      const { data } = await ask(mealRequest({ description: ui.text, images }));
      meal = readMeal(data);
      if (!meal.items.length) throw new Error('Еда не распознана. Уточните описание.');
    } catch (e) {
      ui.error = e.message;
    }
    ui.busy = false;
    if (!ui.error) { ui.text = ''; ui.files = []; }
    refresh();
    if (!ui.error) mealDialog(refresh, newMeal(meal), true);
  };
  return section('Добавить',
    field('Что съедено', h('textarea', { rows: 3, value: ui.text, placeholder: '200 г скира, банан, 40 г овсянки', oninput: (e) => { ui.text = e.target.value; } })),
    h('div', { class: 'actions' },
      h('label', { class: 'btn' }, ui.files.length ? `Фото: ${ui.files.length}` : 'Добавить фото',
        h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'visually-hidden', onchange: (e) => { ui.files = [...e.target.files].slice(0, 3); refresh(); } })),
      ui.files.length > 0 && button('Убрать фото', () => { ui.files = []; refresh(); }, 'quiet'),
      button(ui.busy ? 'Оценка выполняется' : 'Оценить', estimate, 'primary', { disabled: ui.busy }),
      button('Внести вручную', () => mealDialog(refresh, newMeal({ items: [cleanItem({ name: 'Продукт', grams: 100 })] }), true))),
    ui.error && notice('error', ui.error),
    h('p', { class: 'hint' }, 'Описание и фото отправляются в Gemini. Оценка по фото приблизительна, проверьте массу порций.'));
}

function mealDialog(refresh, original, isNew = false) {
  const meal = structuredClone(original);
  dialog(isNew ? 'Новая запись' : 'Правка записи', (close) => {
    const body = h('div', {});
    const total = h('p', { class: 'total' });
    const updateTotal = () => { total.textContent = `Итого: ${macros(sumItems(meal.items))}`; };
    const draw = () => {
      updateTotal();
      body.replaceChildren(...meal.items.map((item, i) => {
        const inputs = {};
        const warn = h('p', { class: 'hint warn', hidden: !isInconsistent(item) }, 'Калории не соответствуют БЖУ. Проверьте значения.');
        const cell = (key, label) => field(label, inputs[key] = numberInput(item[key], (v) => {
          const n = Math.max(0, parseNumber(v) ?? 0);
          if (key === 'grams' && n > 0 && item.grams > 0) {
            Object.assign(meal.items[i], rescale(item, n));
            for (const k of ['kcal', 'protein', 'fat', 'carbs']) inputs[k].value = String(item[k]).replace('.', ',');
          } else if (key !== 'grams' || n > 0) item[key] = n;
          warn.hidden = !isInconsistent(item);
          updateTotal();
        }));
        return h('div', { class: 'card' },
          h('div', { class: 'name-row' }, field('Продукт', h('input', { type: 'text', value: item.name, oninput: (e) => { item.name = e.target.value; } })),
            button('Убрать', () => { meal.items.splice(i, 1); draw(); }, 'quiet')),
          h('div', { class: 'grid5' }, cell('grams', 'Масса, г'), cell('kcal', 'ккал'), cell('protein', 'Белок'), cell('fat', 'Жиры'), cell('carbs', 'Углев.')), warn);
      }));
    };
    draw();
    const store = async () => {
      if (!meal.items.length) { toast('Добавьте хотя бы один продукт.'); return; }
      const { assumptions, ...rec } = meal;
      await save('meals', { ...rec, title: meal.title.trim() || meal.items.map((i) => i.name).join(', ').slice(0, 80), items: meal.items.map(cleanItem) });
      close();
      refresh();
    };
    return h('div', {},
      field('Название', h('input', { type: 'text', value: meal.title, maxlength: 120, oninput: (e) => { meal.title = e.target.value; } })),
      meal.assumptions && notice('info', `Допущения ИИ: ${meal.assumptions}`),
      body, button('Добавить продукт', () => { meal.items.push(cleanItem({ name: 'Продукт', grams: 100 })); draw(); }),
      total, h('div', { class: 'actions' }, button('Сохранить', store, 'primary')));
  });
}

function recentSection(refresh) {
  const seen = new Map();
  for (const m of [...state.meals].sort((a, b) => b.date.localeCompare(a.date))) if (!seen.has(m.title)) seen.set(m.title, m);
  const recent = [...seen.values()].slice(0, 8);
  if (!recent.length) return null;
  return section('Повторить недавнее', h('div', { class: 'stack' }, recent.map((m) => button(`${m.title} (${formatNumber(sumItems(m.items).kcal)} ккал)`, async () => {
    await save('meals', newMeal({ title: m.title, items: structuredClone(m.items) }));
    toast('Запись добавлена.');
    refresh();
  }))));
}
