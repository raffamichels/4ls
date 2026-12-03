export type CharacterId = 'traveler' | 'maya' | 'lucia';
export type Pose = 'idle' | 'talk' | 'cheer' | 'think';

/**
 * Um personagem na tela.
 *
 * Cada personagem tem quatro poses (`public/game/<id>-<pose>.webp`), todas
 * geradas a partir da MESMA imagem aprovada como referencia -- e o que impede
 * o personagem de "trocar de cara" entre uma cena e outra. Pose nova so entra
 * do mesmo jeito: com a arte existente como referencia. O movimento (respirar,
 * pular ao falar) e CSS por cima da imagem.
 */
export function Character({
  id,
  pose = 'idle',
  bust = false,
  motion = 'idle',
  className = '',
}: {
  id: CharacterId;
  pose?: Pose;
  /** So da cintura para cima (sempre na pose parada): retrato pequeno. */
  bust?: boolean;
  motion?: 'idle' | 'talk' | 'none';
  className?: string;
}) {
  const anim = motion === 'idle' ? 'animate-bob' : motion === 'talk' ? 'animate-talk' : '';
  return (
    <img
      src={`/game/${id}-${bust ? 'bust' : pose}.webp`}
      alt=""
      aria-hidden
      draggable={false}
      className={`pointer-events-none select-none object-contain ${anim} ${className}`}
    />
  );
}

/**
 * A pose de uma fala, quando o roteiro nao escolhe: pergunta pensa, o resto
 * fala. Mantem as cenas variadas sem exigir marcacao linha a linha.
 */
export function poseFor(text: string): Pose {
  return /\?\s*$/.test(text.trim()) ? 'think' : 'talk';
}
