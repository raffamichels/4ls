import { Fase, Journey } from './journey';

/**
 * Desafios do dia e carimbos do passaporte.
 *
 * Como a jornada, nada aqui tem tabela: tudo sai das fases ja jogadas. Um
 * desafio cumprido e um fato da sessao daquele dia (o combo, as estrelas, os
 * blocos pulados), entao o passaporte nao pode mostrar carimbo que o estudo
 * nao tenha produzido.
 */

export type Guide = 'maya' | 'lucia';

export interface Mission {
  id: string;
  who: Guide;
  /** O pedido, na lingua da guia. */
  text: string;
  /** O mesmo pedido em portugues. */
  pt: string;
  done: boolean;
}

interface MissionDef {
  id: string;
  en: string;
  es: string;
  pt: string;
  check: (fase: Fase) => boolean;
}

/** O que as guias podem pedir alem de "jogue a fase". Dois por dia. */
const POOL: MissionDef[] = [
  {
    id: 'combo-5',
    en: 'Get five right in a row.',
    es: 'Acierta cinco seguidas.',
    pt: 'Acerte cinco seguidas.',
    check: (f) => f.combo >= 5,
  },
  {
    id: 'tres-estrelas',
    en: 'Finish with three stars.',
    es: 'Termina con tres estrellas.',
    pt: 'Termine com três estrelas.',
    check: (f) => f.stars === 3,
  },
  {
    id: 'sem-pular',
    en: 'Do not skip a single block.',
    es: 'No te saltes ningún bloque.',
    pt: 'Não pule nenhum bloco.',
    check: (f) => f.skipped === 0,
  },
  {
    id: 'combo-8',
    en: 'Get eight right in a row.',
    es: 'Acierta ocho seguidas.',
    pt: 'Acerte oito seguidas.',
    check: (f) => f.combo >= 8,
  },
  {
    id: 'nota-80',
    en: 'Score 80 or more.',
    es: 'Saca 80 o más.',
    pt: 'Tire 80 ou mais.',
    check: (f) => f.score >= 80,
  },
];

const PLAY: MissionDef = {
  id: 'jogar',
  en: 'Play the stage of the day.',
  es: 'Juega la fase de hoy.',
  pt: 'Jogue a fase de hoje.',
  check: () => true,
};

/** Fases numa semana (segunda a domingo) para ela contar como cheia. */
export const FULL_WEEK = 5;

