const SVG = new Set(['svg', 'path', 'line', 'rect', 'circle', 'text', 'g']);

/** Создаёт элемент. Строки всегда вставляются как текст, HTML не разбирается. */
export function h(tag, props = {}, ...children) {
  const el = SVG.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected') el[k] = v;
    else if (k === 'style') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false).map((c) => (c instanceof Node ? c : String(c))));
  if (tag === 'select' && props?.value !== undefined) el.value = props.value;
  return el;
}

export const button = (label, onclick, cls = '', props = {}) => h('button', { type: 'button', class: `btn ${cls}`.trim(), onclick, ...props }, label);

export const field = (label, control, hint) => h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), control, hint && h('span', { class: 'hint' }, hint));

export const numberInput = (value, onvalue, props = {}) => h('input', {
  type: 'text', inputmode: 'decimal', autocomplete: 'off', value: value === null || value === undefined ? '' : String(value).replace('.', ','),
  oninput: (e) => onvalue(e.target.value), onfocus: (e) => e.target.select(), ...props,
});

export const select = (options, value, onvalue, props = {}) => h('select', { value: value ?? '', onchange: (e) => onvalue(e.target.value), ...props },
  Object.entries(options).map(([v, label]) => h('option', { value: v }, label)));

export const section = (title, ...children) => h('section', { class: 'section' }, title && h('h2', {}, title), ...children);

export const notice = (kind, ...children) => h('div', { class: `notice ${kind}`, role: kind === 'error' ? 'alert' : 'status' }, ...children);

export function dialog(title, build) {
  const el = h('dialog', { class: 'dialog', 'aria-label': title });
  const close = () => { el.close(); el.remove(); };
  el.addEventListener('cancel', () => el.remove());
  el.append(h('div', { class: 'dialog-head' }, h('h2', {}, title), button('Закрыть', close, 'quiet')), build(close));
  document.body.append(el);
  el.showModal();
  return close;
}

let toastTimer;
export function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast', role: 'status' }, message);
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 4000);
}

/** Уменьшает фото на устройстве. Перерисовка на холсте удаляет EXIF, включая координаты съёмки. */
export async function readImage(file, maxSide) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`Не удалось открыть изображение ${file.name}. Используйте JPEG или PNG.`);
  }
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = h('canvas', { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { mimeType: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.85).split(',')[1] };
}

export async function shareFile(name, text) {
  const file = new File([text], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}
