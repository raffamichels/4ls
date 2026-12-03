import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../services/api';
import { choiceAt, isSide, Side } from './choices';
import { Character } from './Character';
import { freshStamps, JOURNEY_KEY, markStampsSeen, useJourney } from './journey';
import { MilesIcon } from './store';
import { KeepsakeCard, keepsakesAt } from './keepsakes';
import { StampMark } from './StampMark';
import { Postcard, Stars } from './Postcard';
import { chapterAt } from './story';

/**
 * Conta de 0 ate `target` com desaceleracao no fim.
 *
 * Um "+110" parado le como extrato; o mesmo numero chegando la le como ganho.
 * Quem pediu menos movimento recebe o valor final direto.
 */
function useCountUp(target: number, delay = 900, duration = 1000): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target <= 0) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, delay, duration]);

  return value;
}

const CONFETTI_COLORS = ['#F9C22E', '#D9531C', '#1F7A80', '#FFFFFF', '#3E8E5A'];

/** Papel picado caindo uma vez. Puramente decorativo: some para leitor de tela. */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: Math.random() * 100,
        dx: `${(Math.random() - 0.5) * 160}px`,
        rot: `${(Math.random() - 0.5) * 1080}deg`,
        delay: Math.random() * 500,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        wide: i % 3 === 0,
      })),
    [],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`absolute -top-4 animate-confetti rounded-sm ${p.wide ? 'h-2 w-4' : 'h-3 w-2'}`}
          style={{
            left: `${p.left}%`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}ms`,
            ['--dx' as string]: p.dx,
            ['--rot' as string]: p.rot,
          }}
        />
      ))}
    </div>
  );
}

const CHEER: Record<number, { maya: string; lucia: string }> = {
  3: { maya: 'Three stars! Perfect.', lucia: '¡Tres estrellas! ¡Qué bien!' },
  2: { maya: 'Nice work today.', lucia: '¡Muy bien! Casi perfecto.' },
  1: { maya: 'You showed up. That counts.', lucia: 'Poco a poco. Mañana, mejor.' },
};

/**
 * O fim da fase: estrelas, o postal novo e o XP.
 *
 * As estrelas e o postal vem da jornada (a sessao que acabou de fechar e a
 * ultima fase dela), entao esta tela espera a jornada atualizar antes de
 * mostrar -- estrela inventada no cliente poderia nao bater com a do mapa.
 * Sessao fechada sem nenhum bloco feito nao vira fase: ai nao ha postal, e a
 * tela diz isso em vez de comemorar.
 */
export function Victory({ xp, achievements, onHome }: { xp: number; achievements: string[]; onHome: () => void }) {
  const journey = useJourney();
  const shown = useCountUp(xp);
  const queryClient = useQueryClient();
  const choiceRef = useRef<HTMLElement>(null);

  // A escolha da historia fica gravada na fase: muda a lembranca e a cena de amanha.
  const choose = useMutation({
    mutationFn: async (input: { dayKey: string; option: Side }) =>
      (await api.post('/game/choice', input)).data,
    onSettled: () => queryClient.invalidateQueries({ queryKey: JOURNEY_KEY }),
  });

  const fase = journey.data?.todayDone ? journey.data.fases[journey.data.fases.length - 1] : undefined;
  const waiting = !journey.isFetchedAfterMount && !fase;

  if (waiting) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-espresso">
        <p className="animate-fade font-display text-xl font-bold text-white">Contando as estrelas…</p>
      </div>
    );
  }

  if (!fase) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-espresso px-6 text-center">
        <h1 className="font-display text-3xl font-extrabold text-white">Dia fechado</h1>
        <p className="text-sm text-latte">
          Nenhum bloco feito, então hoje não teve postal. A fase fica para amanhã.
        </p>
        <button className="btn-play w-full max-w-xs" onClick={onHome}>
          Voltar ao mapa
        </button>
      </div>
    );
  }

  const story = chapterAt(fase.chapter).fases[fase.step];
  const cheer = CHEER[fase.stars];
  const board = journey.data!;
  const decision = choiceAt(fase.index, board.fasesPerChapter);
  const chosen: Side | null = isSide(fase.choice) ? fase.choice : (choose.variables?.option ?? null);
  const [keepEn, keepEs] = keepsakesAt(fase.index, board.fasesPerChapter, chosen);
  const point =
    fase.winner === 'en'
      ? { text: 'Ponto para Portland', tone: 'bg-macaw' }
      : fase.winner === 'es'
        ? { text: 'Ponto para Valência', tone: 'bg-accent' }
        : fase.winner === 'tie'
          ? { text: 'Empate na aposta', tone: 'bg-espresso-3' }
          : null;
  const fresh = freshStamps(board.stamps);
  const leave = () => {
    markStampsSeen(board.stamps);
    onHome();
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-espresso">
      <Confetti />

      <div className="relative z-20 mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
        <p className="animate-fade font-hand text-2xl font-bold leading-none text-honey">fase {fase.index + 1}</p>
        <h1 className="animate-pop font-display text-[2.75rem] font-extrabold leading-[0.95] tracking-[-0.03em] text-white">
          Feito!
        </h1>

        <div className="mt-3 flex items-center justify-between gap-3">
          <Stars count={fase.stars} size="h-12 w-12" animate />
        <p
          className={`font-display text-3xl font-extrabold tabular-nums text-honey ${shown === xp ? 'animate-glow' : ''}`}
          aria-label={`Mais ${xp} XP`}
        >
          +{shown} XP
        </p>
        </div>
        {board.miles.today > 0 && (
          <p className="mt-1 flex animate-fade items-center justify-end gap-1.5 font-hand text-xl font-bold leading-none text-latte [animation-delay:1600ms]">
            <MilesIcon />
            +{board.miles.today} milhas para a loja
          </p>
        )}

        <div className="mt-5 [animation-delay:1300ms] animate-postcard">
          <Postcard number={fase.index + 1} story={story} stars={fase.stars} dayKey={fase.dayKey} />
        </div>

        {/* As duas comemoram, cada uma na sua lingua. */}
        <div className="mt-5 flex items-end justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <p lang="en" className="rounded-lg rounded-bl-none border-2 border-ink bg-paper px-3 py-1.5 text-[15px] font-bold text-eel">
              {cheer.maya}
            </p>
            <Character id="maya" pose={fase.stars === 3 ? 'cheer' : 'talk'} motion="idle" className="mt-1 h-36" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-end">
            <p lang="es" className="rounded-lg rounded-br-none border-2 border-ink bg-paper px-3 py-1.5 text-[15px] font-bold text-eel">
              {cheer.lucia}
            </p>
            <Character id="lucia" pose={fase.stars === 3 ? 'cheer' : 'talk'} motion="idle" className="mt-1 h-36 [animation-delay:-0.9s]" />
          </div>
        </div>

        {point && (
          <div className="mt-5 flex items-center justify-between gap-3 border-t-2 border-dashed border-latte/40 pt-4">
            <p className={`-rotate-1 rounded-md border-2 border-ink px-2.5 py-1 font-display text-base font-extrabold text-white ${point.tone}`}>
              {point.text}
            </p>
            <p className="font-hand text-xl font-bold leading-none text-latte">
              inglês {fase.points.en}, espanhol {fase.points.es}
            </p>
          </div>
        )}

        {decision && (
          <section ref={choiceRef} className="mt-6 scroll-mt-6 border-t-2 border-dashed border-latte/40 pt-4">
            <p className="font-hand text-2xl font-bold leading-none text-honey">você decide</p>
            <p className="mt-1 font-display text-xl font-extrabold leading-tight text-white">{decision.prompt}</p>
            {chosen ? (
              <p className="mt-2 text-sm text-latte">
                Você escolheu: <span className="font-bold text-white">{decision[chosen].label.toLowerCase()}</span>. A
                lembrança de hoje mudou, e amanhã as duas comentam.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {(['maya', 'lucia'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    disabled={choose.isPending}
                    onClick={() => choose.mutate({ dayKey: fase.dayKey, option: side })}
                    className="press flex flex-col items-center gap-1 rounded-lg border-2 border-ink bg-paper px-2 pb-3 pt-2 text-center shadow-ink-sm"
                  >
                    <Character id={side} bust motion="none" className="h-14" />
                    <span className="text-[15px] font-bold leading-snug text-eel">{decision[side].label}</span>
                  </button>
                ))}
              </div>
            )}
            {choose.isError && <p className="mt-2 text-sm text-honey">Não deu para gravar a escolha. Tente de novo.</p>}
          </section>
        )}

        {/* ------------------------------------------------ o que a fase rendeu */}
        <section className="mt-6 border-t-2 border-dashed border-latte/40 pt-4">
          <div className="flex items-baseline justify-between">
            <p className="font-hand text-2xl font-bold leading-none text-honey">lembranças de hoje</p>
            {fase.combo >= 2 && (
              <p className="-rotate-2 rounded-md bg-honey px-2 py-0.5 font-display text-sm font-extrabold text-eel">
                maior combo x{fase.combo}
              </p>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 items-start gap-3">
            <KeepsakeCard item={keepEn} gold={fase.stars === 3} className="animate-postcard [animation-delay:1700ms]" />
            <KeepsakeCard item={keepEs} gold={fase.stars === 3} className="animate-postcard [animation-delay:1900ms]" />
          </div>
        </section>

        <section className="mt-6 border-t-2 border-dashed border-latte/40 pt-4">
          <p className="font-hand text-2xl font-bold leading-none text-honey">pedidos das guias</p>
          <ul className="mt-2 space-y-1.5">
            {board.missions.map((mission, i) => (
              <li key={mission.id} className="flex items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    mission.done
                      ? 'animate-stamp border-[3px] border-double border-honey text-honey'
                      : 'border-2 border-dashed border-latte/40'
                  }`}
                  style={{ animationDelay: `${2100 + i * 220}ms` }}
                  aria-hidden
                >
                  {mission.done && (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    lang={mission.who === 'maya' ? 'en' : 'es'}
                    className={`block text-[15px] font-bold leading-snug ${mission.done ? 'text-white' : 'text-latte'}`}
                  >
                    {mission.text}
                  </span>
                  <span className="block text-xs text-latte">
                    {mission.pt} {mission.done ? '' : '(ficou para a próxima)'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {fresh.length > 0 && (
          <section className="mt-6 border-t-2 border-dashed border-latte/40 pt-4">
            <p className="font-hand text-2xl font-bold leading-none text-honey">
              {fresh.length === 1 ? 'carimbo novo no passaporte' : 'carimbos novos no passaporte'}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-3 overflow-hidden rounded-lg border-2 border-ink bg-paper p-3">
              {fresh.map((stamp, i) => (
                <StampMark
                  key={stamp.id}
                  stamp={stamp}
                  title={stamp.group === 'visto' ? chapterAt(Number(stamp.id.split('-')[1])).title : undefined}
                  animate
                  delay={2600 + i * 240}
                />
              ))}
            </div>
          </section>
        )}

        {achievements.length > 0 && (
          <div className="mt-4 border-t-2 border-dashed border-latte/40 pt-3">
            <p className="font-hand text-xl font-bold leading-none text-honey">conquista nova</p>
            <ul className="mt-1 space-y-0.5">
              {achievements.map((name) => (
                <li key={name} className="font-display text-base font-bold text-white">
                  {name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 z-20 mx-auto w-full max-w-md bg-espresso px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3">
        {/* Fase com escolha: a historia espera a decisao antes de voltar ao mapa. */}
        {decision && !chosen ? (
          <button
            className="btn-play w-full text-xl"
            onClick={() => choiceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          >
            Falta você decidir
          </button>
        ) : (
          <button className="btn-play w-full text-xl" onClick={leave}>
            Voltar ao mapa
          </button>
        )}
      </div>
    </div>
  );
}
