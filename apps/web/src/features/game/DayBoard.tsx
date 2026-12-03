import { Link } from 'react-router-dom';
import { Character } from './Character';
import { Journey, Mission } from './journey';
import { MilesIcon } from './store';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/** A proxima marca de sequencia que rende carimbo. */
function nextStreakGoal(current: number): number | null {
  return [3, 7, 14, 30].find((n) => n > current) ?? null;
}

/**
 * O quadro do dia: o que as guias pediram hoje e como vai a semana.
 *
 * E o motivo para voltar. Os tres pedidos mudam todo dia, cada um na lingua de
 * quem pede; a faixa da semana mostra os dias ja carimbados e quanto falta para
 * a semana cheia; a sequencia diz a que distancia esta o proximo carimbo.
 */
export function DayBoard({ journey, streak }: { journey: Journey; streak: number }) {
  const done = journey.missions.filter((m) => m.done).length;
  const goal = nextStreakGoal(streak);
  const weekLeft = Math.max(0, journey.week.target - journey.week.done);

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="section-title">Pedidos de hoje</h2>
        <span className="font-hand text-xl font-bold text-wolf">
          {done} de {journey.missions.length}
        </span>
      </div>

      <div className="card animate-rise space-y-0 p-0 [animation-delay:160ms]">
        <ul className="divide-y-2 divide-dashed divide-ink/20">
          {journey.missions.map((mission) => (
            <MissionRow key={mission.id} mission={mission} />
          ))}
        </ul>

        <div className="border-t-2 border-ink bg-paper px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            {journey.week.days.map((day, i) => (
              <div key={day.dayKey} className="flex flex-col items-center gap-1">
                <span className={`text-[11px] font-bold ${day.today ? 'text-accent-dark' : 'text-hare'}`}>{WEEKDAYS[i]}</span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    day.done
                      ? '-rotate-6 border-[3px] border-double border-accent-dark text-accent-dark'
                      : day.dayOff
                        ? 'border-2 border-ink bg-bee-soft text-eel'
                        : day.today
                        ? 'border-2 border-ink bg-honey'
                        : 'border-2 border-dashed border-ink/30'
                  }`}
                  role="img"
                  aria-label={`${day.dayKey}: ${day.done ? 'fase feita' : day.dayOff ? 'dia de folga' : day.today ? 'hoje' : 'sem fase'}`}
                >
                  {day.done && (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                  {/* A lua: o dia que um dia de folga cobriu. */}
                  {!day.done && day.dayOff && (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
                    </svg>
                  )}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 font-hand text-[1.35rem] font-bold leading-tight text-eel">
            {weekLeft === 0
              ? 'Semana cheia. Carimbo garantido.'
              : `${weekLeft === 1 ? 'Falta 1 fase' : `Faltam ${weekLeft} fases`} para a semana cheia.`}
            {goal && streak > 0 && ` Sequência de ${streak}: o carimbo de ${goal} dias vem em ${goal - streak}.`}
            {journey.miles.daysOff > 0 &&
              ` ${journey.miles.daysOff === 1 ? '1 dia de folga guardado' : `${journey.miles.daysOff} dias de folga guardados`}.`}
          </p>
        </div>
      </div>

      <PassportLink journey={journey} />

      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/diario"
          className="press flex animate-rise flex-col rounded-lg border-2 border-ink bg-paper px-3 py-3 shadow-ink-sm [animation-delay:260ms]"
        >
          <span className="font-display text-lg font-extrabold leading-tight text-eel">Diário</span>
          <span className="font-hand text-xl font-bold leading-none text-accent-dark">
            {journey.fases.length === 0
              ? 'em branco'
              : journey.fases.length === 1
                ? '1 página'
                : `${journey.fases.length} páginas`}
          </span>
        </Link>
        <Link
          to="/loja"
          className="press flex animate-rise flex-col rounded-lg border-2 border-ink bg-bee-soft px-3 py-3 shadow-ink-sm [animation-delay:300ms]"
        >
          <span className="font-display text-lg font-extrabold leading-tight text-eel">Loja</span>
          <span className="flex items-center gap-1.5 font-hand text-xl font-bold leading-none text-bee-dark">
            <MilesIcon />
            {journey.miles.balance} milhas
          </span>
        </Link>
      </div>
    </section>
  );
}

function MissionRow({ mission }: { mission: Mission }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <Character id={mission.who} bust motion="none" className="h-11 w-11 shrink-0" />
      <div className="min-w-0 flex-1">
        <p
          lang={mission.who === 'maya' ? 'en' : 'es'}
          className={`text-[15px] font-bold leading-snug ${mission.done ? 'text-wolf line-through decoration-2' : 'text-eel'}`}
        >
          {mission.text}
        </p>
        <p className="text-xs text-wolf">{mission.pt}</p>
      </div>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          mission.done ? '-rotate-12 border-[3px] border-double border-grass-dark text-grass-dark' : 'border-2 border-dashed border-ink/30'
        }`}
        role="img"
        aria-label={mission.done ? 'Cumprido' : 'Em aberto'}
      >
        {mission.done && (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12l5 5 9-10" />
          </svg>
        )}
      </span>
    </li>
  );
}

/** A capa do passaporte, em miniatura, como atalho. */
function PassportLink({ journey }: { journey: Journey }) {
  const earned = journey.stamps.filter((s) => s.earned).length;
  return (
    <Link
      to="/passaporte"
      className="press flex animate-rise items-center gap-3 rounded-lg border-2 border-ink bg-ink px-4 py-3 shadow-ink [animation-delay:220ms]"
    >
      <span className="flex h-12 w-9 shrink-0 -rotate-3 flex-col items-center justify-center rounded-sm border-2 border-honey">
        <span className="h-3.5 w-3.5 rounded-full border-2 border-honey" aria-hidden />
        <span className="mt-1 h-0.5 w-4 bg-honey" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold leading-tight text-white">Passaporte</span>
        <span className="block font-hand text-xl font-bold leading-none text-honey">
          {earned} de {journey.stamps.length} carimbos, {journey.fases.length * 2} lembranças
        </span>
      </span>
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-honey" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}
