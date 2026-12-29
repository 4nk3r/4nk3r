export const GROUPS = {
  chest: 'Грудь',
  back: 'Спина',
  shoulders: 'Плечи',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  quads: 'Квадрицепс',
  hamstrings: 'Бицепс бедра',
  glutes: 'Ягодицы',
  calves: 'Икры',
  core: 'Пресс и корпус',
  other: 'Прочее',
};

export const EQUIPMENT = {
  machine: 'Тренажёры',
  cable: 'Блоки',
  barbell: 'Штанга',
  dumbbell: 'Гантели',
  smith: 'Смит',
  bodyweight: 'Вес тела',
};

export const LIMITS = {
  knee: 'Колено',
  lowback: 'Поясница',
  shoulder: 'Плечо',
  elbow: 'Локоть',
  wrist: 'Запястье',
  hip: 'Тазобедренный сустав',
  neck: 'Шея',
};

// id | название | немецкое название | группа | доп. группы | оборудование | нагруженные зоны | шаг веса, кг | прочие названия
const RAW = `
bench-press|Жим штанги лёжа|Bankdrücken|chest|triceps,shoulders|barbell|shoulder,elbow,wrist|2.5|bench press (barbell);bench press;langhantel bankdrücken;жим лёжа
incline-bench|Жим штанги на наклонной скамье|Schrägbankdrücken|chest|shoulders,triceps|barbell|shoulder,elbow,wrist|2.5|incline bench press (barbell);incline bench press
db-bench|Жим гантелей лёжа|Kurzhantel-Bankdrücken|chest|triceps,shoulders|dumbbell|shoulder,elbow,wrist|2|bench press (dumbbell);dumbbell bench press
db-incline|Жим гантелей на наклонной скамье|Kurzhantel-Schrägbankdrücken|chest|shoulders,triceps|dumbbell|shoulder,elbow,wrist|2|incline bench press (dumbbell);incline dumbbell press
chest-press|Жим от груди в тренажёре|Brustpresse|chest|triceps,shoulders|machine|shoulder,elbow|2.5|chest press (machine);chest press;egym brustpresse;brustpresse sitzend
smith-bench|Жим лёжа в Смите|Bankdrücken Multipresse|chest|triceps,shoulders|smith|shoulder,elbow|2.5|bench press (smith machine)
pec-deck|Сведение рук в тренажёре|Butterfly|chest||machine|shoulder|2.5|pec deck;chest fly (machine);butterfly (pec deck);egym butterfly
cable-fly|Сведение рук в блоках|Kabelzug Fliegende|chest||cable|shoulder|2.5|cable fly crossovers;chest fly (cable);cable crossover
push-up|Отжимания|Liegestütze|chest|triceps,core|bodyweight|shoulder,elbow,wrist|0|push up;push-up;pushups
dips|Отжимания на брусьях|Dips|chest|triceps|bodyweight|shoulder,elbow|2.5|chest dip;triceps dip
pull-up|Подтягивания|Klimmzüge|back|biceps|bodyweight|shoulder,elbow|2.5|pull up;pull-up;chin up;klimmzug
lat-pulldown|Тяга верхнего блока|Latzug|back|biceps|cable|shoulder|2.5|lat pulldown (cable);lat pulldown;latziehen;egym latzug
lat-machine|Тяга сверху в тренажёре|Latzugmaschine|back|biceps|machine|shoulder|2.5|lat pulldown (machine)
seated-row|Горизонтальная тяга в тренажёре|Rudermaschine|back|biceps|machine||2.5|seated row (machine);row machine;rudern maschine;rudern sitzend;egym rudermaschine;ruderzug
cable-row|Горизонтальная тяга блока|Rudern am Kabelzug|back|biceps|cable|lowback|2.5|seated cable row;seated row (cable);kabelrudern
barbell-row|Тяга штанги в наклоне|Langhantelrudern|back|biceps,hamstrings|barbell|lowback|2.5|bent over row (barbell);barbell row
db-row|Тяга гантели одной рукой|Kurzhantelrudern|back|biceps|dumbbell||2|dumbbell row;bent over row (dumbbell);one arm dumbbell row
back-extension|Разгибание спины|Rückenstrecker|back|glutes,hamstrings|machine|lowback|2.5|back extension;back extension (machine);rückentrainer;egym rückentrainer;hyperextension
overhead-press|Жим штанги стоя|Schulterdrücken Langhantel|shoulders|triceps|barbell|shoulder,elbow,wrist,lowback,neck|2.5|overhead press (barbell);overhead press;military press
db-shoulder-press|Жим гантелей сидя|Kurzhantel-Schulterdrücken|shoulders|triceps|dumbbell|shoulder,elbow,wrist,neck|2|shoulder press (dumbbell);overhead press (dumbbell)
shoulder-press|Жим вверх в тренажёре|Schulterpresse|shoulders|triceps|machine|shoulder,elbow,neck|2.5|shoulder press (machine);shoulder press;schulterdrücken;egym schulterpresse
lateral-raise|Разведение гантелей в стороны|Seitheben|shoulders||dumbbell|shoulder|1|lateral raise (dumbbell);lateral raise
cable-lateral-raise|Отведение руки в блоке|Seitheben am Kabel|shoulders||cable|shoulder|1.25|lateral raise (cable)
reverse-fly|Обратные разведения в тренажёре|Butterfly Reverse|shoulders|back|machine||2.5|reverse fly (machine);rear delt fly (machine);rear delt reverse fly (machine);egym butterfly reverse;reverse butterfly
face-pull|Тяга к лицу|Face Pull|shoulders|back|cable||2.5|face pull;face pull (cable)
barbell-curl|Подъём штанги на бицепс|Langhantelcurl|biceps||barbell|elbow,wrist|2.5|bicep curl (barbell);biceps curl
db-curl|Подъём гантелей на бицепс|Kurzhantelcurl|biceps||dumbbell|elbow|1|bicep curl (dumbbell);bizepscurl
hammer-curl|Молотковые сгибания|Hammercurl|biceps||dumbbell|elbow|1|hammer curl (dumbbell);hammer curl
cable-curl|Сгибание рук в блоке|Bizepscurl am Kabel|biceps||cable|elbow|2.5|bicep curl (cable)
machine-curl|Сгибание рук в тренажёре|Bizepsmaschine|biceps||machine|elbow|2.5|bicep curl (machine);preacher curl (machine);bizepstrainer
triceps-pushdown|Разгибание рук в блоке|Trizepsdrücken am Kabel|triceps||cable|elbow|2.5|triceps pushdown;triceps pushdown (cable - straight bar);triceps rope pushdown;trizepsdrücken
overhead-triceps|Разгибание рук из-за головы в блоке|Trizepsstrecken über Kopf|triceps||cable|elbow,shoulder|2.5|triceps extension (cable);overhead triceps extension (cable)
triceps-machine|Разгибание рук в тренажёре|Trizepsmaschine|triceps||machine|elbow|2.5|triceps extension (machine);trizepstrainer;egym trizepspresse
squat|Приседания со штангой|Kniebeugen|quads|glutes,core|barbell|knee,lowback,hip|2.5|squat (barbell);squat;back squat;kniebeuge
goblet-squat|Приседания с гантелью|Goblet Squat|quads|glutes,core|dumbbell|knee,hip|2|goblet squat
smith-squat|Приседания в Смите|Kniebeugen Multipresse|quads|glutes|smith|knee,hip,lowback|2.5|squat (smith machine)
hack-squat|Гакк-приседания|Hackenschmidt-Kniebeuge|quads|glutes|machine|knee,hip|5|hack squat;hack squat (machine)
leg-press|Жим ногами|Beinpresse|quads|glutes,hamstrings|machine|knee,hip|5|leg press;leg press (machine);egym beinpresse
leg-extension|Разгибание ног|Beinstrecker|quads||machine|knee|2.5|leg extension (machine);leg extension;egym beinstrecker;beinstrecken
lunge|Выпады с гантелями|Ausfallschritte|quads|glutes,hamstrings|dumbbell|knee,hip|2|lunge (dumbbell);lunge;walking lunge (dumbbell)
split-squat|Болгарские выпады|Bulgarische Kniebeugen|quads|glutes|dumbbell|knee,hip|2|bulgarian split squat
deadlift|Становая тяга|Kreuzheben|hamstrings|back,glutes,core|barbell|lowback,hip|2.5|deadlift (barbell);deadlift
romanian-deadlift|Румынская тяга|Rumänisches Kreuzheben|hamstrings|glutes,back|barbell|lowback,hip|2.5|romanian deadlift (barbell);romanian deadlift
db-rdl|Румынская тяга с гантелями|Rumänisches Kreuzheben Kurzhantel|hamstrings|glutes|dumbbell|lowback,hip|2|romanian deadlift (dumbbell)
leg-curl|Сгибание ног|Beinbeuger|hamstrings||machine|knee|2.5|seated leg curl (machine);lying leg curl (machine);leg curl;egym beinbeuger;beinbeugen
hip-thrust|Ягодичный мост со штангой|Hip Thrust|glutes|hamstrings|barbell|hip|5|hip thrust (barbell);hip thrust
glute-machine|Разгибание бедра в тренажёре|Glutaeusmaschine|glutes|hamstrings|machine|hip|2.5|glute kickback (machine);glutaeus;egym glutaeus;gluteus
abductor|Разведение ног|Abduktorenmaschine|glutes||machine|hip|2.5|hip abduction (machine);abduktor;abduktoren;egym abduktor
adductor|Сведение ног|Adduktorenmaschine|quads||machine|hip|2.5|hip adduction (machine);adduktor;adduktoren;egym adduktor
glute-bridge|Ягодичный мост|Beckenheben|glutes|hamstrings|bodyweight||0|glute bridge
standing-calf|Подъём на носки стоя|Wadenheben stehend|calves||machine||5|standing calf raise (machine);standing calf raise;wadenheben
seated-calf|Подъём на носки сидя|Wadenheben sitzend|calves||machine||2.5|seated calf raise
leg-press-calf|Подъём на носки в жиме ногами|Wadenheben Beinpresse|calves||machine||5|calf press (machine);calf press
ab-machine|Скручивания в тренажёре|Bauchtrainer|core||machine|lowback,neck|2.5|crunch (machine);bauchpresse;egym bauchtrainer
cable-crunch|Скручивания в блоке|Kabel-Crunch|core||cable|lowback,neck|2.5|cable crunch
plank|Планка|Unterarmstütz|core||bodyweight|shoulder|0|plank
dead-bug|Мёртвый жук|Dead Bug|core||bodyweight||0|dead bug
leg-raise|Подъём ног в висе|Hängendes Beinheben|core||bodyweight|shoulder,hip|0|hanging leg raise;leg raise
rotary-torso|Повороты корпуса в тренажёре|Rumpfrotation|core||machine|lowback|2.5|torso rotation (machine);rotary torso;egym rumpfrotation
pallof-press|Жим Паллофа|Pallof Press|core||cable||1.25|pallof press;cable core pallof press
`;

