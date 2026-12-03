import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Character } from './Character';

/**
 * O combo da fase: acertos seguidos.
 *
 * Errar nao tira nada, so zera a contagem. O maior combo da sessao vai junto
 * quando o postal e carimbado e e ele que cumpre os pedidos das guias e rende
 * carimbo no passaporte.
 *
 * Quem avisa do acerto e o rodape das licoes (`LessonFooter answer`), o unico
 * ponto por onde toda licao passa. Fora de uma sessao nao ha provedor e o
 * rodape simplesmente nao conta.
 */

/** Uma resposta errada que volta amanha como revanche. */
export interface Miss {
  /** O que foi pedido, em portugues. */
  q: string;
  /** A resposta certa, no idioma. */
  a: string;
  lang: string;
}

/** Quantos erros a revanche de amanha leva, no maximo. */
const MAX_MISSES = 6;

export interface ComboEvent {
  id: number;
  kind: 'hit' | 'miss' | 'milestone';
  streak: number;
}

interface ComboApi {
  streak: number;
  best: number;
  event: ComboEvent | null;
  muted: boolean;
  record: (correct: boolean, miss?: Miss) => void;
  toggleMute: () => void;
}

const ComboContext = createContext<ComboApi | null>(null);

export function useCombo(): ComboApi | null {
  return useContext(ComboContext);
}

/** Marcos que as guias comemoram: 3, 5, 8 e depois de cinco em cinco. */
export function isMilestone(streak: number): boolean {
  return streak === 3 || streak === 5 || streak === 8 || (streak >= 10 && streak % 5 === 0);
}

const MUTE_KEY = 'postcards.mute';
const comboKey = (sessionId: string) => `postcards.combo.${sessionId}`;

interface Stored {
  streak: number;
  best: number;
  misses: Miss[];
}

function load(sessionId: string): Stored {
  try {
    const raw = JSON.parse(localStorage.getItem(comboKey(sessionId)) ?? 'null') as Partial<Stored> | null;
    return {
      streak: Number(raw?.streak) || 0,
      best: Number(raw?.best) || 0,
      misses: Array.isArray(raw?.misses) ? raw.misses.slice(0, MAX_MISSES) : [],
    };
  } catch {
    return { streak: 0, best: 0, misses: [] };
  }
}

/** O que a sessao manda ao fechar: o maior combo e os erros para a revanche. */
export function storedGame(sessionId: string): { bestCombo: number; misses: Miss[] } {
  const stored = load(sessionId);
  return { bestCombo: stored.best, misses: stored.misses };
}

/** O maior combo guardado de uma sessao, para quem fecha a fase em outra visita. */
export function storedBest(sessionId: string): number {
  return load(sessionId).best;
}

/* ------------------------------------------------------------------- som */

let audio: AudioContext | null = null;

function note(freq: number, at: number, length: number, type: OscillatorType, volume: number, slideTo?: number) {
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime + at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + at + length);
  gain.gain.setValueAtTime(0.0001, audio.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(audio.currentTime + at);
  osc.stop(audio.currentTime + at + length + 0.02);
}

// Pentatonica maior: qualquer sequencia soa bem, e a nota sobe com o combo.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

function play(kind: ComboEvent['kind'], streak: number) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    if (audio.state === 'suspended') void audio.resume();

    if (kind === 'miss') {
      note(190, 0, 0.16, 'sine', 0.16, 120);
      return;
    }
    const step = SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))];
    note(step, 0, 0.14, 'triangle', 0.14);
    note(step * 1.5, 0.07, 0.2, 'triangle', 0.11);
    if (kind === 'milestone') note(step * 2, 0.16, 0.34, 'triangle', 0.12);
  } catch {
    // Sem audio (permissao, aparelho): o combo continua contando em silencio.
  }
}

/* -------------------------------------------------------------- provedor */

