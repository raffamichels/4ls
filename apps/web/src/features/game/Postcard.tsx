import { AudioButton } from '../../components/AudioButton';
import { formatDay } from './journey';
import { FaseStory } from './story';

export function Stars({ count, size = 'h-5 w-5', animate = false }: { count: number; size?: string; animate?: boolean }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${count} de 3 estrelas`}>
      {[1, 2, 3].map((n) => (
        <svg
          key={n}
          viewBox="0 0 24 24"
          className={`${size} ${n <= count ? 'text-honey' : 'text-black/15'} ${animate && n <= count ? 'animate-star' : ''}`}
          style={animate ? { animationDelay: `${300 + n * 260}ms` } : undefined}
          aria-hidden
        >
          <path
            fill="currentColor"
            stroke={n <= count ? '#B98600' : 'transparent'}
            strokeWidth="1.5"
            strokeLinejoin="round"
            d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"
          />
        </svg>
      ))}
    </span>
  );
}

/**
 * O postal de uma fase: a frase do dia, nos dois idiomas, com o carimbo.
 *
 * E a recompensa que da nome ao jogo. As estrelas ficam no selo e a data no
 * carimbo, como num postal de verdade; a frase e o que ele "escreveu" naquele
 * dia. Tocar no alto-falante ouve cada versao.
 */
export function Postcard({
  number,
  story,
  stars,
  dayKey,
  className = '',
}: {
  number: number;
  story: FaseStory;
  stars: number;
  dayKey?: string;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 border-swan bg-[#FFFBF0] shadow-[0_6px_0_rgba(27,42,73,0.12)] ${className}`}
    >
      {/* A borda listrada de correio aereo, nas cores das duas cidades. */}
      <div
        className="h-2.5"
        style={{
          background:
            'repeating-linear-gradient(135deg, #1F7A80 0 14px, #FFFBF0 14px 22px, #D9531C 22px 36px, #FFFBF0 36px 44px)',
        }}
        aria-hidden
      />
      <div className="flex gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-hare">Postal {number}</p>
          <p className="font-display text-lg font-bold leading-tight text-eel">{story.title}</p>

          <div className="mt-3 space-y-2">
            <PhraseRow city="Portland" tone="text-macaw-dark" lang="en" text={story.phrase.en} />
            <PhraseRow city="Valência" tone="text-accent-dark" lang="es" text={story.phrase.es} />
          </div>
          <p className="mt-2 text-xs text-hare">{story.phrase.pt}</p>
        </div>

        <div className="flex w-[4.5rem] shrink-0 flex-col items-center gap-2">
          {/* O selo. */}
          <div className="flex h-[4.75rem] w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-honey bg-bee-soft">
            <Stars count={stars} size="h-4 w-4" />
            <span className="font-display text-xs font-bold text-bee-dark">{stars}/3</span>
          </div>
          {dayKey && (
            <div className="flex h-12 w-12 -rotate-12 items-center justify-center rounded-full border-2 border-macaw/60 text-center text-[10px] font-extrabold uppercase leading-tight text-macaw/80">
              {formatDay(dayKey)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PhraseRow({ city, tone, lang, text }: { city: string; tone: string; lang: 'en' | 'es'; text: string }) {
  return (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1">
        <p className={`text-[10px] font-extrabold uppercase tracking-wide ${tone}`}>{city}</p>
        <p lang={lang} className="text-[15px] font-bold leading-snug text-eel">
          {text}
        </p>
      </div>
      <AudioButton text={text} languageCode={lang} size="sm" className="shrink-0" />
    </div>
  );
}
