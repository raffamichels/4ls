import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardData } from '../../types';
import { Character } from './Character';
import { Fase, Journey, NODE_SPOTS } from './journey';
import { Postcard, Stars } from './Postcard';
import { SceneOverlay } from './SceneOverlay';
import { chapterAt, faseScene, hasSeen, Line, markSeen } from './story';

/**
 * Quantos mapas existem em `public/game/map-N.webp`. Todos tem as plataformas
 * nas mesmas posicoes (sao variacoes do primeiro), entao `NODE_SPOTS` vale
 * para todos; os capitulos alternam entre eles.
 */
const MAPS = 2;

/**
 * A tela inicial do jogo: o mapa da semana, com a fase de hoje esperando.
 *
 * O mapa mostra UM capitulo (sete fases, uma por dia). O que ja foi jogado
 * vira medalha com estrelas e guarda o postal; a fase de hoje tem o viajante
 * em cima e o botao de jogar; o resto espera. Nao ha nada aqui que o estudo
 * nao tenha produzido: as medalhas sao as sessoes concluidas.
 */
export function GameMap({
  data,
  journey,
  blocksLeft,
  blocksTotal,
  xpLeft,
  onPlay,
}: {
  data: DashboardData;
  journey: Journey;
  blocksLeft: number;
  blocksTotal: number;
  xpLeft: number;
  onPlay: () => void;
}) {
  const per = journey.fasesPerChapter;
  const [viewing, setViewing] = useState(journey.next.chapter);
  const [selected, setSelected] = useState<number | null>(null);
  const [scene, setScene] = useState<{ lines: Line[]; then?: () => void } | null>(null);

  const chapter = useMemo(() => chapterAt(viewing), [viewing]);
  const dayOver = data.session.completed || journey.todayDone;
  const started = blocksLeft < blocksTotal && !dayOver;

  /*
   * As cenas de capitulo tocam sozinhas, uma vez: o fim do capitulo que
   * acabou de fechar e a abertura do que comeca. Ficam em fila para o fim de
   * um nao atropelar o comeco do outro.
   */
  useEffect(() => {
    const current = journey.next.chapter;
    const queue: Array<{ id: string; lines: Line[] }> = [];
    if (current > 0 && journey.next.step === 0) {
      queue.push({ id: `ch-${current - 1}-outro`, lines: chapterAt(current - 1).outro });
    }
    queue.push({ id: `ch-${current}-intro`, lines: chapterAt(current).intro });

    const pending = queue.filter((s) => !hasSeen(s.id));
    if (pending.length === 0) return;

    const play = (i: number) => {
      const item = pending[i];
      if (!item) return setScene(null);
      setScene({
        lines: item.lines,
        then: () => {
          markSeen(item.id);
          play(i + 1);
        },
      });
    };
    play(0);
  }, [journey.next.chapter, journey.next.step]);

  function play() {
    const id = `fase-${journey.next.index}`;
    const story = chapterAt(journey.next.chapter).fases[journey.next.step];
    if (hasSeen(id) || started) return onPlay();
    setSelected(null);
    setScene({
      lines: faseScene(story),
      then: () => {
        markSeen(id);
        onPlay();
      },
    });
  }

  /*
   * O mapa e mais alto que a tela do celular. Ao abrir, a fase de hoje vai
   * para o meio da tela -- senao, no comeco do capitulo, ela ficaria la
   * embaixo, fora de vista.
   */
  const here = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (viewing !== journey.next.chapter) return;
    here.current?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
  }, [viewing, journey.next.chapter, journey.next.index]);

  const { progress } = data.xp;
  const selectedFase: Fase | undefined = selected !== null ? journey.fases[selected] : undefined;
  const selectedStory = selected !== null ? chapterAt(Math.floor(selected / per)).fases[selected % per] : null;

  return (
    <section className="-mx-4 -mt-[calc(env(safe-area-inset-top)+1.5rem)] sm:mx-0 sm:mt-0 sm:overflow-hidden sm:rounded-3xl">
      {/* ---------------------------------------------------------- HUD */}
      <div className="flex items-center gap-2.5 bg-espresso px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:pt-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-b-4 border-[#B98600] bg-honey font-display text-lg font-extrabold text-eel"
          title={`Nível ${progress.level} — ${progress.title}`}
          aria-label={`Nível ${progress.level}`}
        >
          {progress.level}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate font-display text-sm font-bold leading-none text-white">{progress.title}</p>
            <p className="shrink-0 text-[11px] font-bold leading-none text-latte">faltam {progress.xpRemaining} XP</p>
          </div>
          <div
            className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-espresso-3"
            role="progressbar"
            aria-label="Progresso do nível"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full origin-left animate-fill rounded-full bg-honey"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
        <HudCount label={`Sequência de ${data.streak.current} dias`} value={data.streak.current}>
          <path
            fill="#F26B21"
            d="M12 2c1 3.5 4.5 5.2 4.5 9.6 0 1.2-.4 2.3-1 3.1.2-1.4-.3-2.6-1.3-3.5-.3 2-1.7 2.7-2.6 4.1-.5.8-.6 1.6-.4 2.6A5.6 5.6 0 0 1 6.5 13c0-2 .9-3.4 2-4.6.3 1 .8 1.7 1.6 2.2C9.900 7.500 10.700 4.500 12 2z"
          />
        </HudCount>
        <HudCount label={`${journey.totalStars} estrelas`} value={journey.totalStars}>
          <path fill="#F9C22E" d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.500 9.500l6.600-.9z" />
        </HudCount>
      </div>

      {/* ---------------------------------------------------- capitulo */}
      <div className="flex items-center gap-1 bg-espresso-2 px-2 py-2">
        <ArrowButton label="Capítulo anterior" disabled={viewing === 0} onClick={() => setViewing((v) => v - 1)} flip />
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate font-display text-base font-bold leading-tight text-white">
            Capítulo {chapter.number} · {chapter.revisit ? 'De volta a: ' : ''}
            {chapter.title}
          </p>
          <p className="truncate text-xs font-semibold text-latte">{chapter.tagline}</p>
        </div>
        <ArrowButton
          label="Próximo capítulo"
          disabled={viewing >= journey.next.chapter}
          onClick={() => setViewing((v) => v + 1)}
        />
      </div>

      {/* --------------------------------------------------------- mapa */}
      <div className="relative mx-auto aspect-[768/1376] w-full max-w-md overflow-hidden bg-macaw-dark">
        <img
          src={`/game/map-${(viewing % MAPS) + 1}.webp`}
          alt=""
          aria-hidden
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover"
        />

        {/* As guias moram cada uma na sua metade do mapa. */}
        <Character id="maya" motion="idle" className="absolute bottom-[31%] left-[3%] h-[13%] [animation-delay:-1.1s]" />
        <Character id="lucia" motion="idle" className="absolute bottom-[55%] right-[3%] h-[13%] [animation-delay:-0.4s]" />

        {NODE_SPOTS.map((spot, step) => {
          const index = viewing * per + step;
          const fase = journey.fases[index];
          const isNext = index === journey.next.index;
          const story = chapter.fases[step];

          if (fase) {
            return (
              <Spot key={step} spot={spot}>
                <button
                  onClick={() => setSelected(index)}
                  aria-label={`Postal ${index + 1}: ${story.title}, ${fase.stars} de 3 estrelas`}
                  className="flex flex-col items-center gap-0.5 transition-transform active:scale-90"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-b-[5px] border-[#B98600] bg-honey font-display text-xl font-extrabold text-eel">
                    {index + 1}
                  </span>
                  <span className="rounded-full bg-espresso/85 px-1.5 py-0.5">
                    <Stars count={fase.stars} size="h-3 w-3" />
                  </span>
                </button>
              </Spot>
            );
          }

          if (isNext) {
            const side = spot.x < 55 ? 'left-full ml-1' : 'right-full mr-1';
            return (
              <Spot key={step} spot={spot} feet anchor={here}>
                <button
                  onClick={() => setSelected(index)}
                  aria-label={dayOver ? 'Próxima fase: abre amanhã' : `Jogar a fase ${index + 1}: ${story.title}`}
                  className="relative flex flex-col items-center"
                >
                  {!dayOver && (
                    <span className="absolute bottom-0 h-6 w-16 animate-beacon rounded-[50%] border-4 border-white" aria-hidden />
                  )}
                  <Character id="traveler" pose={dayOver ? 'cheer' : 'idle'} motion="idle" className="relative h-[5.25rem]" />
                  <span
                    className={`absolute top-2 whitespace-nowrap rounded-2xl border-b-4 px-3 py-1.5 font-display text-sm font-extrabold ${side} ${
                      dayOver ? 'border-black/20 bg-white text-wolf' : 'animate-pop border-[#B98600] bg-honey text-eel'
                    }`}
                  >
                    {dayOver ? 'Amanhã' : started ? 'Continuar' : 'Jogar'}
                  </span>
                </button>
              </Spot>
            );
          }

          return (
            <Spot key={step} spot={spot}>
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/70 bg-espresso/55 font-display text-sm font-bold text-white/90"
                aria-label={`Fase ${index + 1}: bloqueada`}
              >
                {index + 1}
              </span>
            </Spot>
          );
        })}
      </div>

      {/* -------------------------------------------------------- folha */}
      {selected !== null && selectedStory && (
        <Sheet onClose={() => setSelected(null)}>
          {selectedFase ? (
            <>
              <Postcard number={selected + 1} story={selectedStory} stars={selectedFase.stars} dayKey={selectedFase.dayKey} />
              <p className="mt-3 text-center text-sm text-wolf">
                Nota média {selectedFase.score} · +{selectedFase.xp} XP
              </p>
            </>
          ) : (
            <>
              <div className="flex items-end justify-between gap-2">
                <Character id="maya" bust motion="idle" className="h-20" />
                <div className="min-w-0 flex-1 pb-1 text-center">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-hare">Fase {selected + 1}</p>
                  <p className="font-display text-2xl font-extrabold leading-tight text-eel">{selectedStory.title}</p>
                </div>
                <Character id="lucia" bust motion="idle" className="h-20 [animation-delay:-0.9s]" />
              </div>

              {dayOver ? (
                <p className="mt-4 rounded-2xl bg-snow p-4 text-center text-sm text-wolf">
                  A fase de hoje já foi. Esta abre amanhã — a Maya e a Lucía te esperam.
                </p>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <Fact value={started ? `${blocksLeft}` : `${blocksTotal}`} label={started ? 'blocos restantes' : 'blocos'} />
                    <Fact value={`${data.session.plannedMinutes} min`} label="mais ou menos" />
                    <Fact value={`+${xpLeft}`} label="XP em jogo" />
                  </div>
                  <p className="mt-3 text-center text-sm text-wolf">
                    Inglês e espanhol, a mesma coisa nos dois. Quanto melhor a nota, mais estrelas no postal.
                  </p>
                  <button className="btn-play mt-4 w-full text-xl" onClick={play}>
                    {started ? 'Continuar' : 'Jogar'}
                  </button>
                </>
              )}
            </>
          )}
        </Sheet>
      )}

      {scene && (
        <SceneOverlay
          key={scene.lines[0]?.text}
          lines={scene.lines}
          onDone={() => (scene.then ? scene.then() : setScene(null))}
        />
      )}
    </section>
  );
}

