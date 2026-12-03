import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { languageTheme } from '../../lib/ui';
import { api, errorMessage } from '../../services/api';
import { DashboardLanguage } from '../../types';
import { TranscriptTurn, useRealtimeCall } from './useRealtimeCall';
import { VoiceWave } from './VoiceWave';

/**
 * Teto de uma conversa. Nao e limite da OpenAI (a sessao vai a 60 min): e o
 * que impede um telefone esquecido com a chamada aberta de virar conta.
 */
const MAX_MINUTES = 30;

interface StartResponse {
  conversationId: string;
  clientSecret: string;
  persona: { name: string; place: string };
}

interface FinishResponse {
  evaluated: boolean;
  words: number;
  seconds: number;
  xp: number;
  evaluation: {
    average: number;
    corrected: string;
    feedback: string;
    topErrors: Array<{ category: string; description: string; explanation?: string }>;
  } | null;
}

/**
 * Conversa ao vivo: falar com uma pessoa, sobre qualquer coisa, em tempo real.
 *
 * Fica fora da licao do dia de proposito. A licao ensina a montar a frase; aqui
 * e onde a frase e usada sem roteiro. Nada e corrigido durante a conversa --
 * a correcao chega toda no fim e entra no perfil de erros, que e o que decide
 * o foco das licoes seguintes.
 */
