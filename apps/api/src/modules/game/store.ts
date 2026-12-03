import { Journey } from './journey';
import { FULL_WEEK, missionsFor, weekStart } from './rewards';

/**
 * A loja do viajante.
 *
 * A moeda sao as milhas. Como o resto do jogo, o que se GANHA nao tem tabela:
 * as milhas saem das fases ja jogadas (a fase, as estrelas, os pedidos das
 * guias, a revanche, a prova, a volta). So o que se GASTA e guardado, porque
 * uma compra e uma decisao e nao um fato do estudo. O saldo e a diferenca.
 */

export const MILES = {
  fase: 10,
  star: 5,
  mission: 5,
  revanche: 10,
  revisit: 15,
  boss: 40,
  fullWeek: 25,
} as const;

export interface MilesLine {
  label: string;
  count: number;
  miles: number;
}

/** De onde vieram as milhas, linha por linha, para a loja mostrar a conta. */
export function milesEarned(journey: Journey): { total: number; lines: MilesLine[] } {
  const stars = journey.totalStars;
  const missions = journey.fases.reduce(
    (sum, f) => sum + missionsFor(f.dayKey, f).filter((m) => m.done).length,
    0,
  );
  const revanches = journey.fases.filter((f) => f.revancheWon).length;
  const revisits = journey.fases.filter((f) => f.revisited).length;

  const perWeek = new Map<string, number>();
  for (const f of journey.fases) {
    const w = weekStart(f.dayKey);
    perWeek.set(w, (perWeek.get(w) ?? 0) + 1);
  }
  const fullWeeks = [...perWeek.values()].filter((n) => n >= FULL_WEEK).length;

  const lines: MilesLine[] = [
    { label: 'Fases jogadas', count: journey.fases.length, miles: journey.fases.length * MILES.fase },
    { label: 'Estrelas', count: stars, miles: stars * MILES.star },
    { label: 'Pedidos das guias', count: missions, miles: missions * MILES.mission },
    { label: 'Revanches ganhas', count: revanches, miles: revanches * MILES.revanche },
    { label: 'Voltas vencidas', count: revisits, miles: revisits * MILES.revisit },
    { label: 'Provas de capítulo', count: journey.bossPassed.length, miles: journey.bossPassed.length * MILES.boss },
    { label: 'Semanas cheias', count: fullWeeks, miles: fullWeeks * MILES.fullWeek },
  ];
  return { total: lines.reduce((sum, l) => sum + l.miles, 0), lines };
}

/** As milhas que a fase de um dia rendeu sozinha (sem prova nem semana). */
export function milesOfDay(journey: Journey, dayKey: string): number {
  const fase = journey.fases.find((f) => f.dayKey === dayKey);
  if (!fase) return 0;
  return (
    MILES.fase +
    fase.stars * MILES.star +
    missionsFor(fase.dayKey, fase).filter((m) => m.done).length * MILES.mission +
    (fase.revancheWon ? MILES.revanche : 0)
  );
}

export type StoreKind = 'folga' | 'capa' | 'selo';

export interface StoreItem {
  id: string;
  kind: StoreKind;
  name: string;
  detail: string;
  cost: number;
  /** Quantos da para ter ao mesmo tempo (folga: guardados sem usar). */
  max: number;
}

/** O dia de folga: o unico item que muda alguma regra. */
export const DAY_OFF = 'folga';

export const CATALOG: StoreItem[] = [
  {
    id: DAY_OFF,
    kind: 'folga',
    name: 'Dia de folga',
    detail: 'Faltou um dia? A sequência continua. Ele é usado sozinho no dia que você faltar.',
    cost: 150,
    max: 2,
  },
  {
    id: 'capa-couro',
    kind: 'capa',
    name: 'Capa de couro',
    detail: 'Passaporte com capa marrom, de quem já viajou muito.',
    cost: 80,
    max: 1,
  },
  {
    id: 'capa-rio',
    kind: 'capa',
    name: 'Capa verde do rio',
    detail: 'O verde de Portland na capa do passaporte.',
    cost: 80,
    max: 1,
  },
  {
    id: 'capa-laranja',
    kind: 'capa',
    name: 'Capa laranja',
    detail: 'O laranja de Valência na capa do passaporte.',
    cost: 80,
    max: 1,
  },
  {
    id: 'selo-portland',
    kind: 'selo',
    name: 'Selo postal de Portland',
    detail: 'Um selo de colecionador, colado na capa do passaporte.',
    cost: 60,
    max: 1,
  },
  {
    id: 'selo-valencia',
    kind: 'selo',
    name: 'Selo postal de Valência',
    detail: 'Um selo de colecionador, colado na capa do passaporte.',
    cost: 60,
    max: 1,
  },
];

export interface PurchaseRow {
  item: string;
  cost: number;
  usedOn: string | null;
}

export interface Wallet {
  balance: number;
  earned: number;
  spent: number;
  lines: MilesLine[];
  items: Array<StoreItem & { owned: number; canBuy: boolean; why: string | null }>;
  /** Dias de folga guardados e os dias que os ja usados cobriram. */
  folgas: { held: number; used: string[] };
}

/** Quantos de um item contam para o limite: folga usada ja nao ocupa lugar. */
function holding(item: StoreItem, purchases: PurchaseRow[]): number {
  const mine = purchases.filter((p) => p.item === item.id);
  return item.kind === 'folga' ? mine.filter((p) => p.usedOn === null).length : mine.length;
}

export function buildWallet(journey: Journey, purchases: PurchaseRow[]): Wallet {
  const { total: earned, lines } = milesEarned(journey);
  const spent = purchases.reduce((sum, p) => sum + p.cost, 0);
  const balance = Math.max(0, earned - spent);

  return {
    balance,
    earned,
    spent,
    lines,
    items: CATALOG.map((item) => {
      const owned = holding(item, purchases);
      const full = owned >= item.max;
      const short = balance < item.cost;
      return {
        ...item,
        owned,
        canBuy: !full && !short,
        why: full
          ? item.kind === 'folga'
            ? `Você já guarda ${item.max}.`
            : 'Já é seu.'
          : short
            ? `Faltam ${item.cost - balance} milhas.`
            : null,
      };
    }),
    folgas: {
      held: purchases.filter((p) => p.item === DAY_OFF && p.usedOn === null).length,
      used: purchases
        .filter((p) => p.item === DAY_OFF && p.usedOn !== null)
        .map((p) => p.usedOn as string)
        .sort(),
    },
  };
}
