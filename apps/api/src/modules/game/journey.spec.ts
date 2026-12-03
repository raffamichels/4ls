import { describe, expect, it } from 'vitest';
import { buildJourney, JOURNEY_EPOCH, starsFor } from './journey';

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const session = (n: number, scores: number[], completed = true) => ({
  dayKey: day(n),
  completed,
  scores,
  xpEarned: 100,
});

describe('estrelas', () => {
  it('saem da nota media', () => {
    expect(starsFor(85)).toBe(3);
    expect(starsFor(84)).toBe(2);
    expect(starsFor(65)).toBe(2);
    expect(starsFor(64)).toBe(1);
    expect(starsFor(0)).toBe(1);
  });
});

describe('jornada', () => {
  it('comeca vazia, com a fase 0 do capitulo 0 esperando', () => {
    const j = buildJourney([], day(3));
    expect(j.fases).toEqual([]);
    expect(j.next).toEqual({ index: 0, chapter: 0, step: 0 });
    expect(j.todayDone).toBe(false);
  });

  it('cada sessao concluida vira uma fase, na ordem dos dias', () => {
    const j = buildJourney([session(5, [70]), session(3, [90, 100]), session(4, [40])], day(6));
    expect(j.fases.map((f) => [f.dayKey, f.stars])).toEqual([
      [day(3), 3],
      [day(4), 1],
      [day(5), 2],
    ]);
    expect(j.next.index).toBe(3);
    expect(j.totalStars).toBe(6);
  });

  it('ignora o que veio antes do comeco da jornada', () => {
    expect(JOURNEY_EPOCH).toBe(day(3));
    const j = buildJourney([session(1, [90]), session(2, [90]), session(3, [90])], day(3));
    expect(j.fases).toHaveLength(1);
  });

  it('sessao aberta ou toda pulada nao e fase', () => {
    const j = buildJourney([session(3, [80], false), session(4, [])], day(4));
    expect(j.fases).toHaveLength(0);
    expect(j.todayDone).toBe(false);
  });

  it('sabe que a fase de hoje ja foi jogada', () => {
    expect(buildJourney([session(3, [80])], day(3)).todayDone).toBe(true);
    expect(buildJourney([session(3, [80])], day(4)).todayDone).toBe(false);
  });

  it('a oitava fase abre o segundo capitulo', () => {
    const week = Array.from({ length: 7 }, (_, i) => session(3 + i, [80]));
    const j = buildJourney(week, day(10));
    expect(j.fases[6]).toMatchObject({ chapter: 0, step: 6 });
    expect(j.next).toEqual({ index: 7, chapter: 1, step: 0 });
  });
});