const list = (s) => (s ? s.split(',') : []);

export const EXERCISES = RAW.trim().split('\n').map((line) => {
  const [id, name, de, group, secondary, equipment, stress, step, aliases] = line.split('|');
  return {
    id, name, de, group, equipment,
    secondary: list(secondary),
    stress: list(stress),
    step: Number(step),
    aliases: aliases ? aliases.split(';') : [],
    timed: id === 'plank',
  };
});

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const byName = new Map();
for (const e of EXERCISES) {
  for (const n of [e.name, e.de, e.id, ...e.aliases]) if (!byName.has(norm(n))) byName.set(norm(n), e.id);
}

export const customId = (name) => `x:${norm(name)}`;

/** Находит упражнение каталога по названию на русском, немецком или английском; иначе создаёт пользовательский id. */
export function resolveExercise(name) {
  const id = byName.get(norm(name));
  return id ? { exerciseId: id, name: byId.get(id).name } : { exerciseId: customId(name), name: name.trim() };
}

export function getExercise(id, fallbackName) {
  return byId.get(id) ?? {
    id, name: fallbackName ?? String(id).replace(/^x:/, ''), de: '', group: 'other', secondary: [],
    equipment: 'machine', stress: [], step: 2.5, aliases: [], timed: false,
  };
}

export const isCatalogId = (id) => byId.has(id);
