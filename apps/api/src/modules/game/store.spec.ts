import { describe, expect, it } from 'vitest';
import { buildJourney, JourneySession } from './journey';
import { buildWallet, CATALOG, DAY_OFF, MILES, milesEarned, milesOfDay } from './store';

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;

function session(n: number, extra: Partial<JourneySession> = {}): JourneySession {
  return { dayKey: day(n), completed: true, scores: [90], xpEarned: 50, ...extra };
}

describe('milhas', () => {
  it('saem da fase, das estrelas e dos pedidos cumpridos', () => {
    const journey = buildJourney([session(3)], day(3));
    const { total, lines } = milesEarned(journey);
    const missions = lines.find((l) => l.label === 'Pedidos das guias')!.count;
    expect(total).toBe(MILES.fase + 3 * MILES.star + missions * MILES.mission);
    expect(milesOfDay(journey, day(3))).toBe(total);
    expect(milesOfDay(journey, day(4))).toBe(0);
  });

  it('a volta vencida rende milhas na fase antiga', () => {
    const plain = buildJourney([session(3), session(4)], day(4));
    const back = buildJourney([session(3), session(4, { revisited: [day(3)] })], day(4));
    expect(back.fases[0].revisited).toBe(true);
    expect(back.fases[1].revisited).toBe(false);
    expect(milesEarned(back).total - milesEarned(plain).total).toBe(MILES.revisit);
  });
});

describe('carteira', () => {
  const journey = buildJourney(
    Array.from({ length: 7 }, (_, i) => session(3 + i, { bossPassed: i === 6 ? [0] : [] })),
    day(9),
  );
  const folga = CATALOG.find((i) => i.id === DAY_OFF)!;

  it('o saldo e o ganho menos o gasto', () => {
    const wallet = buildWallet(journey, [{ item: 'capa-couro', cost: 80, usedOn: null }]);
    expect(wallet.balance).toBe(wallet.earned - 80);
    expect(wallet.items.find((i) => i.id === 'capa-couro')).toMatchObject({ owned: 1, canBuy: false, why: 'Já é seu.' });
  });

  it('nao vende o que o saldo nao paga', () => {
    const wallet = buildWallet(buildJourney([session(3)], day(3)), []);
    const item = wallet.items.find((i) => i.id === DAY_OFF)!;
    expect(item.canBuy).toBe(false);
    expect(item.why).toMatch(/^Faltam \d+ milhas\.$/);
  });

  it('folga usada libera lugar; guardada conta para o limite', () => {
    const held = Array.from({ length: folga.max }, () => ({ item: DAY_OFF, cost: 0, usedOn: null }));
    expect(buildWallet(journey, held).items.find((i) => i.id === DAY_OFF)!.canBuy).toBe(false);

    const used = buildWallet(journey, [{ item: DAY_OFF, cost: 0, usedOn: day(5) }, { item: DAY_OFF, cost: 0, usedOn: null }]);
    expect(used.folgas).toEqual({ held: 1, used: [day(5)] });
    expect(used.items.find((i) => i.id === DAY_OFF)!.canBuy).toBe(true);
  });
});
