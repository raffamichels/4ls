import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';

export interface Fase {
  index: number;
  chapter: number;
  step: number;
  dayKey: string;
  stars: 1 | 2 | 3;
  score: number;
  xp: number;
  /** Maior sequencia de acertos da fase. */
  combo: number;
  skipped: number;
  /** Nota em cada cidade e quem levou o ponto do dia na aposta. */
  points: { en: number | null; es: number | null };
  winner: 'en' | 'es' | 'tie' | null;
  revancheWon: boolean;
  /** O lado escolhido na historia ao fim da fase (`maya` ou `lucia`). */
  choice: string | null;
  /** Erros guardados desta fase. */
  missCount: number;
  /** Voltou a esta fase e venceu: as lembrancas dela ficam douradas. */
  revisited: boolean;
}

/** Lembrancas douradas: tres estrelas no dia, ou uma volta vencida depois. */
export function isGold(fase: Fase | undefined): boolean {
  return !!fase && (fase.stars === 3 || fase.revisited);
}

export interface Mission {
  id: string;
  who: 'maya' | 'lucia';
  /** O pedido, na lingua da guia. */
  text: string;
  pt: string;
  done: boolean;
}

export interface Stamp {
  id: string;
  group: 'visto' | 'especial';
  title: string;
  detail: string;
  earned: boolean;
  progress?: { value: number; max: number };
}

export interface WeekDay {
  dayKey: string;
  done: boolean;
  today: boolean;
  /** Dia faltado coberto por um dia de folga da loja. */
  dayOff: boolean;
}

export interface Journey {
  fasesPerChapter: number;
  fases: Fase[];
  next: { index: number; chapter: number; step: number };
  todayDone: boolean;
  totalStars: number;
  /** O placar da aposta: fases em que cada cidade foi melhor. */
  bet: { en: number; es: number };
  /** Capitulos com a prova vencida. */
  bossPassed: number[];
  /** Os tres pedidos das guias para hoje. */
  missions: Mission[];
  week: { days: WeekDay[]; done: number; target: number };
  stamps: Stamp[];
  missionsDone: number;
  bestCombo: number;
  /** A moeda da loja: saldo, o que a fase de hoje rendeu e as folgas guardadas. */
  miles: { balance: number; today: number; daysOff: number };
  /** Itens permanentes da loja que ja sao do viajante (capas, selos). */
  owned: string[];
}

/* ------------------------------------------------------- carimbos ja vistos */

const SEEN_STAMPS = 'postcards.stamps';

function seenStamps(): Set<string> | null {
  try {
    const raw = localStorage.getItem(SEEN_STAMPS);
    return raw ? new Set(JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

/**
 * Carimbos ganhos que este aparelho ainda nao mostrou.
 *
 * Na primeira vez nao ha lista: tudo o que ja estava ganho entra como visto,
 * senao o passaporte abriria comemorando conquistas de meses atras.
 */
export function freshStamps(stamps: Stamp[]): Stamp[] {
  const earned = stamps.filter((s) => s.earned);
  const seen = seenStamps();
  if (!seen) {
    markStampsSeen(stamps);
    return [];
  }
  return earned.filter((s) => !seen.has(s.id));
}

export function markStampsSeen(stamps: Stamp[]) {
  try {
    const all = seenStamps() ?? new Set<string>();
    stamps.filter((s) => s.earned).forEach((s) => all.add(s.id));
    localStorage.setItem(SEEN_STAMPS, JSON.stringify([...all]));
  } catch {
    // Sem armazenamento, o carimbo so aparece como novo outra vez.
  }
}

export const JOURNEY_KEY = ['game', 'journey'] as const;

export function useJourney() {
  return useQuery<Journey>({
    queryKey: JOURNEY_KEY,
    queryFn: async () => (await api.get('/game/journey')).data,
  });
}

/**
 * Onde ficam as sete plataformas no desenho do mapa, em % da imagem
 * (`public/game/map-1.webp`, 768x1376), de baixo para cima.
 *
 * Sao medidas da arte, nao escolhas de layout: trocar a imagem do mapa pede
 * medir de novo.
 */
export const NODE_SPOTS: Array<{ x: number; y: number }> = [
  { x: 50.5, y: 90.3 },
  { x: 69.0, y: 76.1 },
  { x: 62.9, y: 63.7 },
  { x: 47.7, y: 50.9 },
  { x: 63.4, y: 38.3 },
  { x: 37.1, y: 25.2 },
  { x: 50.8, y: 11.3 },
];

export function formatDay(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}
