import { Stamp } from './journey';

/** As tintas de carimbo. A cor sai do id, para o mesmo carimbo ter sempre a mesma. */
const INKS = [
  'border-macaw-dark text-macaw-dark',
  'border-accent-dark text-accent-dark',
  'border-humpback-dark text-humpback-dark',
  'border-grass-dark text-grass-dark',
];

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Um carimbo do passaporte.
 *
 * Ganho: tinta colorida, torto, com borda dupla. Ainda nao: so o contorno
 * tracejado e quanto falta, porque alvo a vista puxa mais que surpresa.
 * `visto` e retangular (o adesivo de um capitulo); o resto e redondo.
 */
export function StampMark({
  stamp,
  title,
  animate = false,
  delay = 0,
  className = '',
}: {
  stamp: Stamp;
  /** Troca o titulo (o visto usa o nome do capitulo, que so a tela conhece). */
  title?: string;
  animate?: boolean;
  delay?: number;
  className?: string;
}) {
  const h = hash(stamp.id);
  const tilt = `${(h % 17) - 8}deg`;
  const label = title ?? stamp.title;
  const round = stamp.group !== 'visto';
  const shape = round ? 'aspect-square rounded-full' : 'rounded-md';

  if (!stamp.earned) {
    return (
      <div
        className={`flex flex-col items-center justify-center border-2 border-dashed border-ink/30 px-2 py-3 text-center ${shape} ${className}`}
        title={stamp.detail}
      >
        <p className="font-display text-[13px] font-extrabold uppercase leading-tight text-ink/45">{label}</p>
        {stamp.progress && (
          <p className="mt-0.5 font-hand text-lg font-bold leading-none text-hare">
            {stamp.progress.value} de {stamp.progress.max}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center border-[3px] border-double px-2 py-3 text-center ${INKS[h % INKS.length]} ${shape} ${
        animate ? 'animate-stamp' : ''
      } ${className}`}
      style={{ ['--tilt' as string]: tilt, transform: animate ? undefined : `rotate(${tilt})`, animationDelay: `${delay}ms` }}
      title={stamp.detail}
      role="img"
      aria-label={`Carimbo: ${label}. ${stamp.detail}`}
    >
      <p className="font-display text-[13px] font-extrabold uppercase leading-tight tracking-[0.04em]">{label}</p>
      <p className="mt-0.5 text-[10px] font-bold leading-tight opacity-80">{stamp.detail}</p>
    </div>
  );
}
