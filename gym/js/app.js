import { openStore } from './store.js';
import { h, notice, toast } from './ui/dom.js';
import { homeView } from './ui/home.js';
import { gymView } from './ui/gym.js';
import { foodView } from './ui/food.js';
import { planView } from './ui/plan.js';
import { moreView } from './ui/more.js';

const ROUTES = {
  home: ['Обзор', homeView, 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  gym: ['Зал', gymView, 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12'],
  food: ['Питание', foodView, 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 2-2 7 0 9v9'],
  plan: ['Программа', planView, 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1'],
  more: ['Данные', moreView, 'M12 3v12M7 10l5 5 5-5M4 20h16'],
};

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let shown = '';

const route = () => (location.hash.slice(1) in ROUTES ? location.hash.slice(1) : 'home');

function render() {
  const name = route();
  const y = window.scrollY;
  // Запись могла завершиться после перехода: другой экран тоже обновляется, если пользователь в нём не печатает.
  const refresh = () => { if (route() === name || !main.contains(document.activeElement)) render(); };
  let view;
  try {
    view = ROUTES[name][1](refresh);
  } catch (e) {
    console.error(e);
    view = notice('error', `Экран не открылся: ${e.message}. Сохраните резервную копию в разделе «Данные».`);
  }
  main.replaceChildren(view);
  nav.replaceChildren(...Object.entries(ROUTES).map(([k, [label, , icon]]) => h('a', { href: `#${k}`, 'aria-current': k === name && 'page' },
    h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: icon })), label)));
  document.title = `${ROUTES[name][0]} · Зал`;
  window.scrollTo(0, shown === name ? y : 0);
  shown = name;
}

window.addEventListener('hashchange', render);
window.addEventListener('unhandledrejection', (e) => toast(`Ошибка: ${e.reason?.message ?? e.reason}`));

try {
  await openStore();
  render();
  navigator.storage?.persist?.();
} catch (e) {
  console.error(e);
  main.replaceChildren(notice('error', 'Хранилище браузера недоступно. Откройте приложение вне приватного режима и закройте другие его вкладки.'));
}
navigator.serviceWorker?.register('sw.js').catch((e) => console.warn('Service worker', e));
