import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ProgressBar } from '../../components/ProgressBar';
import { languageTheme } from '../../lib/ui';
import { api } from '../../services/api';

interface LiveMonth {
  month: string;
  conversations: number;
  minutes: number;
  wordsPerMinute: number | null;
  score: number | null;
}

interface Evolution {
  masteredAt: number;
  languages: Array<{
    code: string;
    name: string;
    canDosTotal: number;
    canDosMastered: number;
    canDosLearning: number;
    live: LiveMonth[];
  }>;
  canDos: Array<{
    id: string;
    question: string;
    goal: string;
    level: string;
    languages: Array<{ code: string; mastery: number | null }>;
  }>;
}

/**
 * "Estou melhorando?" respondido com o que ele consegue FAZER.
 *
 * Fica no topo de Progresso, acima de horas e XP, de proposito: horas e XP
 * dizem quanto ele estudou, isto diz o que mudou nele -- e e isso que faz
 * continuar quando a novidade do app passa.
 */
export function EvolutionSection() {
  const { data } = useQuery<Evolution>({
    queryKey: ['analytics', 'evolution'],
    queryFn: async () => (await api.get('/analytics/evolution')).data,
  });

  if (!data) return null;

  return (
    <>
      <CanDoSection data={data} />
      <LiveSection data={data} />
    </>
  );
}

function CanDoSection({ data }: { data: Evolution }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="card space-y-3">
      <div>
        <h2 className="section-title">O que você já consegue dizer</h2>
        <p className="text-sm text-wolf">
          Situações reais que você monta sozinho, sem ajuda na tela.
        </p>
      </div>

      {data.languages.map((l) => {
        const theme = languageTheme(l.code);
        return (
          <div key={l.code} className="space-y-1.5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-eel">
                <span className={`mr-1 font-mono ${theme.text}`}>{theme.mark}</span>
                {l.name}
              </span>
              <span className="font-mono text-xs text-wolf">
                {l.canDosMastered} de {l.canDosTotal}
                {l.canDosLearning > 0 && <span className="text-hare"> · {l.canDosLearning} a caminho</span>}
              </span>
            </div>
            <ProgressBar value={l.canDosMastered} max={l.canDosTotal} size="sm" tone={theme.bg} />
          </div>
        );
      })}

      <button className="text-sm text-wolf underline" onClick={() => setOpen((v) => !v)}>
        {open ? 'Esconder a lista' : 'Ver a lista'}
      </button>

      {open && (
        <ul className="divide-y divide-swan">
          {data.canDos.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-eel">{c.question}</p>
                <p className="text-xs text-wolf">{c.goal}</p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {c.languages.map((x) => (
                  <MasteryMark key={x.code} code={x.code} mastery={x.mastery} masteredAt={data.masteredAt} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MasteryMark({ code, mastery, masteredAt }: { code: string; mastery: number | null; masteredAt: number }) {
  const theme = languageTheme(code);
  const state = mastery === null ? 'novo' : mastery >= masteredAt ? 'ok' : 'meio';
  const title =
    state === 'novo' ? 'ainda não visto' : state === 'ok' ? `dominado (${mastery})` : `a caminho (${mastery})`;

  return (
    <span
      title={`${code.toUpperCase()}: ${title}`}
      aria-label={`${code.toUpperCase()}: ${title}`}
      className={`flex h-6 w-8 items-center justify-center rounded-md font-mono text-[10px] font-semibold ${
        state === 'ok'
          ? `${theme.bg} text-white`
          : state === 'meio'
            ? `border ${theme.border} ${theme.text}`
            : 'border border-swan text-hare'
      }`}
    >
      {code.toUpperCase()}
    </span>
  );
}

/**
 * A conversa ao vivo mes a mes: a primeira contra a de agora.
 *
 * Mostra o primeiro mes e o atual lado a lado, em vez de um grafico: com
 * poucos meses de historico um grafico e quase vazio, e "18 -> 31 palavras por
 * minuto" le na hora.
 */
function LiveSection({ data }: { data: Evolution }) {
  const withLive = data.languages.filter((l) => l.live.length > 0);

  return (
    <section className="card space-y-3">
      <div>
        <h2 className="section-title">Sua fala, mês a mês</h2>
        <p className="text-sm text-wolf">Medida nas conversas ao vivo.</p>
      </div>

      {withLive.length === 0 ? (
        <p className="text-sm text-wolf">
          Ainda sem conversas ao vivo.{' '}
          <Link to="/conversa" className="text-eel underline">
            A primeira vira o ponto de partida
          </Link>{' '}
          — daqui a um mês, a comparação aparece aqui.
        </p>
      ) : (
        withLive.map((l) => {
          const first = l.live[0];
          const last = l.live[l.live.length - 1];
          const same = first.month === last.month;
          const theme = languageTheme(l.code);

          return (
            <div key={l.code} className="space-y-2">
              <p className="text-sm text-eel">
                <span className={`mr-1 font-mono ${theme.text}`}>{theme.mark}</span>
                {l.name}
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <Compare label="palavras/min" from={first.wordsPerMinute} to={last.wordsPerMinute} same={same} />
                <Compare label="nota" from={first.score} to={last.score} same={same} />
                <Compare label="min no mês" from={first.minutes} to={last.minutes} same={same} />
              </div>
              <p className="text-xs text-hare">
                {same
                  ? `${monthName(last.month)}: ${last.conversations} ${last.conversations === 1 ? 'conversa' : 'conversas'}. A comparação começa no mês que vem.`
                  : `${monthName(first.month)} → ${monthName(last.month)}`}
              </p>
            </div>
          );
        })
      )}
    </section>
  );
}

function Compare({ label, from, to, same }: { label: string; from: number | null; to: number | null; same: boolean }) {
  const delta = !same && from !== null && to !== null ? to - from : null;
  return (
    <div className="rounded-lg bg-snow px-2 py-2">
      <p className="font-mono text-lg font-semibold text-eel">
        {same || from === null ? (to ?? '–') : `${from}→${to ?? '–'}`}
      </p>
      <p className="text-[11px] text-wolf">{label}</p>
      {delta !== null && delta !== 0 && (
        <p className={`text-[11px] font-medium ${delta > 0 ? 'text-grass-dark' : 'text-cardinal-dark'}`}>
          {delta > 0 ? `+${delta}` : delta}
        </p>
      )}
    </div>
  );
}

function monthName(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
}
