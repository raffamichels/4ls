/**
 * O texto das notificacoes do dia.
 *
 * Notificacao generica ("hora de estudar!") e ignorada no segundo dia. O que
 * faz abrir e saber exatamente o que espera do outro lado e quanto custa: o
 * assunto do dia e os minutos. Por isso o texto sai da sessao real de hoje, e
 * nao de uma lista de frases motivacionais.
 */
export type ReminderKind = 'daily' | 'rescue';

export interface ReminderSession {
  plannedMinutes: number;
  completed: boolean;
  activities: Array<{ type: string; languageCode: string; languageName: string; completed: boolean }>;
}

export interface ReminderMessage {
  title: string;
  body: string;
  /** Mesmo tag = a notificacao nova substitui a anterior, em vez de empilhar. */
  tag: string;
  url: string;
}

const FOCUS_LABEL: Record<string, string> = {
  listening: 'escuta',
  dictation: 'ditado',
  reading: 'leitura',
  speaking: 'fala',
  shadowing: 'shadowing',
  grammar: 'gramática',
  morphology: 'casos',
  traps: 'armadilhas',
};

/** Null quando nao ha o que avisar (ex.: resgate num dia ja estudado). */
export function reminderMessage(
  kind: ReminderKind,
  session: ReminderSession,
  streak: number,
): ReminderMessage | null {
  if (session.completed) return null;

  const left = session.activities.filter((a) => !a.completed);
  if (left.length === 0) return null;

  const minutes = Math.max(1, left.length === session.activities.length ? session.plannedMinutes : remainingMinutes(session));
  const highlight = highlightOf(session);

  if (kind === 'daily') {
    const started = left.length < session.activities.length;
    return {
      title: started ? `Faltam ${minutes} min da sessão de hoje` : `Sessão de hoje · ${minutes} min`,
      body: [highlight, streak > 0 ? `Sequência: ${streak} ${streak === 1 ? 'dia' : 'dias'}.` : null]
        .filter(Boolean)
        .join(' '),
      tag: 'daily-session',
      url: '/sessao',
    };
  }

  return {
    title: `Ainda dá tempo: ${minutes} min`,
    body:
      streak > 0
        ? `Sua sequência de ${streak} ${streak === 1 ? 'dia' : 'dias'} termina à meia-noite.`
        : 'Uma sessão curta hoje mantém o ritmo da semana.',
    tag: 'daily-session',
    url: '/sessao',
  };
}

function remainingMinutes(session: ReminderSession): number {
  // A sessao serializada so traz o total; o restante e proporcional ao que falta.
  const done = session.activities.filter((a) => a.completed).length;
  return Math.round(session.plannedMinutes * (1 - done / session.activities.length));
}

function highlightOf(session: ReminderSession): string {
  const types = session.activities.map((a) => a.type);
  if (types.includes('assessment')) return 'Hoje tem a prova do mês.';
  if (types.includes('production')) return 'Hoje tem produção: a mesma frase nos dois idiomas, sem ajuda.';
  const focus = session.activities.find((a) => FOCUS_LABEL[a.type]);
  if (focus) return `Foco do dia: ${FOCUS_LABEL[focus.type]} em ${focus.languageName.toLowerCase()}.`;
  return 'A frase do dia em inglês e espanhol.';
}
