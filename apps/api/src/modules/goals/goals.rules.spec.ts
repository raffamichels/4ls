import { describe, expect, it } from 'vitest';
import { PROMOTION_SCORE } from '../promotion/promotion.rules';
import { goalProgress } from './goals.rules';

const now = new Date('2026-12-02T12:00:00Z');
const in90 = new Date('2027-03-02T12:00:00Z');

function progress(overrides: Partial<Parameters<typeof goalProgress>[0]> = {}) {
  return goalProgress({
    currentLevel: 'A2',
    targetLevel: 'B1',
    deadline: in90,
    now,
    gate: { state: 'growing', missingScore: 25, availableAt: null },
    ...overrides,
  });
}

describe('goalProgress', () => {
  it('conta os niveis que faltam e os dias ate o prazo', () => {
    const p = progress({ targetLevel: 'B2' });
    expect(p.levelsToGo).toBe(2);
    expect(p.daysLeft).toBe(90);
  });

  it('mostra o passo de agora: quanto falta para abrir o proximo exame', () => {
    const p = progress();
    expect(p.state).toBe('growing');
    expect(p.composite).toBe(PROMOTION_SCORE - 25);
    expect(p.toNextExam).toBeLessThan(100);
    expect(p.message).toContain('25 pontos');
    expect(p.message).toContain('B1');
  });

  it('avisa quando o exame ja esta aberto', () => {
    const p = progress({ gate: { state: 'ready', missingScore: 0, availableAt: null } });
    expect(p.state).toBe('exam_ready');
    expect(p.toNextExam).toBe(100);
  });

  it('meta cumprida quando o nivel alcanca o alvo', () => {
    expect(progress({ currentLevel: 'B1' }).state).toBe('achieved');
    expect(progress({ currentLevel: 'B2' }).state).toBe('achieved');
  });

  it('prazo vencido sem cumprir sugere redefinir, nao desistir', () => {
    const p = progress({ deadline: new Date('2026-11-01T12:00:00Z') });
    expect(p.state).toBe('overdue');
    expect(p.message).toContain('redefinir');
  });
});
