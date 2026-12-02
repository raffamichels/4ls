import { CEFR_ORDER, Gate, PROMOTION_SCORE } from '../promotion/promotion.rules';

/**
 * Progresso da meta "chegar ao nivel X neste idioma ate tal data".
 *
 * A meta e medida pelo app, nao declarada pelo aluno: o nivel so sobe vencendo
 * o exame de promocao, e o caminho ate o proximo exame e a nota composta que
 * abre o portao. E por isso que a meta mostra os dois -- quantos niveis faltam
 * (o destino) e quanto falta para o proximo exame (o passo de agora). Meta que
 * so mostra o destino distante nao diz ao aluno o que fazer hoje.
 */
export type GoalState = 'achieved' | 'exam_ready' | 'growing' | 'cooldown' | 'overdue';

export interface GoalProgress {
  state: GoalState;
  currentLevel: string;
  targetLevel: string;
  /** Exames de promocao que ainda faltam vencer. */
  levelsToGo: number;
  /** Nota composta atual e a que abre o proximo exame. */
  composite: number;
  examScore: number;
  /** 0-100: o caminho ate o proximo exame. */
  toNextExam: number;
  daysLeft: number;
  /** Em portugues, para a tela: o que fazer agora. */
  message: string;
}

export function levelIndex(level: string): number {
  return CEFR_ORDER.indexOf(level as (typeof CEFR_ORDER)[number]);
}

export function goalProgress(input: {
  currentLevel: string;
  targetLevel: string;
  deadline: Date;
  now: Date;
  gate: Pick<Gate, 'state' | 'missingScore' | 'availableAt'>;
}): GoalProgress {
  const levelsToGo = Math.max(0, levelIndex(input.targetLevel) - levelIndex(input.currentLevel));
  const daysLeft = Math.ceil((input.deadline.getTime() - input.now.getTime()) / 86_400_000);
  const composite = Math.max(0, PROMOTION_SCORE - input.gate.missingScore);
  const toNextExam = Math.min(100, Math.round((composite / PROMOTION_SCORE) * 100));

  const base = {
    currentLevel: input.currentLevel,
    targetLevel: input.targetLevel,
    levelsToGo,
    composite,
    examScore: PROMOTION_SCORE,
    toNextExam,
    daysLeft,
  };

  if (levelsToGo === 0) {
    return { ...base, state: 'achieved', toNextExam: 100, message: `Meta cumprida: você chegou ao ${input.targetLevel}.` };
  }

  const remaining = levelsToGo === 1 ? 'Falta 1 nível' : `Faltam ${levelsToGo} níveis`;

  if (daysLeft < 0) {
    return {
      ...base,
      state: 'overdue',
      message: `O prazo passou. ${remaining} — vale redefinir a data em vez de abandonar a meta.`,
    };
  }

  if (input.gate.state === 'ready') {
    return { ...base, state: 'exam_ready', message: `${remaining}. O exame do ${nextOf(input.currentLevel)} está aberto: dá para tentar hoje.` };
  }

  if (input.gate.state === 'cooldown') {
    return {
      ...base,
      state: 'cooldown',
      message: `${remaining}. O exame reabre em breve; até lá, a sessão do dia ataca o que faltou.`,
    };
  }

  return {
    ...base,
    state: 'growing',
    message: `${remaining}. Faltam ${input.gate.missingScore} pontos de desempenho para abrir o exame do ${nextOf(input.currentLevel)}.`,
  };
}

function nextOf(level: string): string {
  return CEFR_ORDER[levelIndex(level) + 1] ?? level;
}
