import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Chamada de voz em tempo real com a OpenAI, por WebRTC.
 *
 * O navegador fala direto com a OpenAI: o audio nao passa pela nossa API (uma
 * funcao serverless nao segura uma conexao de audio aberta). A API so emite o
 * token temporario e, no fim, recebe a transcricao.
 *
 * WebRTC, e nao WebSocket, porque ele traz de graca o que da trabalho fazer a
 * mao: cancelamento de eco (o microfone nao ouve o alto-falante e a conversa
 * nao entra em laco), jitter buffer e -- o que mais importa -- interrupcao: se
 * o aluno comeca a falar, o modelo para de falar.
 */
const CALLS_URL = 'https://api.openai.com/v1/realtime/calls';

export type CallState = 'idle' | 'connecting' | 'live' | 'ended' | 'failed';

export interface TranscriptTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** Ainda chegando (fala do modelo em andamento, ou transcricao do aluno pendente). */
  pending: boolean;
}

interface ServerEvent {
  type: string;
  item_id?: string;
  delta?: string;
  transcript?: string;
  error?: { message?: string };
}

export function useRealtimeCall() {
  const [state, setState] = useState<CallState>('idle');
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  /** Quem esta falando agora, para a tela dizer "sua vez". */
  const [speaker, setSpeaker] = useState<'user' | 'assistant' | null>(null);

  const pc = useRef<RTCPeerConnection | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [local, setLocal] = useState<MediaStream | null>(null);

  /*
   * A transcricao chega fora de ordem: a fala do modelo comeca a sair antes de
   * a transcricao da fala do aluno terminar. A ordem certa e a dos itens da
   * conversa, entao cada fala e criada vazia no momento em que o item nasce e
   * preenchida quando o texto chega.
   */
  const upsert = useCallback(
    (id: string, role: 'user' | 'assistant', patch: (turn: TranscriptTurn) => TranscriptTurn) => {
      setTurns((current) => {
        const index = current.findIndex((t) => t.id === id);
        if (index === -1) return [...current, patch({ id, role, text: '', pending: true })];
        const next = [...current];
        next[index] = patch(next[index]);
        return next;
      });
    },
    [],
  );

  const handleEvent = useCallback(
    (event: ServerEvent) => {
      const id = event.item_id ?? '';
      switch (event.type) {
        case 'input_audio_buffer.speech_started':
          setSpeaker('user');
          // O balao do aluno nasce na hora em que ele comeca a falar, e nao
          // quando a transcricao termina: e o que mostra que esta sendo ouvido.
          if (id) upsert(id, 'user', (t) => t);
          break;
        // A transcricao da fala do aluno chega em pedacos assim que o trecho
        // fecha; mostrar cada pedaco e o mais perto de "tempo real" que a API da.
        case 'conversation.item.input_audio_transcription.delta':
          if (id && event.delta) upsert(id, 'user', (t) => ({ ...t, text: t.text + event.delta }));
          break;
        case 'input_audio_buffer.committed':
          if (id) upsert(id, 'user', (t) => t);
          setSpeaker(null);
          break;
        case 'conversation.item.input_audio_transcription.completed':
          if (id) upsert(id, 'user', (t) => ({ ...t, text: (event.transcript ?? '').trim(), pending: false }));
          break;
        case 'conversation.item.input_audio_transcription.failed':
          if (id) upsert(id, 'user', (t) => ({ ...t, text: t.text || '…', pending: false }));
          break;
        // Nomes atuais e os da versao beta, que ainda aparecem em alguns modelos.
        case 'response.output_audio_transcript.delta':
        case 'response.audio_transcript.delta':
          setSpeaker('assistant');
          if (id) upsert(id, 'assistant', (t) => ({ ...t, text: t.text + (event.delta ?? '') }));
          break;
        case 'response.output_audio_transcript.done':
        case 'response.audio_transcript.done':
          if (id) upsert(id, 'assistant', (t) => ({ ...t, text: event.transcript ?? t.text, pending: false }));
          break;
        case 'output_audio_buffer.stopped':
        case 'response.done':
          setSpeaker((s) => (s === 'assistant' ? null : s));
          break;
        case 'error':
          setFailure(event.error?.message ?? 'Erro na conversa.');
          break;
      }
    },
    [upsert],
  );

  const teardown = useCallback(() => {
    mic.current?.getTracks().forEach((t) => t.stop());
    pc.current?.close();
    pc.current = null;
    mic.current = null;
    if (audio.current) audio.current.srcObject = null;
    setRemote(null);
    setLocal(null);
    setSpeaker(null);
  }, []);

  /**
   * Abre a chamada. Tem de ser chamada DENTRO do toque do usuario: o iOS so
   * libera microfone e reproducao de audio a partir de um gesto.
   */
  const connect = useCallback(
    async (clientSecret: string) => {
      setFailure(null);
      setTurns([]);
      setState('connecting');

      try {
        const player = audio.current ?? new Audio();
        player.autoplay = true;
        player.setAttribute('playsinline', '');
        audio.current = player;

        const connection = new RTCPeerConnection();
        pc.current = connection;

        connection.ontrack = (e) => {
          player.srcObject = e.streams[0];
          void player.play().catch(() => undefined);
          setRemote(e.streams[0]);
        };
        connection.onconnectionstatechange = () => {
          if (connection.connectionState === 'failed') {
            setFailure('A conexão caiu.');
            setState('failed');
          }
        };

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        mic.current = stream;
        setLocal(stream);
        connection.addTrack(stream.getTracks()[0], stream);

        const channel = connection.createDataChannel('oai-events');
        channel.onmessage = (e) => {
          try {
            handleEvent(JSON.parse(e.data));
          } catch {
            /* evento que nao e JSON: ignora */
          }
        };
        // A persona abre a conversa: o prompt manda cumprimentar e perguntar.
        channel.onopen = () => {
          channel.send(JSON.stringify({ type: 'response.create' }));
          setState('live');
        };

        const offer = await connection.createOffer();
        await connection.setLocalDescription(offer);

        const answer = await fetch(CALLS_URL, {
          method: 'POST',
          body: offer.sdp,
          headers: { Authorization: `Bearer ${clientSecret}`, 'Content-Type': 'application/sdp' },
        });
        if (!answer.ok) throw new Error(`A OpenAI recusou a chamada (${answer.status}).`);

        await connection.setRemoteDescription({ type: 'answer', sdp: await answer.text() });
      } catch (err) {
        teardown();
        const message =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Sem permissão para usar o microfone.'
            : (err as Error).message || 'Não consegui abrir a conversa.';
        setFailure(message);
        setState('failed');
      }
    },
    [handleEvent, teardown],
  );

  const hangUp = useCallback(() => {
    teardown();
    setState('ended');
  }, [teardown]);

  const toggleMute = useCallback(() => {
    const track = mic.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMuted(!track.enabled);
  }, []);

  // Sair da tela no meio da conversa nao pode deixar o microfone aberto.
  useEffect(() => teardown, [teardown]);

  return { state, turns, failure, muted, speaker, remote, local, connect, hangUp, toggleMute };
}
