import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('Service Worker кэширует все модули, и все файлы существуют', () => {
  const files = [...read('sw.js').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const f of files) assert.ok(existsSync(new URL(f, root)), f);
  const modules = readdirSync(new URL('js/', root), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);
  assert.deepEqual(modules.filter((m) => !files.includes(m)), []);
});

test('HTML из данных нигде не разбирается, ключей в коде нет', () => {
  for (const f of readdirSync(new URL('js/', root), { recursive: true }).filter((x) => x.endsWith('.js'))) {
    const src = read(`js/${f}`);
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\beval\(|document\.write/.test(src), f);
    assert.ok(!/AIza[\w-]{20,}|AQ\.[\w-]{20,}/.test(src), f);
  }
});
