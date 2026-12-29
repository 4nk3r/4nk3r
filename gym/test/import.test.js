import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { dedupe, importCsv, importJson, parseCsv, parseDate } from '../js/core/importers.js';
import { HealthScanner, importHealthZip } from '../js/core/health.js';

const none = { workouts: [], weights: [] };

test('даты', () => {
  const d = (s) => parseDate(s)?.date;
  assert.equal(d('29.12.2026'), '2026-12-29');
  assert.equal(d('1.2.26 18:05'), '2026-02-01');
  assert.equal(d('2026-12-29 18:05:00'), '2026-12-29');
  assert.equal(d('03/04/2026'), '2026-04-03');
  assert.equal(d('12/29/2026'), '2026-12-29');
  assert.equal(d('22 Dec 2026, 18:03'), '2026-12-22');
  assert.equal(d('5. März 2026'), '2026-03-05');
  assert.equal(d('Dec 22, 2026'), '2026-12-22');
  assert.equal(d('31.02.2026'), undefined);
  assert.equal(d('abc'), undefined);
  assert.equal(parseDate('22 Dec 2026, 6:03 pm').time, '18:03');
});

test('CSV: кавычки, переводы строк и разделители', () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, ""y""","1\n2"\r\n'), [['a', 'b'], ['x, "y"', '1\n2']]);
  assert.deepEqual(parseCsv('\uFEFFDatum;Gewicht\n1.1.2026;82,5'), [['Datum', 'Gewicht'], ['1.1.2026', '82,5']]);
});

test('немецкий CSV с тренажёрами', () => {
  const r = importCsv('Datum;Gerät;Sätze;Wiederholungen;Gewicht (kg)\n28.12.2026;Beinpresse;3;12;102,5\n28.12.2026;Latzug;1;10;55\n');
  assert.equal(r.workouts.length, 1);
  assert.deepEqual(r.workouts[0].entries.map((e) => [e.exerciseId, e.sets.length, e.sets[0].weight]), [['leg-press', 3, 102.5], ['lat-pulldown', 1, 55]]);
});

test('CSV в формате Hevy и вес в фунтах', () => {
  const r = importCsv('"title","start_time","end_time","exercise_title","set_index","weight_kg","reps"\n"Push","22 Dec 2026, 18:03","22 Dec 2026, 19:00","Bench Press (Barbell)","0","80","8"\n"Push","22 Dec 2026, 18:03","22 Dec 2026, 19:00","Bench Press (Barbell)","1","80","7"');
  assert.deepEqual(r.workouts[0].entries[0].sets, [{ weight: 80, reps: 8 }, { weight: 80, reps: 7 }]);
  assert.equal(r.workouts[0].title, 'Push');
  const lb = importCsv('date,exercise,weight_lbs,reps\n2026-12-22,Squat,220.46,5');
  assert.equal(lb.workouts[0].entries[0].sets[0].weight, 100);
});

test('CSV с весом тела и CSV без даты', () => {
  assert.deepEqual(importCsv('Datum;Gewicht\n1.12.2026;82,5\n2.12.2026;82,1').weights.map((w) => w.kg), [82.5, 82.1]);
  const bad = importCsv('foo,bar\n1,2');
  assert.equal(bad.workouts.length, 0);
  assert.match(bad.warnings[0], /датой/);
});

test('JSON с вложенными тренировками', () => {
  const r = importJson({ workouts: [{ startTime: '2026-12-20T18:00:00', name: 'A', exercises: [{ name: 'Beinpresse', sets: [{ weight: 100, reps: 10 }, { weight: 100, reps: 9 }] }] }] });
  assert.equal(r.workouts.length, 1);
  assert.equal(r.workouts[0].title, 'A');
  assert.deepEqual(r.workouts[0].entries[0].sets, [{ weight: 100, reps: 10 }, { weight: 100, reps: 9 }]);
});

test('JSON по запросу DSGVO: посещения распознаются, платежи нет', () => {
  const r = importJson({ checkIns: [{ date: '2026-12-01T10:00:00', studio: { name: 'Köln' } }, { date: '2026-12-03T10:00:00' }], payments: [{ date: '2026-12-01', amount: 29.9 }] });
  assert.deepEqual(r.workouts.map((w) => [w.date, w.type]), [['2026-12-01', 'visit'], ['2026-12-03', 'visit']]);
});

test('повторный импорт не создаёт дубликатов', () => {
  const csv = 'Datum;Übung;Wdh;Gewicht\n28.12.2026;Beinpresse;12;100\n1.12.2026;Latzug;10;50';
  const first = dedupe(importCsv(csv), none);
  assert.equal(first.workouts.length, 2);
  const second = dedupe(importCsv(csv), first);
  assert.equal(second.workouts.length, 0);
  assert.equal(second.duplicates, 2);
});

const XML = `<?xml version="1.0"?><!DOCTYPE HealthData [<!ELEMENT Workout (a)>]>
<HealthData locale="de_DE">
 <Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Waage" device="&lt;&lt;HKDevice: 0x1>, name:x>" unit="kg" startDate="2026-12-01 07:00:00 +0100" value="82.45"/>
 <Record type="HKQuantityTypeIdentifierStepCount" startDate="2026-12-01 07:00:00 +0100" value="100"/>
 <Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="61.2" durationUnit="min" sourceName="XTRAFIT" startDate="2026-12-01 18:00:00 +0100">
  <WorkoutEvent type="HKWorkoutEventTypePause"/>
  <WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" sum="350.4" unit="kcal"/>
 </Workout>
 <Workout workoutActivityType="HKWorkoutActivityTypeWalking" duration="1800" durationUnit="s" startDate="2026-12-02 18:00:00 +0100"/>
</HealthData>`;

function checkHealth(r) {
  assert.deepEqual(r.workouts.map((w) => [w.date, w.time, w.type, w.minutes, w.kcal]), [
    ['2026-12-01', '18:00', 'strength', 61, 350], ['2026-12-02', '18:00', 'other', 30, null]]);
  assert.equal(r.workouts[0].app, 'XTRAFIT');
  assert.deepEqual(r.weights.map((w) => w.kg), [82.5]);
}

test('Apple Health: результат не зависит от границ фрагментов', () => {
  for (const size of [1, 7, 64, 10000]) {
    const s = new HealthScanner();
    for (let i = 0; i < XML.length; i += size) s.push(XML.slice(i, i + size));
    checkHealth(s.finish());
  }
});

function zip(files) {
  const parts = []; const central = []; let offset = 0;
  for (const [name, text] of files) {
    const n = Buffer.from(name); const data = Buffer.from(text); const c = deflateRawSync(data);
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt16LE(n.length, 26);
    const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(c.length, 20);
    cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(n.length, 28); cd.writeUInt32LE(offset, 42);
    parts.push(local, n, c); central.push(cd, n); offset += 30 + n.length + c.length;
  }
  const dir = Buffer.concat(central); const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return new Blob([...parts, dir, end]);
}

test('Apple Health: архив с локализованным именем файла', async () => {
  checkHealth(await importHealthZip(zip([['apple_health_export/Exportieren.xml', XML], ['apple_health_export/export_cda.xml', 'x'.repeat(5000)]])));
  await assert.rejects(importHealthZip(zip([['a.txt', 'x']])), /нет файла/);
  await assert.rejects(importHealthZip(new Blob(['not a zip'])), /ZIP/);
});
