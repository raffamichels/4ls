import { useState } from 'react';
import { SessionScene } from '../../types';
import { Character } from './Character';

/** O que cada bloco e DENTRO da historia. `guide` e quem esta com o viajante. */
const IN_STORY: Record<string, (guide: string) => string> = {
  review: () => 'Seu caderno de viagem',
  vocabulary: () => 'Palavras deste lugar',
  structure: () => 'Como montar a frase',
  contrast: () => 'A mesma coisa nas duas cidades',
  compare: () => 'De memória, nas duas cidades',
  listening: (guide) => `Ouça a ${guide}`,
  dictation: (guide) => `Anote o que a ${guide} diz`,
  speaking: (guide) => `Sua vez de falar com a ${guide}`,
  shadowing: (guide) => `Repita com a ${guide}`,
  reading: () => 'Leia com calma',
  grammar: () => 'Treino rápido',
  traps: () => 'Onde o português engana',
  production: () => 'Escreva para as duas',
  revanche: () => 'Revanche de ontem',
  boss: () => 'A prova do capítulo',
  revisit: () => 'De volta a uma fase antiga',
};

/**
 * O cabecalho do exercicio, dentro da cena da fase.
 *
 * Diz onde o viajante esta e com quem, e o que o bloco e naquela situacao. Em
 * bloco de um idioma aparece a guia daquela cidade; nos que atravessam os dois
 * idiomas aparecem as duas e a situacao comum.
 */
export function SceneBanner({
  scene,
  type,
  languageCode,
  crossLanguage,
  fallbackLabel,
  meta,
}: {
  scene: SessionScene;
  type: string;
  languageCode: string;
  crossLanguage: boolean;
  /** O nome do bloco fora da historia, para tipo sem rotulo proprio. */
  fallbackLabel: string;
  /** "bloco 2 de 5, 2 min". */
  meta: string;
}) {
  const side = languageCode === 'es' ? scene.es : scene.en;
  const single = !crossLanguage;
  const label = (IN_STORY[type] ?? (() => fallbackLabel))(side.guide);

  // Cenario que ainda nao foi desenhado (ou nao carregou) some sem deixar
  // buraco: o cabecalho cai no balao simples.
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  const sides = crossLanguage ? (['en', 'es'] as const) : ([languageCode === 'es' ? 'es' : 'en'] as const);
  const art = sides.filter((code) => !missing[`${scene.key}-${code}`]);
  const illustrated = art.length === sides.length;

  const guides = (
    <>
      {(crossLanguage || languageCode !== 'es') && (
        <Character id="maya" bust motion="none" className="h-[4.5rem] w-auto" />
      )}
      {(crossLanguage || languageCode === 'es') && (
        <Character id="lucia" bust motion="none" className={`h-[4.5rem] w-auto ${crossLanguage ? '-ml-4' : ''}`} />
      )}
    </>
  );
  const place = single ? `${side.city}, ${side.place}` : 'Portland e Valência';
  const situation = single ? side.situation : scene.shared;

  return (
    <header className="animate-rise">
      {illustrated ? (
        <>
          {/* O lugar, desenhado; nos blocos dos dois idiomas, as duas cidades lado a lado. */}
          <div className="relative overflow-hidden rounded-lg border-2 border-ink shadow-ink-sm">
            <div className="flex h-36">
              {sides.map((code) => (
                <img
                  key={code}
                  src={`/game/scenes/${scene.key}-${code}.webp`}
                  alt=""
                  draggable={false}
                  onError={() => setMissing((m) => ({ ...m, [`${scene.key}-${code}`]: true }))}
                  className={`h-full min-w-0 flex-1 object-cover ${code === 'es' && crossLanguage ? 'border-l-2 border-ink' : ''}`}
                />
              ))}
            </div>
            <div className="absolute bottom-0 left-2 flex items-end">{guides}</div>
            <p className="absolute right-2 top-2 max-w-[70%] -rotate-1 rounded border-2 border-ink bg-paper px-2 py-0.5 font-hand text-[1.2rem] font-bold leading-tight text-macaw-dark">
              {place}
            </p>
          </div>
          <p className="mt-2 text-[13px] leading-snug text-wolf">{situation}</p>
        </>
      ) : (
        <div className="flex items-end gap-2">
          <div className="flex shrink-0 items-end">{guides}</div>

          {/* O balao: o lugar em letra de mao, a situacao em texto corrido. */}
          <div className="relative mb-2 min-w-0 flex-1 rounded-lg border-2 border-ink bg-paper px-3 py-2 shadow-ink-sm">
            <span
              className="absolute -left-[7px] bottom-3 h-3 w-3 rotate-45 border-b-2 border-l-2 border-ink bg-paper"
              aria-hidden
            />
            <p className="font-hand text-[1.3rem] font-bold leading-none text-macaw-dark">{place}</p>
            <p className="mt-1 text-[13px] leading-snug text-wolf">{situation}</p>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-baseline justify-between gap-3 border-b-2 border-dashed border-ink/25 pb-2">
        <h1 className="min-w-0 font-display text-xl font-extrabold leading-tight text-eel">{label}</h1>
        <span className="shrink-0 text-xs font-bold text-hare">{meta}</span>
      </div>
    </header>
  );
}
