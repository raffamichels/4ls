import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CloseIcon } from '../../components/Icons';
import { ProgressBar } from '../../components/ProgressBar';
import { activityTheme, languageTheme, PILLAR_LABEL } from '../../lib/ui';
import { api } from '../../services/api';
import { SessionActivity, StudySession } from '../../types';
import { Character } from '../game/Character';
import { ComboCheer, ComboChip, ComboProvider, MuteButton, storedBest, storedGame } from '../game/combo';
import { BossRunner, RevancheRunner } from '../game/StoryRunners';
import { SceneBanner } from '../game/SceneBanner';
import { JOURNEY_KEY } from '../game/journey';
import { Victory } from '../game/Victory';
import { GenericRunner } from './GenericRunner';
import { ReviewRunner } from './ReviewRunner';

export function SessionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const targetId = searchParams.get('activity');
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState<{ xp: number; achievements: string[] } | null>(null);
  const [gain, setGain] = useState<{ id: string; xp: number } | null>(null);

  // O "+XP" do bloco sai sozinho depois de um instante.
  useEffect(() => {
    if (!gain) return;
    const timer = window.setTimeout(() => setGain(null), 1800);
    return () => window.clearTimeout(timer);
  }, [gain]);

  const { data: session, isLoading } = useQuery<StudySession>({
    queryKey: ['session', 'today'],
    queryFn: async () => {
      const { data } = await api.get('/study/today');
      return data;
    },
  });

  /**
   * Normalmente a atividade corrente e a primeira ainda nao concluida. Com
   * `?activity=<id>` na URL, o aluno pediu um bloco especifico -- e assim que
   * ele termina, a sessao volta sozinha para a ordem do planejador.
   */
  const current: SessionActivity | undefined = useMemo(() => {
    if (targetId) {
      const target = session?.activities.find((a) => a.id === targetId);
      if (target && !target.completed) return target;
    }
    return session?.activities.find((a) => !a.completed);
  }, [session, targetId]);

  // Cronometro da atividade: zera sempre que a atividade muda.
  useEffect(() => {
    setElapsed(0);
    if (!current) return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [current?.id]);

  const completeActivity = useMutation({
    mutationFn: async ({ id, score }: { id: string; score?: number }) => {
      const { data } = await api.post(`/study/activities/${id}/complete`, {
        durationSeconds: elapsed,
        ...(score !== undefined ? { score } : {}),
      });
      return data;
    },
    onSuccess: (data: { id?: string; xpEarned?: number }) => {
      if (data?.xpEarned) setGain({ id: data.id ?? String(Date.now()), xp: data.xpEarned });
      queryClient.invalidateQueries({ queryKey: ['session', 'today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const completeSession = useMutation({
    mutationFn: async (sessionId: string) => {
      const { data } = await api.post(`/study/sessions/${sessionId}/complete`, storedGame(sessionId));
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['session', 'today'] });
      queryClient.invalidateQueries({ queryKey: JOURNEY_KEY });
      setFinished({
        xp: data.session?.xpEarned ?? 0,
        achievements: (data.newAchievements ?? []).map((a: { name: string }) => a.name),
      });
    },
  });

  if (isLoading || !session) {
    return (
      <Shell>
        <div className="mx-auto max-w-md space-y-3 pt-20 text-center">
          <p className="animate-fade font-display text-xl font-bold text-eel">Montando a fase...</p>
        </div>
      </Shell>
    );
  }

  if (finished) {
    return <Victory xp={finished.xp} achievements={finished.achievements} onHome={() => navigate('/')} />;
  }

  const done = session.activities.filter((a) => a.completed).length;
  const total = session.activities.length;

  // Todas as atividades feitas: falta apenas fechar a sessao.
  if (!current) {
    return (
      <Shell>
        <div className="mx-auto max-w-md space-y-5 pt-12 text-center">
          <div>
            <h1 className="font-serif text-3xl font-extrabold text-eel">Fase completa!</h1>
            <p className="text-sm text-wolf">
              Carimbe o postal de hoje para contar as estrelas e manter a sequência.
            </p>
            {storedBest(session.id) >= 2 && (
              <p className="mt-3 inline-block -rotate-2 font-hand text-3xl font-bold leading-none text-accent-dark">
                maior combo: x{storedBest(session.id)}
              </p>
            )}
          </div>
          <button
            className="btn-play w-full py-4 text-xl"
            onClick={() => completeSession.mutate(session.id)}
            disabled={completeSession.isPending || session.completed}
          >
            {session.completed
              ? 'Postal já carimbado'
              : completeSession.isPending
                ? 'Fechando...'
                : 'Carimbar o postal'}
          </button>
          <button className="btn-plain w-full" onClick={() => navigate('/')}>
            Voltar
          </button>
        </div>
      </Shell>
    );
  }

  const theme = activityTheme(current.type);
  const language = languageTheme(current.languageCode);

  /*
   * Blocos que atravessam os idiomas pertencem, no banco, a um idioma so --
   * `Activity.languageId` nao aceita nulo, entao contraste, comparacao e
   * producao ficam registrados sob o idioma prioritario. Isso e convencao de
   * armazenamento, nao conteudo: anunciar "Contraste, English" num bloco que
   * mostra os quatro lado a lado diz ao aluno exatamente a coisa errada.
   */
  const crossLanguage = CROSS_LANGUAGE_TYPES.has(current.type);
  const overtime = elapsed > current.plannedMinutes * 60;

  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <ComboProvider sessionId={session.id}>
    <Shell
      header={
        <>
          <button
            onClick={() => navigate('/')}
            className="tap-target -ml-2 flex shrink-0 items-center justify-center rounded-md text-hare transition-colors hover:bg-snow hover:text-wolf"
            aria-label="Sair da sessão"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
          {/* O viajante anda pela barra: cada bloco feito e um passo da fase. */}
          <div className="relative min-w-0 flex-1">
            <ProgressBar value={done} max={total} size="sm" tone="bg-accent" />
            <span
              className="absolute -top-[1.15rem] -translate-x-1/2 transition-[left] duration-500 ease-out"
              // A barra tem pontas redondas: o boneco para um pouco antes delas.
              style={{ left: `clamp(0.75rem, ${pct}%, calc(100% - 0.75rem))` }}
            >
              <Character id="traveler" bust motion="none" className="h-8" />
            </span>
          </div>
          <ComboChip />
          <MuteButton />
          <span
            className={`shrink-0 font-mono text-sm tabular-nums ${
              overtime ? 'text-accent' : 'text-wolf'
            }`}
          >
            {formatTime(elapsed)}
          </span>
        </>
      }
    >
      <ComboCheer languageCode={crossLanguage ? undefined : current.languageCode} />
      {gain && (
        <p
          key={gain.id}
          role="status"
          className="pointer-events-none fixed right-4 top-[calc(env(safe-area-inset-top)+3.75rem)] z-30 animate-pop rounded-md border-2 border-ink bg-paper px-2.5 py-1 font-display text-base font-extrabold tabular-nums text-bee-dark shadow-ink-sm"
        >
          +{gain.xp} XP
        </p>
      )}
      <div key={current.id} className="lesson-pad animate-page space-y-5">
        {session.scene && current.type !== 'boss' && current.type !== 'revanche' && current.type !== 'revisit' ? (
          <SceneBanner
            scene={session.scene}
            type={current.type}
            languageCode={current.languageCode}
            crossLanguage={crossLanguage}
            fallbackLabel={theme.label}
            meta={`${session.activities.findIndex((a) => a.id === current.id) + 1} de ${total}, ${current.plannedMinutes} min`}
          />
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span
                className={`flex h-12 w-12 shrink-0 animate-pop items-center justify-center rounded-lg border-2 border-ink font-display text-lg font-extrabold ${
                  crossLanguage ? 'bg-accent-soft text-accent-dark' : `${language.soft} ${language.text}`
                }`}
              >
                {crossLanguage ? '2' : language.mark}
              </span>
              <div className="min-w-0">
                <h1 className="truncate font-serif text-lg font-semibold text-eel">
                  {theme.label}
                  {crossLanguage ? ', os dois idiomas' : `, ${current.languageName}`}
                </h1>
                <p className="font-mono text-xs text-hare">
                  bloco {session.activities.findIndex((a) => a.id === current.id) + 1} de {total},{' '}
                  {PILLAR_LABEL[current.pillar] ?? current.pillar}, {current.plannedMinutes} min
                </p>
              </div>
            </div>

            {current.reason && (
              <p className="animate-rise text-sm leading-relaxed text-wolf [animation-delay:80ms]">
                {current.reason}
              </p>
            )}
          </>
        )}

        {current.type === 'revanche' || current.type === 'revisit' ? (
          <RevancheRunner
            key={current.id}
            revisit={current.type === 'revisit'}
            misses={current.payload?.misses ?? []}
            onSkip={() => completeActivity.mutate({ id: current.id })}
            onFinish={(score) => completeActivity.mutate({ id: current.id, score })}
          />
        ) : current.type === 'boss' ? (
          <BossRunner
            chapter={current.payload?.chapter ?? session.scene?.chapter ?? 0}
            onSkip={() => completeActivity.mutate({ id: current.id })}
            onFinish={(score) => completeActivity.mutate({ id: current.id, score })}
          />
        ) : current.type === 'review' ? (
          <ReviewRunner
            languageCode={current.languageCode}
            minutes={current.plannedMinutes}
            onSkip={() => completeActivity.mutate({ id: current.id })}
            onFinish={(score) => completeActivity.mutate({ id: current.id, score })}
          />
        ) : (
          <GenericRunner
            activity={current}
            onSkip={() => completeActivity.mutate({ id: current.id })}
            onFinish={(score) => completeActivity.mutate({ id: current.id, score })}
          />
        )}
      </div>
    </Shell>
    </ComboProvider>
  );
}

/** Tipos cujo conteudo vale para os quatro idiomas, nao para o dono nominal. */
const CROSS_LANGUAGE_TYPES = new Set(['contrast', 'compare', 'production', 'assessment', 'boss', 'revanche', 'revisit']);

/** Sessao roda em tela cheia, sem a navegacao do app: um bloco por vez. */
function Shell({ header, children }: { header?: React.ReactNode; children: React.ReactNode }) {
  return (
    // 100dvh, e nao 100vh: no celular a barra de endereco entra e sai, e com
    // `vh` a tela fica mais alta que o visivel e o fim do conteudo some.
    <div className="min-h-[100dvh]">
      {header && (
        <header className="sticky top-0 z-10 border-b-2 border-ink bg-snow pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">{header}</div>
        </header>
      )}
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
