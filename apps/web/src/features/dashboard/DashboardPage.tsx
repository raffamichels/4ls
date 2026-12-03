import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ProgressBar } from '../../components/ProgressBar';
import { activityTheme, languageTheme, scoreTone, SKILL_LABEL } from '../../lib/ui';
import { api } from '../../services/api';
import { DashboardData, DashboardLanguage, SessionActivity } from '../../types';
import { Album } from '../game/Album';
import { DayBoard } from '../game/DayBoard';
import { GameMap } from '../game/GameMap';
import { useJourney } from '../game/journey';
import { BossCard } from './BossCard';
import { GoalCard } from './GoalCard';
import { PracticePicker } from './PracticePicker';
import { ReminderRow } from './ReminderRow';

/**
 * Peso de cada tipo de bloco -- a mesma tabela do backend (`xp.rules.ts`).
 *
 * O XP de verdade e o peso x desempenho (0,5x a 1,5x) e zero se o bloco for
 * pulado. Por isso a tela mostra o TETO ("ate +30"): o XP agora e algo a
 * conquistar, nao a receber.
 */
const XP_BY_TYPE: Record<string, number> = {
  review: 10,
  listening: 10,
  reading: 10,
  vocabulary: 15,
  structure: 20,
  alphabet: 20,
  foundation: 20,
  contrast: 15,
  compare: 30,
  grammar: 15,
  morphology: 20,
  traps: 15,
  dictation: 15,
  writing: 20,
  speaking: 25,
  shadowing: 20,
  production: 40,
  tutor: 50,
  promotion: 60,
  boss: 40,
  revanche: 15,
};