function dayNumber(dayKey: string): number {
  const [y, m, d] = dayKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function dayKeyOf(n: number): string {
  return new Date(n * 86_400_000).toISOString().slice(0, 10);
}

/** A segunda-feira da semana do dia. 1970-01-01 caiu numa quinta. */
export function weekStart(dayKey: string): string {
  const n = dayNumber(dayKey);
  return dayKeyOf(n - ((n + 3) % 7));
}

/**
 * Os tres desafios de um dia. O sorteio sai da data: o mesmo dia tem sempre
 * os mesmos desafios, o que permite conferir os dias passados sem guardar nada.
 */
function defsFor(dayKey: string): Array<MissionDef & { who: Guide }> {
  const n = dayNumber(dayKey);
  const a = n % POOL.length;
  let b = (a + 1 + (Math.floor(n / POOL.length) % (POOL.length - 1))) % POOL.length;
  // Dois pedidos de combo no mesmo dia seriam o mesmo pedido duas vezes.
  const family = (i: number) => POOL[i].id.split('-')[0];
  while (b === a || family(b) === family(a)) b = (b + 1) % POOL.length;
  const first: Guide = n % 2 === 0 ? 'maya' : 'lucia';
  const second: Guide = first === 'maya' ? 'lucia' : 'maya';
  return [
    { ...PLAY, who: first },
    { ...POOL[a], who: second },
    { ...POOL[b], who: first },
  ];
}

export function missionsFor(dayKey: string, fase: Fase | undefined): Mission[] {
  return defsFor(dayKey).map((def) => ({
    id: def.id,
    who: def.who,
    text: def.who === 'maya' ? def.en : def.es,
    pt: def.pt,
    done: fase ? def.check(fase) : false,
  }));
}

export interface WeekDay {
  dayKey: string;
  done: boolean;
  today: boolean;
  /** Dia faltado coberto por um dia de folga da loja. */
  dayOff: boolean;
}

export interface Stamp {
  id: string;
  /** `visto`: capitulo fechado. `especial`: feito raro. */
  group: 'visto' | 'especial';
  title: string;
  detail: string;
  earned: boolean;
  /** Quanto ja andou, para os que se ganham por acumulo. */
  progress?: { value: number; max: number };
}

export interface Board {
  missions: Mission[];
  week: { days: WeekDay[]; done: number; target: number };
  stamps: Stamp[];
  /** Desafios cumpridos desde o comeco da jornada. */
  missionsDone: number;
  bestCombo: number;
}

export interface BoardExtras {
  longestStreak: number;
  /** Conquistas antigas que viram carimbo. */
  achievements: Array<{ code: string; name: string; description: string; unlocked: boolean }>;
  /** Dias cobertos por folga comprada na loja. */
  daysOff?: string[];
}

/** Vistos a mostra mesmo antes de ganhos: o passaporte nao abre vazio. */
const MIN_VISAS = 4;

function tiers(
  id: string,
  value: number,
  steps: Array<{ at: number; title: string; detail: string }>,
): Stamp[] {
  return steps.map((s) => ({
    id: `${id}-${s.at}`,
    group: 'especial' as const,
    title: s.title,
    detail: s.detail,
    earned: value >= s.at,
    progress: { value: Math.min(value, s.at), max: s.at },
  }));
}

export function buildBoard(journey: Journey, todayKey: string, extras: BoardExtras): Board {
  const byDay = new Map(journey.fases.map((f) => [f.dayKey, f]));
  const per = journey.fasesPerChapter;
  const daysOff = new Set(extras.daysOff ?? []);

  const missionsDone = journey.fases.reduce(
    (sum, f) => sum + missionsFor(f.dayKey, f).filter((m) => m.done).length,
    0,
  );

  const start = dayNumber(weekStart(todayKey));
  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const dayKey = dayKeyOf(start + i);
    return { dayKey, done: byDay.has(dayKey), today: dayKey === todayKey, dayOff: daysOff.has(dayKey) };
  });

  const perWeek = new Map<string, number>();
  for (const f of journey.fases) {
    const w = weekStart(f.dayKey);
    perWeek.set(w, (perWeek.get(w) ?? 0) + 1);
  }
  const fullWeeks = [...perWeek.values()].filter((n) => n >= FULL_WEEK).length;

  const bestCombo = journey.fases.reduce((max, f) => Math.max(max, f.combo), 0);
  const threeStars = journey.fases.filter((f) => f.stars === 3).length;
  const chaptersDone = Math.floor(journey.fases.length / per);

  // O titulo de verdade (o nome do capitulo) quem poe e a tela, que tem o roteiro.
  const vistos: Stamp[] = Array.from({ length: Math.max(MIN_VISAS, chaptersDone + 1) }, (_, i) => ({
    id: `visto-${i}`,
    group: 'visto' as const,
    title: `Capítulo ${i + 1}`,
    detail: `Capítulo ${i + 1} completo`,
    // Sete fases abrem a prova; o visto so sai com ela vencida.
    earned: i < chaptersDone && journey.bossPassed.includes(i),
    progress: { value: Math.max(0, Math.min(per, journey.fases.length - i * per)), max: per },
  }));

  const stamps: Stamp[] = [
    ...vistos,
    ...tiers('sequencia', extras.longestStreak, [
      { at: 3, title: '3 dias', detail: 'Três dias seguidos' },
      { at: 7, title: '7 dias', detail: 'Uma semana sem faltar' },
      { at: 14, title: '14 dias', detail: 'Duas semanas sem faltar' },
      { at: 30, title: '30 dias', detail: 'Um mês sem faltar' },
    ]),
    ...tiers('combo', bestCombo, [
      { at: 5, title: 'Combo 5', detail: 'Cinco acertos seguidos' },
      { at: 10, title: 'Combo 10', detail: 'Dez acertos seguidos' },
      { at: 20, title: 'Combo 20', detail: 'Vinte acertos seguidos' },
    ]),
    ...tiers('estrelas', threeStars, [
      { at: 1, title: 'Nota máxima', detail: 'Uma fase com três estrelas' },
      { at: 7, title: 'Sete perfeitas', detail: 'Sete fases com três estrelas' },
    ]),
    ...tiers('desafios', missionsDone, [
      { at: 10, title: '10 desafios', detail: 'Dez pedidos das guias cumpridos' },
      { at: 25, title: '25 desafios', detail: 'Vinte e cinco pedidos cumpridos' },
      { at: 50, title: '50 desafios', detail: 'Cinquenta pedidos cumpridos' },
    ]),
    ...tiers('revanche', journey.fases.filter((f) => f.revancheWon).length, [
      { at: 1, title: 'Revanche', detail: 'Acertou hoje o que errou ontem' },
      { at: 5, title: '5 revanches', detail: 'Cinco revanches ganhas' },
      { at: 15, title: '15 revanches', detail: 'Quinze revanches ganhas' },
    ]),
    ...tiers('volta', journey.fases.filter((f) => f.revisited).length, [
      { at: 1, title: 'De volta', detail: 'Voltou a uma fase antiga e venceu' },
      { at: 7, title: '7 voltas', detail: 'Sete voltas vencidas' },
    ]),
    ...tiers('semana', fullWeeks, [
      { at: 1, title: 'Semana cheia', detail: `${FULL_WEEK} fases na mesma semana` },
      { at: 4, title: 'Mês cheio', detail: 'Quatro semanas cheias' },
    ]),
    ...extras.achievements.map<Stamp>((a) => ({
      id: `feito-${a.code}`,
      group: 'especial',
      title: a.name,
      detail: a.description,
      earned: a.unlocked,
    })),
  ];

  return {
    missions: missionsFor(todayKey, byDay.get(todayKey)),
    week: { days, done: days.filter((d) => d.done).length, target: FULL_WEEK },
    stamps,
    missionsDone,
    bestCombo,
  };
}