/** Coloca algo sobre uma plataforma do mapa. `feet`: apoia a base, em vez do centro. */
function Spot({
  spot,
  feet = false,
  anchor,
  children,
}: {
  spot: { x: number; y: number };
  feet?: boolean;
  anchor?: React.Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  return (
    <div
      ref={anchor}
      className={`absolute z-10 -translate-x-1/2 ${feet ? '-translate-y-[92%]' : '-translate-y-1/2'}`}
      style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
    >
      {children}
    </div>
  );
}

function HudCount({ label, value, children }: { label: string; value: number; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-1" role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
        {children}
      </svg>
      <span className="font-display text-lg font-extrabold tabular-nums leading-none text-white">{value}</span>
    </div>
  );
}

function ArrowButton({ label, disabled, onClick, flip = false }: { label: string; disabled: boolean; onClick: () => void; flip?: boolean }) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="tap-target flex shrink-0 items-center justify-center rounded-xl text-white transition-transform active:scale-90 disabled:opacity-25"
    >
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${flip ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-snow px-1 py-2.5">
      <p className="font-display text-xl font-extrabold leading-none text-eel">{value}</p>
      <p className="mt-1 text-[11px] font-bold leading-tight text-hare">{label}</p>
    </div>
  );
}

/** Folha que sobe do pe da tela. Fecha no fundo escuro ou no botao. */
function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center" role="dialog" aria-modal="true">
      <button className="absolute inset-0 animate-fade bg-espresso/60" aria-label="Fechar" onClick={onClose} />
      <div className="relative w-full max-w-md animate-slide-up rounded-t-[1.75rem] bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3">
        <span className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-swan" aria-hidden />
        {children}
      </div>
    </div>
  );
}
