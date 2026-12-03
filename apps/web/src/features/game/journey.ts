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
}

export interface Journey {
  fasesPerChapter: number;
  fases: Fase[];
  next: { index: number; chapter: number; step: number };
  todayDone: boolean;
  totalStars: number;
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
