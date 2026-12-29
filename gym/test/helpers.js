export const sets = (...pairs) => pairs.map(([weight, reps]) => ({ weight, reps }));
export const workout = (date, entries = {}, extra = {}) => ({
  id: `${date}-${Math.random()}`, date, source: 'manual', type: 'strength', title: '',
  entries: Object.entries(entries).map(([exerciseId, s]) => ({ exerciseId, name: exerciseId, sets: s })),
  ...extra,
});
