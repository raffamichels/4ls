import { useEffect, useMemo, useState } from 'react';
import { Character } from './Character';
import { useJourney } from './journey';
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
        <button className="btn-play w-full text-xl" onClick={onHome}>
          Voltar ao mapa
        </button>
      </div>
    </div>
  );
}
