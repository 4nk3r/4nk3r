/** Минимальное потоковое чтение ZIP: выгрузка Apple Health может занимать сотни мегабайт. */
export async function listZip(blob) {
  const tailSize = Math.min(blob.size, 65557);
  const tail = new DataView(await blob.slice(blob.size - tailSize).arrayBuffer());
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Файл не является архивом ZIP или повреждён.');
  const count = tail.getUint16(eocd + 10, true);
  const size = tail.getUint32(eocd + 12, true);
  const offset = tail.getUint32(eocd + 16, true);
  if (offset === 0xffffffff || count === 0xffff) throw new Error('Архив слишком большой. Распакуйте его и выберите файл XML.');
  const dir = new DataView(await blob.slice(offset, offset + size).arrayBuffer());
  const entries = [];
  for (let p = 0, i = 0; i < count; i++) {
    if (p + 46 > dir.byteLength || dir.getUint32(p, true) !== 0x02014b50) throw new Error('Оглавление архива повреждено.');
    const nameLen = dir.getUint16(p + 28, true);
    entries.push({
      method: dir.getUint16(p + 10, true),
      compressed: dir.getUint32(p + 20, true),
      size: dir.getUint32(p + 24, true),
      offset: dir.getUint32(p + 42, true),
      name: new TextDecoder().decode(new Uint8Array(dir.buffer, dir.byteOffset + p + 46, nameLen)),
    });
    p += 46 + nameLen + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
  }
  return entries;
}

export async function openZipEntry(blob, entry) {
  if ([entry.compressed, entry.size, entry.offset].includes(0xffffffff)) {
    throw new Error('Файл в архиве слишком большой. Распакуйте архив и выберите файл XML.');
  }
  const head = new DataView(await blob.slice(entry.offset, entry.offset + 30).arrayBuffer());
  const start = entry.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  const raw = blob.slice(start, start + entry.compressed).stream();
  if (entry.method === 0) return raw;
  if (entry.method !== 8) throw new Error('Неподдерживаемый способ сжатия архива.');
  return raw.pipeThrough(new DecompressionStream('deflate-raw'));
}
