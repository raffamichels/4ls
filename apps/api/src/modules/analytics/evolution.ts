import { appDayKey } from '../../common/timezone';

/**
 * "Estou melhorando?" -- respondido com o que o aluno consegue FAZER, nao com
 * XP. XP mede quanto ele estudou; isto mede o que mudou nele.
 *
 * Duas medidas, as duas ja registradas pelo app e ate aqui invisiveis:
 *
 * 1. Can-dos dominadas: situacoes reais ("pedir algo", "dizer onde algo esta")
 *    que ele monta sozinho em cada idioma. Dominada = dominio >= 70, o mesmo
 *    corte que a prova mensal usa para "aprendido".
 * 2. Conversa ao vivo mes a mes: quanto ele fala por minuto e a nota da
 *    conversa. A primeira conversa contra a de hoje e a prova mais concreta de
 *    progresso que o app tem.
 */
export const MASTERED = 70;

export interface LiveConversationRow {
  languageCode: string;
  startedAt: Date;
  durationSeconds: number | null;
  userWords: number | null;
  score: number | null;
}

export interface LiveMonth {
  month: string; // AAAA-MM
  conversations: number;
  minutes: number;
  /** Palavras dele por minuto de conversa. */
  wordsPerMinute: number | null;
  /** Nota media da conversa (0-100), so das avaliadas. */
  score: number | null;
}

/** Agrupa as conversas ao vivo de um idioma por mes, do mais antigo ao mais novo. */
export function liveByMonth(rows: LiveConversationRow[]): LiveMonth[] {
  const groups = new Map<string, LiveConversationRow[]>();
  for (const row of rows) {
    if (!row.durationSeconds || row.durationSeconds < 30) continue; // ligacao que caiu nao e conversa
    // No fuso do app: uma conversa as 22h do dia 31 e daquele mes, nao do seguinte.
    const month = appDayKey(row.startedAt).slice(0, 7);
    groups.set(month, [...(groups.get(month) ?? []), row]);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, list]) => {
      const seconds = list.reduce((s, r) => s + (r.durationSeconds ?? 0), 0);
      const words = list.reduce((s, r) => s + (r.userWords ?? 0), 0);
      const scored = list.filter((r) => typeof r.score === 'number');
      return {
        month,
        conversations: list.length,
        minutes: Math.round(seconds / 60),
        wordsPerMinute: seconds > 0 ? Math.round((words / seconds) * 60) : null,
        score: scored.length
          ? Math.round(scored.reduce((s, r) => s + (r.score ?? 0), 0) / scored.length)
          : null,
      };
    });
}