export function LivePage() {
  const [languageCode, setLanguageCode] = useState('en');
  const [session, setSession] = useState<StartResponse | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const call = useRealtimeCall();

  const languages = useQuery<DashboardLanguage[]>({
    queryKey: ['languages'],
    queryFn: async () => (await api.get('/languages')).data,
  });

  const status = useQuery<{ available: boolean }>({
    queryKey: ['live', 'status'],
    queryFn: async () => (await api.get('/tutor/live/status')).data,
  });

  const start = useMutation({
    mutationFn: async () =>
      (await api.post<StartResponse>('/tutor/live/start', { languageCode })).data,
    onSuccess: async (data) => {
      setSession(data);
      setStartedAt(Date.now());
      await call.connect(data.clientSecret);
    },
  });

  const finish = useMutation({
    mutationFn: async () => {
      if (!session) return null;
      const turns = call.turns
        .filter((t) => t.text.trim() && t.text !== '…')
        .map((t) => ({ role: t.role, content: t.text }));
      return (
        await api.post<FinishResponse>(`/tutor/live/${session.conversationId}/finish`, {
          turns,
          seconds: elapsed,
        })
      ).data;
    },
  });

  function hangUp() {
    call.hangUp();
    finish.mutate();
  }

  // Relogio da conversa e o teto de seguranca.
  useEffect(() => {
    if (call.state !== 'live' || !startedAt) return;
    const timer = setInterval(() => {
      const seconds = Math.round((Date.now() - startedAt) / 1000);
      setElapsed(seconds);
      if (seconds >= MAX_MINUTES * 60) hangUp();
    }, 1000);
    return () => clearInterval(timer);
  }, [call.state, startedAt]);

  // Tela apagando no meio da conversa corta o audio no celular.
  useEffect(() => {
    if (call.state !== 'live') return;
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, [call.state]);

  const theme = languageTheme(languageCode);
  const languageName =
    languages.data?.find((l) => l.code === languageCode)?.name ?? languageCode.toUpperCase();

  // ---------- Fim: resumo e correcoes ----------
  if (call.state === 'ended') {
    return (
      <Shell>
        <Debrief
          name={session?.persona.name ?? ''}
          pending={finish.isPending}
          error={finish.isError ? errorMessage(finish.error) : null}
          result={finish.data ?? null}
          turns={call.turns}
          onAgain={() => {
            setSession(null);
            setElapsed(0);
            finish.reset();
            start.reset();
            start.mutate();
          }}
        />
      </Shell>
    );
  }

  // ---------- Durante a conversa ----------
  if (session && (call.state === 'connecting' || call.state === 'live')) {
    const status =
      call.state === 'connecting'
        ? 'Ligando…'
        : call.speaker === 'assistant'
          ? `${session.persona.name} está falando`
          : call.speaker === 'user'
            ? 'Ouvindo você'
            : call.muted
              ? 'Microfone desligado'
              : 'Sua vez';

    return (
      <Shell>
        <div className="flex min-h-[calc(100dvh-3rem)] flex-col">
          <div className="text-center">
            <p className={`font-mono text-xs ${theme.text}`}>{languageName}</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-eel">{session.persona.name}</h1>
            <p className="text-sm text-wolf">{session.persona.place}</p>
          </div>

          <div className="my-8 flex flex-col items-center gap-4">
            <VoiceWave
              stream={call.speaker === 'user' || !call.remote ? call.local : call.remote}
              active={call.state === 'live' && !call.muted}
            />
            <p className="text-sm font-medium text-eel" aria-live="polite">
              {status}
            </p>
            <p className="font-mono text-xs text-hare">{formatTime(elapsed)}</p>
          </div>

          <Transcript turns={call.turns} />

          <div className="sticky bottom-0 mt-4 flex gap-3 border-t-2 border-ink bg-snow pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <button className="btn-blue flex-1" onClick={call.toggleMute} disabled={call.state !== 'live'}>
              {call.muted ? 'Ligar microfone' : 'Silenciar'}
            </button>
            <button className="btn-primary flex-1" onClick={hangUp}>
              Encerrar
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  // ---------- Antes: escolher o idioma ----------
  const unavailable = status.data && !status.data.available;
  const failure = call.failure ?? (start.isError ? errorMessage(start.error) : null);

  return (
    <Shell>
      <div className="space-y-6">
        <Link to="/base/tutor" className="text-sm text-wolf">
          ← Voltar
        </Link>
        <header>
          <h1 className="section-title">Conversa ao vivo</h1>
          <p className="text-sm text-wolf">
            Fale sobre qualquer coisa, em tempo real. As correções só chegam no fim e entram no seu perfil de erros.
          </p>
        </header>

        <div className="divide-y divide-swan rounded-lg border border-ink bg-paper">
          {(languages.data ?? []).map((language) => {
            const t = languageTheme(language.code);
            const selected = language.code === languageCode;
            return (
              <button
                key={language.code}
                onClick={() => setLanguageCode(language.code)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
              >
                <span className={`font-mono ${t.text}`}>{t.mark}</span>
                <span className="flex-1 text-eel">
                  {language.name}
                  <span className="ml-2 text-xs text-wolf">{language.currentLevel}</span>
                </span>
                <span
                  className={`h-4 w-4 rounded-full border-2 ${selected ? 'border-grass bg-grass' : 'border-ink/25'}`}
                />
              </button>
            );
          })}
        </div>

        {unavailable && (
          <p className="rounded-md bg-bee-soft px-3 py-2 text-sm text-bee-dark">
            Falta configurar a chave da OpenAI (<code>OPENAI_REALTIME_API_KEY</code>) no .env da API.
          </p>
        )}
        {failure && (
          <p className="rounded-md bg-cardinal-soft px-3 py-2 text-sm text-cardinal-dark">{failure}</p>
        )}

        <button
          className="btn-primary w-full"
          disabled={Boolean(unavailable) || start.isPending}
          onClick={() => start.mutate()}
        >
          {start.isPending ? 'Ligando…' : `Começar em ${languageName}`}
        </button>
        <p className="text-center text-xs text-hare">
          Use fone de ouvido se puder: a conversa fica mais natural. Até {MAX_MINUTES} min por
          conversa.
        </p>
      </div>
    </Shell>
  );
}

function Transcript({ turns }: { turns: TranscriptTurn[] }) {
  const bottom = useRef<HTMLDivElement>(null);
  // Com chaves de proposito: o Chrome novo devolve uma Promise do scrollIntoView,
  // e um efeito que devolve algo que nao e funcao derruba a tela na limpeza.
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns]);

  return (
    <div className="flex-1 space-y-2.5 overflow-y-auto pb-2">
      {turns
        .filter((t) => t.text || t.pending)
        .map((turn) => {
          const mine = turn.role === 'user';
          const waiting = turn.pending && !turn.text;
          return (
            <div key={turn.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[85%] rounded-lg border-2 border-ink px-3 py-2 text-[15px] leading-snug text-eel ${
                  mine ? 'bg-honey' : 'bg-paper'
                } ${waiting ? 'opacity-70' : ''}`}
              >
                {/* Enquanto ele fala, o balao ja existe: o texto entra assim que a fala fecha. */}
                {waiting ? (mine ? 'Ouvindo você…' : '…') : turn.text}
              </p>
            </div>
          );
        })}
      <div ref={bottom} />
    </div>
  );
}

function Debrief({
  name,
  pending,
  error,
  result,
  turns,
  onAgain,
}: {
  name: string;
  pending: boolean;
  error: string | null;
  result: FinishResponse | null;
  turns: TranscriptTurn[];
  onAgain: () => void;
}) {
  const [showTranscript, setShowTranscript] = useState(false);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="section-title">Conversa com {name}</h1>
        {result && (
          <p className="text-sm text-wolf">
            {formatTime(result.seconds)} · {result.words} palavras suas
            {result.xp > 0 && <span className="font-mono text-eel"> · +{result.xp} XP</span>}
          </p>
        )}
      </header>

      {pending && <p className="text-sm text-wolf">Lendo o que você disse…</p>}
      {error && (
        <p className="rounded-md bg-cardinal-soft px-3 py-2 text-sm text-cardinal-dark">{error}</p>
      )}

      {result && !result.evaluated && (
        <p className="text-sm text-wolf">
          Conversa curta demais para avaliar. Ela ficou salva no histórico do tutor.
        </p>
      )}

      {result?.evaluation && (
        <div className="space-y-4">
          <p className="font-serif text-4xl font-semibold text-eel">
            {result.evaluation.average}
            <span className="ml-1 text-base font-normal text-wolf">/100</span>
          </p>
          <p className="text-sm leading-relaxed text-eel">{result.evaluation.feedback}</p>

          {result.evaluation.topErrors.length > 0 && (
            <div className="divide-y divide-swan rounded-lg border border-ink bg-paper">
              {result.evaluation.topErrors.map((e, i) => (
                <div key={i} className="px-4 py-3">
                  <p className="text-sm font-medium text-eel">{e.description}</p>
                  {e.explanation && <p className="mt-1 text-xs text-wolf">{e.explanation}</p>}
                </div>
              ))}
            </div>
          )}

          {result.evaluation.corrected && (
            <div>
              <p className="mb-1 text-xs font-bold text-wolf">Como soaria natural</p>
              <p className="text-sm leading-relaxed text-eel">{result.evaluation.corrected}</p>
            </div>
          )}
        </div>
      )}

      {turns.length > 0 && (
        <div>
          <button className="text-sm text-wolf underline" onClick={() => setShowTranscript((v) => !v)}>
            {showTranscript ? 'Esconder transcrição' : 'Ver transcrição'}
          </button>
          {showTranscript && (
            <div className="mt-3">
              <Transcript turns={turns} />
            </div>
          )}
        </div>
      )}

      <div className="flex gap-3">
        <Link to="/" className="btn-blue flex-1 text-center">
          Início
        </Link>
        <button className="btn-primary flex-1" onClick={onAgain} disabled={pending}>
          Conversar de novo
        </button>
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] pt-[env(safe-area-inset-top)]">
      <main className="mx-auto max-w-xl px-4 py-6">{children}</main>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
