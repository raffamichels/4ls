import { useEffect, useRef } from 'react';

const BARS = 7;

/**
 * Barras que sobem com o volume de quem esta falando.
 *
 * E o unico elemento visual da conversa (sem avatar, por escolha). Ele existe
 * para responder sem palavras "ela esta falando?" e "ele esta me ouvindo?" --
 * numa conversa so de voz, a falta disso faz o aluno falar por cima ou esperar
 * um silencio que ja acabou.
 *
 * Mexe direto no DOM a cada quadro, sem estado React: re-renderizar 60 vezes
 * por segundo derrubaria a tela num celular mais fraco.
 */
export function VoiceWave({ stream, active }: { stream: MediaStream | null; active: boolean }) {
  const bars = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!stream || !active || reduce) {
      bars.current.forEach((bar) => bar && (bar.style.transform = 'scaleY(0.15)'));
      return;
    }

    // O audio da outra ponta chega como um stream ainda sem faixa por alguns
    // instantes, e ligar o analisador nele lanca erro. As barras sao enfeite:
    // se nao der para medir o volume, ficam paradas e a conversa segue.
    if (stream.getAudioTracks().length === 0) return;

    let context: AudioContext;
    let analyser: AnalyserNode;
    let source: MediaStreamAudioSourceNode;
    try {
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      context = new AudioCtx();
      void context.resume().catch(() => undefined);
      analyser = context.createAnalyser();
      analyser.fftSize = 64;
      source = context.createMediaStreamSource(stream);
      source.connect(analyser);
    } catch {
      return;
    }

    const data = new Uint8Array(analyser.frequencyBinCount);
    let frame = 0;

    const draw = () => {
      analyser.getByteFrequencyData(data);
      bars.current.forEach((bar, i) => {
        if (!bar) return;
        // As faixas baixas carregam a voz; as altas sao quase so ruido.
        const value = data[2 + i * 2] / 255;
        bar.style.transform = `scaleY(${Math.max(0.15, value).toFixed(2)})`;
      });
      frame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      void context.close().catch(() => undefined);
    };
  }, [stream, active]);

  return (
    <div className="flex h-24 items-center gap-2" aria-hidden>
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            bars.current[i] = el;
          }}
          className="block h-full w-2.5 origin-center rounded-full bg-macaw transition-transform duration-75"
          style={{ transform: 'scaleY(0.15)' }}
        />
      ))}
    </div>
  );
}
