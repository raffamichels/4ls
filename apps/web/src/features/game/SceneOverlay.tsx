import { useEffect, useState } from 'react';
import { AudioButton } from '../../components/AudioButton';
import { Character, CharacterId, poseFor } from './Character';
import { Line, Speaker, SPEAKER } from './story';

const STAGE: Record<Speaker, { bg: string; character: CharacterId | null }> = {
  maya: { bg: 'bg-macaw-dark', character: 'maya' },
  lucia: { bg: 'bg-accent-dark', character: 'lucia' },
  you: { bg: 'bg-espresso', character: 'traveler' },
  narrator: { bg: 'bg-espresso', character: null },
};

/**
 * Uma cena da historia: fala por fala, em tela cheia.
 *
 * Maya fala ingles e Lucia fala espanhol, sempre. A traducao existe, mas fica
 * atras de um toque: ler a fala no idioma primeiro e o exercicio; a traducao e
 * a rede de seguranca. O fundo muda de cor com quem fala -- azul-petroleo e
 * Portland, laranja e Valencia -- para o idioma ter um lugar.
 */
export function SceneOverlay({ lines, onDone }: { lines: Line[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [translated, setTranslated] = useState(false);
  const line = lines[index];

  useEffect(() => {
    setTranslated(false);
  }, [index]);

  // Enquanto a cena esta na tela, a pagina de tras nao rola.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  if (!line) return null;

  const stage = STAGE[line.who];
  const speaker = SPEAKER[line.who];
  const last = index === lines.length - 1;
  const next = () => (last ? onDone() : setIndex((i) => i + 1));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="História"
      className={`fixed inset-0 z-50 flex flex-col transition-colors duration-500 ${stage.bg}`}
    >
      <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        {/* Onde a cena esta: um ponto por fala. */}
        <div className="flex gap-1.5" aria-hidden>
          {lines.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index ? 'w-6 bg-honey' : i < index ? 'w-1.5 bg-white/70' : 'w-1.5 bg-white/25'
              }`}
            />
          ))}
        </div>
        <button
          className="tap-target rounded-xl px-3 text-sm font-bold text-white/80 active:text-white"
          onClick={onDone}
        >
          Pular
        </button>
      </div>

      {/* O palco: o personagem ocupa o que sobra acima do balao. */}
      <div className="relative flex min-h-0 flex-1 items-end justify-center overflow-hidden px-6">
        {stage.character ? (
          <Character
            key={`${line.who}-${index}`}
            id={stage.character}
            pose={line.pose ?? poseFor(line.text)}
            motion="talk"
            className="max-h-full w-auto origin-bottom drop-shadow-[0_10px_0_rgba(0,0,0,0.18)]"
          />
        ) : (
          <p className="animate-rise self-center font-hand text-[2rem] font-bold leading-[1.15] text-white">
            {line.text}
          </p>
        )}
      </div>

      <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
        {stage.character && (
          <div key={index} className="relative animate-rise rounded-xl border-2 border-ink bg-paper p-4 shadow-ink">
            {/* O bico do balao, apontando para quem fala. */}
            <span className="absolute -top-[11px] left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-l-2 border-t-2 border-ink bg-paper" aria-hidden />
            <div className="relative flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-hand text-xl font-bold leading-none text-accent">
                  {speaker.name}
                  {speaker.city ? `, de ${speaker.city}` : ''}
                </p>
                <p lang={speaker.lang} className="mt-1.5 font-display text-[1.35rem] font-bold leading-[1.2] text-eel">
                  {line.text}
                </p>
                {line.pt &&
                  (translated ? (
                    <p className="mt-2 animate-fade border-t border-dashed border-ink/30 pt-2 text-[15px] text-wolf">{line.pt}</p>
                  ) : (
                    <button
                      className="mt-2 text-sm font-bold text-macaw-dark underline decoration-dashed decoration-2 underline-offset-4"
                      onClick={() => setTranslated(true)}
                    >
                      Ver tradução
                    </button>
                  ))}
              </div>
              {speaker.lang !== 'pt' && (
                <AudioButton text={line.text} languageCode={speaker.lang} size="sm" className="shrink-0" />
              )}
            </div>
          </div>
        )}

        <button className="btn-play mt-3 w-full" onClick={next}>
          {last ? 'Bora' : 'Continuar'}
        </button>
      </div>
    </div>
  );
}
