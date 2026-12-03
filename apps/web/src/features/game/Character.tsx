export type CharacterId = 'traveler' | 'maya' | 'lucia';

/**
 * Um personagem na tela.
 *
 * A imagem e SEMPRE a mesma arte aprovada (`public/game/<id>.webp`); o que
 * muda entre parado e falando e so o movimento, feito em CSS. E isso que
 * garante que o personagem nunca "troca de cara" entre uma cena e outra.
 */
export function Character({
  id,
  bust = false,
  motion = 'idle',
  className = '',
}: {
  id: CharacterId;
  /** So da cintura para cima: para retrato e para o marcador do mapa. */
  bust?: boolean;
  motion?: 'idle' | 'talk' | 'none';
  className?: string;
}) {
  const anim = motion === 'idle' ? 'animate-bob' : motion === 'talk' ? 'animate-talk' : '';
  return (
    <img
      src={`/game/${id}${bust ? '-bust' : ''}.webp`}
      alt=""
      aria-hidden
      draggable={false}
      className={`pointer-events-none select-none object-contain ${anim} ${className}`}
    />
  );
}
