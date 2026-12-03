import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Character } from './Character';
import { freshStamps, isGold, markStampsSeen, useJourney } from './journey';
import { KeepsakeCard, keepsakesAt } from './keepsakes';
import { StampMark } from './StampMark';
import { equippedCover, isPostage, PostageStamp, RevisitButton, useRevisit } from './store';
import { chapterAt } from './story';

/**
 * O passaporte: tudo o que a viagem ja rendeu.
 *
 * Tres paginas numa rolagem: os vistos (um por capitulo), os carimbos (feitos
 * raros: sequencia, combo, semana cheia) e as lembrancas (um par por fase, um
 * objeto de cada cidade com a frase do dia). O que falta aparece em contorno,
 * com a contagem, para sempre haver um proximo a buscar.
 */
export function PassportPage() {
  const { data: journey, isLoading } = useJourney();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const revisit = useRevisit();

  // A prova pode ser refeita ate render o visto: entra como bloco avulso de hoje.
  const exam = useMutation({
    mutationFn: async (chapter: number) => {
      const { data } = await api.post('/study/practice', { languageCode: 'en', type: 'boss', chapter, minutes: 3 });
      return data as { id: string };
    },
    onSuccess: (activity) => {
      queryClient.invalidateQueries({ queryKey: ['session', 'today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/sessao?activity=${activity.id}`);
    },
  });

  // Abrir o passaporte e ver os carimbos: deixam de ser "novos".
  const fresh = journey ? freshStamps(journey.stamps) : [];
  const freshIds = new Set(fresh.map((s) => s.id));
  useEffect(() => {
    if (!journey) return;
    const timer = window.setTimeout(() => markStampsSeen(journey.stamps), 1500);
    return () => window.clearTimeout(timer);
  }, [journey]);

  if (isLoading || !journey) {
    return <div className="h-[60vh] animate-pulse rounded-lg bg-ink/10" />;
  }

  const per = journey.fasesPerChapter;
  const vistos = journey.stamps.filter((s) => s.group === 'visto');
  const especiais = journey.stamps.filter((s) => s.group === 'especial');
  const earned = journey.stamps.filter((s) => s.earned).length;
  const gold = journey.fases.filter(isGold).length * 2;
  const cover = equippedCover(journey.owned);
  const postage = journey.owned.filter(isPostage);

  // As fases do capitulo em curso entram todas: as que faltam, em contorno.
  const shownFases = (journey.next.chapter + 1) * per;
  const chapters = Array.from({ length: Math.ceil(shownFases / per) }, (_, c) => c).reverse();

  return (
    <div className="space-y-7">
      {/* ------------------------------------------------------------- capa */}
      <section className={`-mx-4 -mt-[calc(env(safe-area-inset-top)+1.5rem)] px-4 pb-5 pt-[calc(env(safe-area-inset-top)+1rem)] sm:mx-0 sm:mt-0 sm:rounded-lg ${cover.bg}`}>
        <Link to="/" className="press -ml-1 inline-flex items-center gap-1 text-sm font-bold text-latte">
          <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-180" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
          Mapa
        </Link>
        <div className="mt-2 flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-hand text-2xl font-bold leading-none text-honey">Portland e Valência</p>
            <h1 className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] text-white">Passaporte</h1>
            <dl className="mt-4 grid grid-cols-3 divide-x-2 divide-dashed divide-latte/30 rounded-lg border-2 border-latte/50">
              <Count value={earned} label="carimbos" />
              <Count value={journey.fases.length * 2} label="lembranças" />
              <Count value={gold} label="douradas" />
            </dl>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            {postage.length > 0 && (
              <div className="flex gap-1.5">
                {postage.map((id, i) => (
                  <PostageStamp key={id} id={id} className={i % 2 === 0 ? 'rotate-3' : '-rotate-2'} />
                ))}
              </div>
            )}
            <Character id="traveler" bust motion="idle" className="h-20" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ vistos */}
      <section className="space-y-2">
        <h2 className="section-title px-1">Vistos</h2>
        <div className="-m-2 grid grid-cols-2 gap-3 overflow-hidden p-2">
          {vistos.map((stamp, i) => {
            // Sete fases feitas e a prova ainda nao vencida: o visto esta a uma prova.
            const pending = !stamp.earned && stamp.progress?.value === stamp.progress?.max;
            return pending ? (
              <button
                key={stamp.id}
                type="button"
                disabled={exam.isPending}
                onClick={() => exam.mutate(i)}
                className="press flex min-h-[5.5rem] flex-col items-center justify-center rounded-md border-2 border-ink bg-honey px-2 py-3 text-center shadow-ink-sm"
              >
                <span className="font-display text-[13px] font-extrabold uppercase leading-tight text-eel">
                  {chapterAt(i).title}
                </span>
                <span className="mt-0.5 font-hand text-xl font-bold leading-none text-eel">
                  {exam.isPending ? 'abrindo…' : 'fazer a prova'}
                </span>
              </button>
            ) : (
              <StampMark
                key={stamp.id}
                stamp={stamp}
                title={chapterAt(i).title}
                animate={freshIds.has(stamp.id)}
                className="min-h-[5.5rem]"
              />
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------------------- carimbos */}
      <section className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="section-title">Carimbos</h2>
          <span className="font-hand text-xl font-bold text-wolf">
            {especiais.filter((s) => s.earned).length} de {especiais.length}
          </span>
        </div>
        <div className="-m-2 grid grid-cols-3 gap-3 overflow-hidden p-2">
          {especiais.map((stamp, i) => (
            <StampMark key={stamp.id} stamp={stamp} animate={freshIds.has(stamp.id)} delay={i * 60} />
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------- lembrancas */}
      <section className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="section-title">Lembranças</h2>
          <span className="font-hand text-xl font-bold text-wolf">três estrelas ou uma volta</span>
        </div>

        {chapters.map((c) => (
          <div key={c} className="space-y-3">
            <p className="px-1 font-hand text-2xl font-bold leading-none text-accent-dark">
              {c + 1}. {chapterAt(c).title}
            </p>
            {Array.from({ length: per }, (_, step) => c * per + step)
              .filter((index) => index < shownFases)
              .map((index) => {
                const fase = journey.fases[index];
                const [en, es] = keepsakesAt(index, per, fase?.choice);
                // A fase de hoje ainda nao e uma volta: so as de dias anteriores.
                const old = fase && !(journey.todayDone && index === journey.fases.length - 1);
                return (
                  <div key={index} className="space-y-2 px-1">
                    <div className="grid grid-cols-2 items-start gap-3">
                      <KeepsakeCard item={en} locked={!fase} gold={isGold(fase)} />
                      <KeepsakeCard item={es} locked={!fase} gold={isGold(fase)} />
                    </div>
                    {fase && old && !isGold(fase) && <RevisitButton dayKey={fase.dayKey} revisit={revisit} />}
                  </div>
                );
              })}
          </div>
        ))}
      </section>
    </div>
  );
}

function Count({ value, label }: { value: number; label: string }) {
  return (
    <div className="px-1 py-2 text-center">
      <dd className="font-display text-2xl font-extrabold leading-none text-white">{value}</dd>
      <dt className="mt-0.5 text-[10px] font-semibold leading-tight text-latte">{label}</dt>
    </div>
  );
}