export function ComboProvider({ sessionId, children }: { sessionId: string; children: ReactNode }) {
  const [state, setState] = useState(() => load(sessionId));
  const [event, setEvent] = useState<ComboEvent | null>(null);
  const [muted, setMuted] = useState(() => localStorage.getItem(MUTE_KEY) === '1');
  const stateRef = useRef(state);
  const mutedRef = useRef(muted);
  const counter = useRef(0);
  mutedRef.current = muted;

  useEffect(() => {
    try {
      localStorage.setItem(comboKey(sessionId), JSON.stringify(state));
    } catch {
      // Sem armazenamento, o combo vale so enquanto a tela estiver aberta.
    }
  }, [sessionId, state]);

  const record = useCallback((correct: boolean, miss?: Miss) => {
    const prev = stateRef.current;
    const streak = correct ? prev.streak + 1 : 0;
    // So entra o que da para refazer sozinho amanha: enunciado e resposta de
    // um dos dois idiomas da historia, sem repetir a mesma resposta.
    const keep =
      !correct &&
      miss &&
      miss.q.trim() &&
      miss.a.trim() &&
      (miss.lang === 'en' || miss.lang === 'es') &&
      prev.misses.length < MAX_MISSES &&
      !prev.misses.some((x) => x.a === miss.a);
    const next = {
      streak,
      best: Math.max(prev.best, streak),
      misses: keep ? [...prev.misses, { q: miss.q.slice(0, 200), a: miss.a.slice(0, 200), lang: miss.lang }] : prev.misses,
    };
    stateRef.current = next;
    setState(next);

    const kind: ComboEvent['kind'] = !correct ? 'miss' : isMilestone(streak) ? 'milestone' : 'hit';
    counter.current += 1;
    setEvent({ id: counter.current, kind, streak: correct ? streak : prev.streak });

    if (!mutedRef.current) play(kind, streak);
    try {
      navigator.vibrate?.(correct ? (kind === 'milestone' ? [14, 40, 22] : 12) : [26, 50, 26]);
    } catch {
      // Vibracao e enfeite.
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      try {
        localStorage.setItem(MUTE_KEY, m ? '0' : '1');
      } catch {
        // Fica valendo so nesta visita.
      }
      return !m;
    });
  }, []);

  const api = useMemo<ComboApi>(
    () => ({ streak: state.streak, best: state.best, event, muted, record, toggleMute }),
    [state, event, muted, record, toggleMute],
  );

  return <ComboContext.Provider value={api}>{children}</ComboContext.Provider>;
}

/* ------------------------------------------------------------------ telas */

/** O contador no topo da sessao. So aparece com dois acertos seguidos ou mais. */
export function ComboChip() {
  const combo = useCombo();
  if (!combo) return null;

  const lost = combo.event?.kind === 'miss' && combo.event.streak >= 2;
  if (combo.streak < 2 && !lost) return null;

  return (
    <span
      key={combo.event?.id}
      role="status"
      aria-label={lost ? 'Combo zerado' : `Combo de ${combo.streak}`}
      className={`shrink-0 -rotate-3 rounded-md border-2 border-ink px-1.5 py-0.5 font-display text-sm font-extrabold tabular-nums leading-none shadow-ink-sm ${
        lost ? 'animate-shake bg-paper text-hare line-through' : 'animate-pop bg-honey text-eel'
      }`}
    >
      x{lost ? combo.event?.streak : combo.streak}
    </span>
  );
}

export function MuteButton() {
  const combo = useCombo();
  if (!combo) return null;
  return (
    <button
      type="button"
      onClick={combo.toggleMute}
      aria-label={combo.muted ? 'Ligar os sons' : 'Desligar os sons'}
      aria-pressed={!combo.muted}
      className="tap-target -mx-1.5 flex shrink-0 items-center justify-center text-wolf transition-transform active:scale-90"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" fill="currentColor" stroke="none" />
        {combo.muted ? <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" /> : <path d="M15 9a4.2 4.2 0 0 1 0 6M17.8 6.5a8 8 0 0 1 0 11" />}
      </svg>
    </button>
  );
}

const CHEERS: Record<'maya' | 'lucia', (n: number) => string> = {
  maya: (n) =>
    n === 3 ? 'Three in a row!' : n === 5 ? 'Five! On a roll.' : n === 8 ? 'Eight! Keep going.' : `${n} in a row. Unreal.`,
  lucia: (n) =>
    n === 3 ? '¡Tres seguidas!' : n === 5 ? '¡Cinco! ¡Qué racha!' : n === 8 ? '¡Ocho! No pares.' : `¡${n} seguidas! Increíble.`,
};

/**
 * A guia comemora o marco, na lingua dela, e sai sozinha.
 *
 * Fica logo abaixo do topo, sem cobrir o rodape onde esta a explicacao da
 * resposta: a comemoracao nao pode esconder a correcao.
 */
export function ComboCheer({ languageCode }: { languageCode?: string }) {
  const combo = useCombo();
  const event = combo?.event;
  const [shown, setShown] = useState<ComboEvent | null>(null);

  useEffect(() => {
    if (!event || event.kind !== 'milestone') return;
    setShown(event);
    const timer = window.setTimeout(() => setShown(null), 2200);
    return () => window.clearTimeout(timer);
  }, [event]);

  if (!shown) return null;
  const who = languageCode === 'es' ? 'lucia' : languageCode === 'en' ? 'maya' : shown.streak % 2 ? 'maya' : 'lucia';

  return (
    <div key={shown.id} className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.75rem)] z-30 flex justify-center px-4" role="status">
      <div className="flex animate-pop items-end gap-1.5">
        <Character id={who} bust motion="talk" className="h-16" />
        <p
          lang={who === 'maya' ? 'en' : 'es'}
          className="mb-2 rounded-lg rounded-bl-none border-2 border-ink bg-honey px-3 py-1.5 font-display text-base font-extrabold text-eel shadow-ink-sm"
        >
          {CHEERS[who](shown.streak)}
        </p>
      </div>
    </div>
  );
}
