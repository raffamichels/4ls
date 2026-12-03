/**
 * A jornada do Postcards: cada sessao diaria concluida e uma fase do mapa.
 *
 * Nada aqui tem tabela propria. A jornada e DERIVADA das sessoes de estudo que
 * ja existem: a fase N e a N-esima sessao concluida com esforco de verdade, e
 * as estrelas saem da nota media dos blocos. Assim o jogo nao pode divergir do
 * estudo -- nao existe estrela que nao tenha sido uma nota.
 */

/**
 * O dia em que a jornada comeca a contar (dia do app, fuso de Brasilia).
 *
 * As sessoes de antes disso continuam valendo para XP, nivel e sequencia, mas
 * nao viram fases: a historia comeca do capitulo 1, em vez de abrir o jogo com
 * metade dela ja passada sem ter sido vista.
 */
export const JOURNEY_EPOCH = '2026-12-03';

/** Uma semana de estudo fecha um capitulo. E tambem quantas fases cabem num mapa. */
export const FASES_PER_CHAPTER = 7;

export const THREE_STARS = 85;
export const TWO_STARS = 65;

export interface JourneySession {
  /** Dia do app (YYYY-MM-DD) da sessao. */
  dayKey: string;
  completed: boolean;
  /** Notas dos blocos feitos. Bloco pulado nao tem nota e nao entra aqui. */
  scores: number[];
  xpEarned: number;
  /** Maior sequencia de acertos da sessao, contada no aparelho. */
  bestCombo?: number;
  /** Blocos fechados sem nota (pulados). */
  skipped?: number;
  /** Nota media dos blocos de cada idioma da historia (so blocos de um idioma). */
  langScores?: { en: number | null; es: number | null };
  /** Capitulos cuja prova foi vencida nesta sessao. */
  bossPassed?: number[];
  /** A sessao teve revanche e ela foi ganha. */
  revancheWon?: boolean;
  /** A escolha que o aluno fez na historia ao fim desta fase. */
  choice?: string;
  /** Quantos erros a sessao deixou guardados (o que a revanche e a volta cobram). */
  missCount?: number;
  /** Fases antigas (pelo dia) cuja volta foi vencida nesta sessao. */
  revisited?: string[];
}

/** Nota minima para vencer a prova do capitulo e a revanche. */
export const BOSS_PASS = 70;
export const REVANCHE_PASS = 80;
/** Nota minima da volta a uma fase antiga: e ela que doura as lembrancas. */
export const REVISIT_PASS = 80;

/** Diferenca de nota abaixo da qual o dia e empate entre as cidades. */
export const BET_TIE_MARGIN = 3;

export type City = 'en' | 'es';

export interface Fase {
  /** Posicao na jornada inteira, a partir de 0. */
  index: number;
  chapter: number;
  /** Posicao dentro do capitulo, de 0 a FASES_PER_CHAPTER - 1. */
  step: number;
  dayKey: string;
  stars: 1 | 2 | 3;
  score: number;
  xp: number;
  /** Maior sequencia de acertos da fase. */
  combo: number;
  skipped: number;
  /** Nota em cada cidade e quem levou o ponto do dia na aposta das guias. */
  points: { en: number | null; es: number | null };
  winner: City | 'tie' | null;
  revancheWon: boolean;
  choice: string | null;
  /** Erros guardados desta fase. */
  missCount: number;
  /** O aluno voltou a esta fase e venceu: as lembrancas dela ficam douradas. */
  revisited: boolean;
}

export interface Journey {
  fasesPerChapter: number;
  fases: Fase[];
  /** A proxima fase a jogar. */
  next: { index: number; chapter: number; step: number };
  /** A sessao de hoje ja virou fase: a proxima so abre amanha. */
  todayDone: boolean;
  totalStars: number;
  /** O placar da aposta: fases em que cada cidade foi melhor. */
  bet: { en: number; es: number };
  /** Capitulos com a prova vencida. */
  bossPassed: number[];
}

function winnerOf(points: { en: number | null; es: number | null }): City | 'tie' | null {
  if (points.en === null || points.es === null) return null;
  if (Math.abs(points.en - points.es) < BET_TIE_MARGIN) return 'tie';
  return points.en > points.es ? 'en' : 'es';
}

/** Estrelas de uma fase pela nota media. Fase feita sempre vale ao menos uma. */
export function starsFor(score: number): 1 | 2 | 3 {
  if (score >= THREE_STARS) return 3;
  if (score >= TWO_STARS) return 2;
  return 1;
}

export function buildJourney(sessions: JourneySession[], todayKey: string): Journey {
  const played = sessions
    // Sessao fechada com tudo pulado nao e fase: nao houve jogo.
    .filter((s) => s.dayKey >= JOURNEY_EPOCH && s.completed && s.scores.length > 0)
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey));

  // A volta e jogada num dia qualquer, depois: vale a de qualquer sessao.
  const revisited = new Set(sessions.flatMap((s) => s.revisited ?? []));

  const fases = played.map<Fase>((s, index) => {
    const score = Math.round(s.scores.reduce((sum, v) => sum + v, 0) / s.scores.length);
    return {
      index,
      chapter: Math.floor(index / FASES_PER_CHAPTER),
      step: index % FASES_PER_CHAPTER,
      dayKey: s.dayKey,
      stars: starsFor(score),
      score,
      xp: s.xpEarned,
      combo: s.bestCombo ?? 0,
      skipped: s.skipped ?? 0,
      points: s.langScores ?? { en: null, es: null },
      winner: winnerOf(s.langScores ?? { en: null, es: null }),
      revancheWon: s.revancheWon ?? false,
      choice: s.choice ?? null,
      missCount: s.missCount ?? 0,
      revisited: revisited.has(s.dayKey),
    };
  });

  const nextIndex = fases.length;
  return {
    fasesPerChapter: FASES_PER_CHAPTER,
    fases,
    next: {
      index: nextIndex,
      chapter: Math.floor(nextIndex / FASES_PER_CHAPTER),
      step: nextIndex % FASES_PER_CHAPTER,
    },
    todayDone: fases.some((f) => f.dayKey === todayKey),
    totalStars: fases.reduce((sum, f) => sum + f.stars, 0),
    bet: {
      en: fases.filter((f) => f.winner === 'en').length,
      es: fases.filter((f) => f.winner === 'es').length,
    },
    // A prova pode ser refeita num dia que nao virou fase: vale a de qualquer sessao.
    bossPassed: [...new Set(sessions.flatMap((s) => s.bossPassed ?? []))].sort((a, b) => a - b),
  };
}
