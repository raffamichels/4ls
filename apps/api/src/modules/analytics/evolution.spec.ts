import { describe, expect, it } from 'vitest';
import { liveByMonth } from './evolution';

const row = (date: string, seconds: number, words: number, score: number | null = null) => ({
  languageCode: 'es',
  startedAt: new Date(date),
  durationSeconds: seconds,
  userWords: words,
  score,
});

describe('liveByMonth', () => {
  it('agrupa por mes, do mais antigo ao mais novo', () => {
    const months = liveByMonth([
      row('2027-01-10T20:00:00Z', 600, 300, 60),
      row('2026-12-05T20:00:00Z', 300, 100, 50),
      row('2026-12-20T20:00:00Z', 300, 140, 70),
    ]);
    expect(months.map((m) => m.month)).toEqual(['2026-12', '2027-01']);
    expect(months[0]).toMatchObject({ conversations: 2, minutes: 10, wordsPerMinute: 24, score: 60 });
    expect(months[1]).toMatchObject({ conversations: 1, minutes: 10, wordsPerMinute: 30, score: 60 });
  });

  it('ignora ligacao que caiu antes de virar conversa', () => {
    expect(liveByMonth([row('2026-12-05T20:00:00Z', 10, 0)])).toEqual([]);
  });

  it('nota fica nula quando nenhuma conversa do mes foi avaliada', () => {
    expect(liveByMonth([row('2026-12-05T20:00:00Z', 120, 8)])[0].score).toBeNull();
  });
});
