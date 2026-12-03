import { describe, expect, it } from 'vitest';
import { buildJourney } from './journey';
import { buildBoard, missionsFor, weekStart } from './rewards';

const extras = { longestStreak: 0, achievements: [] };
const session = (dayKey: string, scores: number[], bestCombo = 0, skipped = 0) => ({
  dayKey,
  completed: true,
  scores,
  xpEarned: 100,
  bestCombo,
  skipped,
});

describe('semana', () => {
  it('comeca na segunda', () => {
    // 2026-12-03 e uma quinta.
    expect(weekStart('2026-12-03')).toBe('2026-11-30');
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
    expect(weekStart('2026-12-06')).toBe('2026-11-30');
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
  });
});

describe('desafios do dia', () => {
  it('sao tres, distintos, e o primeiro e jogar a fase', () => {
    for (let d = 1; d <= 28; d++) {
      const day = `2027-02-${String(d).padStart(2, '0')}`;
      const m = missionsFor(day, undefined);
      expect(m).toHaveLength(3);
      expect(m[0].id).toBe('jogar');
      expect(new Set(m.map((x) => x.id)).size).toBe(3);
      expect(m.filter((x) => x.id.startsWith('combo')).length).toBeLessThanOrEqual(1);
      expect(m.every((x) => !x.done)).toBe(true);
    }
  });

  it('cada guia pede na propria lingua', () => {
    const m = missionsFor('2026-12-03', undefined);
    expect(new Set(m.map((x) => x.who)).size).toBe(2);
    expect(m.every((x) => x.text !== x.pt)).toBe(true);
  });

  it('fase feita cumpre so o que a sessao de fato teve', () => {
    const strong = buildJourney([session('2026-12-03', [100], 9, 0)], '2026-12-03');
    const board = buildBoard(strong, '2026-12-03', extras);
    expect(board.missions.every((m) => m.done)).toBe(true);
    expect(board.missionsDone).toBe(3);

    const weak = buildJourney([session('2026-12-03', [50], 1, 2)], '2026-12-03');
    const done = buildBoard(weak, '2026-12-03', extras).missions.filter((m) => m.done);
    expect(done.map((m) => m.id)).toEqual(['jogar']);
  });
});

describe('passaporte', () => {
  it('sem fase nenhuma nao ha carimbo ganho', () => {
    const board = buildBoard(buildJourney([], '2026-12-03'), '2026-12-03', extras);
    expect(board.stamps.some((s) => s.earned)).toBe(false);
    expect(board.week.days).toHaveLength(7);
    expect(board.week.days.filter((d) => d.today)).toHaveLength(1);
  });

  it('combo e estrelas viram carimbo; quatro fases nao fecham a semana', () => {
    const sessions = [3, 4, 5, 6].map((d) => session(`2026-12-0${d}`, [90], d === 5 ? 12 : 2));
    const board = buildBoard(buildJourney(sessions, '2026-12-06'), '2026-12-06', extras);
    const earned = board.stamps.filter((s) => s.earned).map((s) => s.id);
    expect(earned).toContain('combo-5');
    expect(earned).toContain('combo-10');
    expect(earned).not.toContain('combo-20');
    expect(earned).toContain('estrelas-1');
    expect(earned).not.toContain('semana-1');
    expect(board.week.done).toBe(4);
    expect(board.bestCombo).toBe(12);
  });

  it('sete fases fecham o visto do capitulo e a semana', () => {
    const sessions = Array.from({ length: 7 }, (_, i) =>
      session(`2026-12-${String(7 + i).padStart(2, '0')}`, [70]),
    );
    const board = buildBoard(buildJourney(sessions, '2026-12-13'), '2026-12-13', extras);
    expect(board.stamps.find((s) => s.id === 'visto-0')?.earned).toBe(true);
    expect(board.stamps.find((s) => s.id === 'visto-1')?.earned).toBe(false);
    expect(board.stamps.find((s) => s.id === 'semana-1')?.earned).toBe(true);
  });

  it('sequencia e conquistas antigas entram como carimbo', () => {
    const board = buildBoard(buildJourney([], '2026-12-03'), '2026-12-03', {
      longestStreak: 8,
      achievements: [{ code: 'WORDS_100', name: 'Cem palavras', description: '100 termos', unlocked: true }],
    });
    const earned = board.stamps.filter((s) => s.earned).map((s) => s.id);
    expect(earned).toEqual(['sequencia-3', 'sequencia-7', 'feito-WORDS_100']);
    expect(board.stamps.filter((s) => s.group === 'visto')).toHaveLength(4);
  });
});
