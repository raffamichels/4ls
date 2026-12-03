import { ReactNode, useEffect, useRef, useState } from 'react';
import { Miss, useCombo } from '../features/game/combo';
import { useHeightVar } from '../lib/metrics';
import { StatusMark } from './StatusMark';

type Tone = 'neutral' | 'correct' | 'wrong';

const TONE: Record<Tone, { wrap: string; title: string; detail: string }> = {
  neutral: { wrap: 'border-ink bg-snow', title: 'text-eel', detail: 'text-wolf' },
  /*
   * Acerto e erro viram uma folha branca subindo, com cantos arredondados e
   * sombra -- e a cor fica no selo e no titulo, nao na barra inteira. Faixa
   * verde ou vermelha de ponta a ponta era o padrao de app de quiz que este
   * redesenho veio tirar.
   */
  correct: {
    wrap: 'animate-slide-up border-ink bg-grass-soft',
    title: 'text-grass-dark',
    detail: 'text-wolf',
  },
  wrong: {
    wrap: 'animate-slide-up border-ink bg-cardinal-soft',
    title: 'text-cardinal-dark',
    detail: 'text-wolf',
  },
};

/**
 * Barra fixa no pe da tela onde toda licao decide o proximo passo.
 * Ter um unico lugar para "verificar / continuar / avaliar" e o que faz a
 * sessao parecer um fluxo, e nao uma sequencia de paginas diferentes.
 *
 * Duas coisas aqui sao menos obvias do que parecem:
 *
 * 1. Ela se posiciona ACIMA das abas do Layout, nao no fundo absoluto. Antes as
 *    duas barras disputavam `bottom-0` no mesmo z-index e as abas, por virem
 *    depois no DOM, pintavam por cima -- boa parte do botao "Verificar" ficava
 *    fisicamente intocavel nas telas de gramatica.
 * 2. Ela publica a propria altura, porque ela cresce: um resultado longo
 *    ("Resposta certa: <frase inteira>") ocupa varias linhas. Quem rola o
 *    conteudo usa `.lesson-pad` e reserva a altura real.
 */
export function LessonFooter({
  tone = 'neutral',
  title,
  detail,
  answer = false,
  miss,
  children,
}: {
  tone?: Tone;
  title?: string;
  detail?: ReactNode;
  /**
   * O tom e o resultado de UMA resposta, e nao um resumo de bloco nem um erro
   * de carregamento. So estes contam para o combo da fase.
   */
  answer?: boolean;
  /**
   * O que foi pedido e a resposta certa. Se a resposta foi errada, isto volta
   * na revanche da fase seguinte. So faz sentido em pergunta que se sustenta
   * sozinha (uma palavra, uma frase), nao nas que dependem de um texto.
   */
  miss?: Miss;
  children: ReactNode;
}) {
  const style = TONE[tone];
  const combo = useCombo();

  // Conta uma vez por resposta: na passagem de neutro para acerto ou erro.
  const lastTone = useRef<Tone>('neutral');
  useEffect(() => {
    if (answer && tone !== 'neutral' && lastTone.current === 'neutral') combo?.record(tone === 'correct', miss);
    lastTone.current = tone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone, answer]);

  const streak = answer && tone === 'correct' ? (combo?.streak ?? 0) : 0;
  const ref = useHeightVar<HTMLDivElement>('--lesson-footer-h');

  return (
    <div
      ref={ref}
      className={`fixed inset-x-0 bottom-[var(--tabbar-h,0px)] z-40 border-t-2 pb-[var(--footer-safe,0px)] ${style.wrap}`}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/*
            O personagem reage aqui, e nao em cada runner.
            Este rodape e o unico ponto por onde TODA licao passa para dizer
            "acertou" ou "errou" -- alfabeto, fundamentos, ditado, revisao,
            gramatica. Pendurar a reacao nele faz os doze blocos ganharem
            comemoracao de uma vez, em vez de doze copias da mesma logica.
          */}
          {tone !== 'neutral' && <StatusMark key={`${tone}-${title ?? ''}`} tone={tone} />}
          <div key={`${tone}-${title ?? ''}`} className={`min-w-0 flex-1 ${tone !== 'neutral' ? 'animate-rise' : ''}`}>
            {title && (
              <p className={`font-display text-xl font-extrabold ${style.title}`}>
                {title}
                {streak >= 2 && (
                  <span className="ml-2 inline-block -rotate-2 font-hand text-[1.35rem] font-bold leading-none text-accent-dark">
                    combo x{streak}
                  </span>
                )}
              </p>
            )}
            {detail && <div className={`text-sm ${style.detail}`}>{detail}</div>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2 sm:w-auto">{children}</div>
      </div>
    </div>
  );
}

/**
 * "Pular bloco", com confirmacao.
 *
 * Ele fica a poucos pixels do botao principal, e um toque errado nao custava
 * uma questao -- abandonava o bloco inteiro e avancava a sessao, sem desfazer.
 * Em vez de brigar com o layout num celular de 360px, o primeiro toque so arma
 * a acao; o segundo e que pula. Desarma sozinho, para nao ficar uma bomba
 * armada no rodape enquanto ele responde.
 */
export function SkipButton({
  onSkip,
  label = 'Pular bloco',
  confirmLabel = 'Pular mesmo?',
}: {
  onSkip: () => void;
  /** "Sair" e "Voltar" correm o mesmo risco e usam o mesmo mecanismo. */
  label?: string;
  confirmLabel?: string;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <button
      type="button"
      className={`btn-plain ${armed ? 'text-cardinal' : ''}`}
      onClick={() => (armed ? onSkip() : setArmed(true))}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}