/** O maximo que um bloco rende: nota 100 vale 1,5x o peso (ver `xpForEffort`). */
function maxXp(type: string): number {
  return Math.round((XP_BY_TYPE[type] ?? 10) * 1.5);
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const { data } = await api.get('/dashboard');
      return data;
    },
  });

  const journey = useJourney();

  if (isLoading || journey.isLoading) return <LoadingState />;

  if (isError || !data || !journey.data) {
    return (
      <div className="card bg-cardinal-soft">
        <p className="font-display font-semibold text-cardinal-dark">Não deu para carregar seu dia.</p>
        <p className="text-sm text-wolf">Verifique se a API está no ar e recarregue.</p>
      </div>
    );
  }

  const { session, languages, streak, xp } = data;
  const done = session.activities.filter((a) => a.completed).length;
  const total = session.activities.length;
  const nextIndex = session.activities.findIndex((a) => !a.completed);
  
  // O XP que ainda esta em jogo hoje -- o teto, porque o valor real depende de
  // quanto ele acerta: e o que transforma a lista numa recompensa a conquistar.
  const xpLeft = session.activities
    .filter((a) => !a.completed)
    .reduce((sum, a) => sum + maxXp(a.type), 0);

  return (
    <div className="space-y-6">
      <GameMap
        data={data}
        journey={journey.data}
        blocksLeft={total - done}
        blocksTotal={total}
        xpLeft={xpLeft}
        onPlay={() => navigate('/sessao')}
      />

      <DayBoard journey={journey.data} streak={streak.current} />

      {/*
        O "porque" da sessao continua sendo requisito do produto: o aluno precisa
        entender qual criterio gerou o plano de hoje.
      */}
      {session.rationale && (
        <p className="animate-rise -rotate-1 px-1 font-hand text-[1.6rem] font-bold leading-[1.1] text-eel [animation-delay:200ms]">
          {session.rationale}
        </p>
      )}

      {total > 0 && (
        <section className="space-y-2">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="section-title">Roteiro de hoje</h2>
            <span className="font-hand text-xl font-bold text-wolf">
              {done} de {total}
            </span>
          </div>
          <ol className="list-group animate-rise [animation-delay:220ms]">
            {session.activities.map((activity, index) => (
              <MissionRow
                key={activity.id}
                activity={activity}
                index={index}
                isNext={index === nextIndex}
                onStart={() => navigate(`/sessao?activity=${activity.id}`)}
              />
            ))}
          </ol>
        </section>
      )}

      <Album journey={journey.data} />

      <ReminderRow />

      {/*
        A meta vem junto do chefe: os dois falam de subir de nivel. A meta e o
        destino que o aluno escolheu; o chefe, o degrau que esta perto.
      */}
      <GoalCard languages={languages} />

      {/*
        O chefe vem DEPOIS da missao do dia e ANTES da pratica livre: e a
        recompensa que aparece quando o dia ja esta encaminhado.
      */}
      <BossCard />

      <PracticePicker languages={languages} />

      <section className="space-y-2">
        <h2 className="section-title px-1">Idiomas</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {languages.map((language) => (
            <LanguageCard key={language.code} language={language} />
          ))}
        </div>
      </section>

      {!data.aiEnabled && (
        <div className="card bg-bee-soft">
          <p className="text-sm text-eel">
            Nenhum provider de IA configurado. O tutor e a geração de exercícios ficam
            indisponíveis até você preencher <code>MIMO_API_KEY</code> ou{' '}
            <code>OPENROUTER_API_KEY</code> no .env do backend. O resto do sistema funciona
            normalmente.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Um bloco da missao, como linha numerada.
 *
 * A trilha em zigue-zague com halo pulsando saiu junto com o visual de jogo: a
 * ordem do dia ja se le de cima para baixo, e o numero diz "isto vem antes
 * daquilo" sem precisar de desenho. O proximo bloco se destaca pelo anel
 * caramelo e pela seta, nao por brilho.
 *
 * Os blocos ainda abertos continuam tocaveis fora de ordem -- o aluno pode
 * pular a sequencia se quiser.
 */
function MissionRow({
  activity,
  index,
  isNext,
  onStart,
}: {
  activity: SessionActivity;
  index: number;
  isNext: boolean;
  onStart: () => void;
}) {
  const theme = activityTheme(activity.type);
  const xpValue = maxXp(activity.type);
  // Feito: o que ele de fato ganhou. Sem nota e pulado -- e pulado nao rende.
  const skipped = activity.completed && activity.score === null;
  const done = activity.completed;

  return (
    <li className="list-row animate-rise px-0" style={{ animationDelay: `${260 + index * 55}ms` }}>
      <button
        type="button"
        onClick={done ? undefined : onStart}
        disabled={done}
        aria-label={done ? `${theme.label}: feito` : `Começar ${theme.label}`}
        className="flex min-h-14 w-full items-center gap-3.5 px-4 py-2 text-left"
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 font-display text-base font-extrabold ${
            done ? 'border-ink bg-grass text-white' : isNext ? 'border-ink bg-honey text-eel' : 'border-ink/40 text-hare'
          }`}
        >
          {done ? (
            <svg
              viewBox="0 0 24 24"
              className="h-3 w-3"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M5 12l5 5 9-10" />
            </svg>
          ) : (
            index + 1
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={`block text-base font-bold ${done ? 'text-wolf line-through decoration-2' : 'text-eel'}`}
          >
            {theme.label}
          </span>
          <span className="block truncate text-[13px] text-wolf">
            {activity.languageName} · {activity.reason ?? theme.blurb}
          </span>
        </span>

        {isNext ? (
          <svg
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px] shrink-0 animate-nudge text-accent"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        ) : (
          <span className="shrink-0 text-xs font-medium text-hare">
            {!done ? `até +${xpValue}` : skipped ? 'pulado' : `+${activity.xpEarned}`}
          </span>
        )}
      </button>
    </li>
  );
}

function LanguageCard({ language }: { language: DashboardLanguage }) {
  const theme = languageTheme(language.code);
  const skills = (['listening', 'reading', 'writing', 'speaking', 'grammar'] as const).map(
    (key) => ({ key, value: language.skills[key] }),
  );

  return (
    /*
      O `min-w-0` nao e enfeite: item de grade nasce com `min-width: auto`, e
      isso o impede de encolher abaixo da largura MINIMA do conteudo. Como o
      card tem varios `truncate` -- e `truncate` e `white-space: nowrap` --, a
      largura minima dele passa a ser a do texto inteiro sem quebra. O card
      entao estoura a coluna, empurra a pagina e o celular comeca a arrastar de
      lado. Zerar o minimo devolve ao `truncate` o direito de cortar.
    */
    <div className="card min-w-0 space-y-3.5">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 font-mono text-lg font-bold ${theme.soft} ${theme.border} ${theme.text}`}
        >
          {theme.mark}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-serif font-bold text-eel">{language.name}</h3>
          <p className="font-mono text-xs text-hare">
            {language.currentLevel} → {language.targetLevel}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {skills.map(({ key, value }) => {
          const meta = SKILL_LABEL[key];
          const tone = scoreTone(value);
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="w-24 shrink-0 truncate text-xs text-wolf">{meta.label}</span>
              <ProgressBar value={value} size="sm" tone={tone.bar} />
              <span className={`w-9 shrink-0 text-right font-mono text-xs ${tone.text}`}>
                {Math.round(value)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 border-t-2 border-dashed border-ink/25 pt-3">
        <span className="font-mono text-xs text-hare">{language.vocabulary.total} termos</span>
        <span
          className={`chip ${
            language.dueReviews > 0 ? 'border-bee text-bee' : 'border-grass text-grass'
          }`}
        >
          {language.dueReviews > 0 ? `${language.dueReviews} p/ revisar` : 'em dia'}
        </span>
      </div>

      {language.topErrors.length > 0 && (
        <div className="rounded-xl bg-snow p-3">
          <p className="mb-1.5 text-xs text-wolf">Onde você tropeça</p>
          <ul className="space-y-1">
            {language.topErrors.map((error) => (
              <li key={error.id} className="flex items-baseline justify-between gap-2 text-xs text-eel">
                {/* Mesma razao do `min-w-0` do card, um nivel abaixo: sem ele
                    este `truncate` nunca corta, so alarga a linha. */}
                <span className="min-w-0 truncate">{error.description}</span>
                <span className="shrink-0 font-mono text-cardinal">{error.occurrenceCount}×</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4">
      <div className="h-[70vh] animate-pulse rounded-lg bg-ink/10" />
      <div className="h-8 w-56 animate-pulse rounded-lg bg-ink/10" />
      <div className="space-y-2">
        <div className="h-20 animate-pulse rounded-lg bg-ink/10" />
        <div className="h-20 animate-pulse rounded-lg bg-ink/10" />
        <div className="h-20 animate-pulse rounded-lg bg-ink/10" />
      </div>
    </div>
  );
}
