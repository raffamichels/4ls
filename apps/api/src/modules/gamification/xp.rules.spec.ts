import { describe, expect, it } from 'vitest';
import {
  LIVE_MAX_XP,
  xpForActivity,
  xpForEffort,
  xpForLiveConversation,
} from './xp.rules';

describe('xpForEffort', () => {
  it('bloco pulado (sem nota) vale zero', () => {
    expect(xpForEffort('structure', undefined)).toBe(0);
    expect(xpForEffort('structure', null)).toBe(0);
  });

  it('nota maxima vale uma vez e meia o peso', () => {
    expect(xpForEffort('structure', 100)).toBe(Math.round(xpForActivity('structure') * 1.5));
  });

  it('errar tudo tentando ainda vale mais que pular', () => {
    expect(xpForEffort('structure', 0)).toBe(xpForActivity('structure') / 2);
    expect(xpForEffort('structure', 0)).toBeGreaterThan(xpForEffort('structure', undefined));
  });

  it('cresce com a nota', () => {
    expect(xpForEffort('compare', 80)).toBeGreaterThan(xpForEffort('compare', 40));
  });

  it('bloco mais dificil rende mais com a mesma nota', () => {
    expect(xpForEffort('production', 70)).toBeGreaterThan(xpForEffort('review', 70));
  });

  it('nota fora da faixa e contida', () => {
    expect(xpForEffort('review', 250)).toBe(xpForEffort('review', 100));
    expect(xpForEffort('review', -10)).toBe(xpForEffort('review', 0));
  });
});

describe('xpForLiveConversation', () => {
  it('paga pelo que o aluno falou', () => {
    expect(xpForLiveConversation(0)).toBe(0);
    expect(xpForLiveConversation(200)).toBeGreaterThan(xpForLiveConversation(40));
  });

  it('tem teto', () => {
    expect(xpForLiveConversation(100_000)).toBe(LIVE_MAX_XP);
  });
});
