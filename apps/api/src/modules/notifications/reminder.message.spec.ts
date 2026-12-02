import { describe, expect, it } from 'vitest';
import { reminderMessage, ReminderSession } from './reminder.message';

const block = (type: string, completed = false, languageName = 'Español') => ({
  type,
  languageCode: 'es',
  languageName,
  completed,
});

const session = (overrides: Partial<ReminderSession> = {}): ReminderSession => ({
  plannedMinutes: 14,
  completed: false,
  activities: [block('contrast'), block('structure'), block('listening'), block('compare')],
  ...overrides,
});

describe('reminderMessage', () => {
  it('diz quanto tempo e o que tem hoje', () => {
    const m = reminderMessage('daily', session(), 4)!;
    expect(m.title).toBe('Sessão de hoje · 14 min');
    expect(m.body).toContain('escuta em español');
    expect(m.body).toContain('4 dias');
  });

  it('destaca a producao no dia de producao', () => {
    const m = reminderMessage('daily', session({ activities: [block('contrast'), block('production')] }), 0)!;
    expect(m.body).toContain('produção');
    expect(m.body).not.toContain('Sequência');
  });

  it('sessao comecada mostra so o que falta', () => {
    const m = reminderMessage(
      'daily',
      session({ activities: [block('contrast', true), block('structure', true), block('listening'), block('compare')] }),
      1,
    )!;
    expect(m.title).toBe('Faltam 7 min da sessão de hoje');
  });

  it('nao avisa quem ja estudou', () => {
    expect(reminderMessage('daily', session({ completed: true }), 3)).toBeNull();
    expect(reminderMessage('rescue', session({ completed: true }), 3)).toBeNull();
  });

  it('o resgate fala da sequencia em risco', () => {
    const m = reminderMessage('rescue', session(), 12)!;
    expect(m.title).toContain('Ainda dá tempo');
    expect(m.body).toContain('12 dias');
  });

  it('as duas usam o mesmo tag, para a segunda substituir a primeira', () => {
    expect(reminderMessage('daily', session(), 0)!.tag).toBe(reminderMessage('rescue', session(), 0)!.tag);
  });
});
