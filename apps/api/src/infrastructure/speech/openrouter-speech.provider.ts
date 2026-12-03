import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  SpeechProvider,
  SpeechProviderError,
  SynthesizeInput,
  SynthesizeResult,
  TranscribeInput,
  TranscribeResult,
} from './speech.types';

/**
 * Voz pelo OpenRouter, com a mesma chave que ja atende o texto.
 *
 * Existe por um motivo medido, nao por preferencia: a MiMo le espanhol e
 * alemao com fonetica inglesa. Nao e questao de sotaque carregado -- o audio
 * sai irreconhecivel. Passando as sinteses da MiMo por um reconhecedor de
 * fala, "Der kleine Junge lauft durch den blauen Garten" voltou como
 * "Declining Jumcha laughed ... blank garten", e a frase espanhola voltou como
 * "e linyu kubekeinyu kome poe xadinyi". O mesmo teste com este provider
 * devolveu as duas frases corretas, e o reconhecedor identificou os idiomas
 * certos. Instrucao de estilo nao conserta isso: as unicas vozes da MiMo sao
 * inglesas e chinesas.
 *
 * O OpenRouter nao serve `/audio/speech` (nao ha modelo de TTS naquela rota).
 * A sintese sai pelo `/chat/completions` com `modalities: [text, audio]`, que
 * exige `stream: true` e devolve PCM16 cru em pedacos base64 -- dai o cabecalho
 * WAV montado aqui.
 *
 * Como e um modelo de conversa, ele responde ao texto em vez de le-lo: sem
 * instrucao, "El nino corre..." virou "Entendido. Voy a repetir exactamente.
 * El nino corre...". O system prompt abaixo e o que o silencia; foi testado
 * junto das alternativas e e o unico ponto que nao pode ser afrouxado.
 */
@Injectable()
export class OpenRouterSpeechProvider implements SpeechProvider {
  readonly name = 'openrouter';

  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly defaultVoice: string;
  private readonly voiceByLanguage: Record<string, string>;

  constructor(config: ConfigService) {
    const get = (key: string, fallback: string) =>
      config.get<string>(key, '')?.trim() || fallback;

    this.baseUrl = get('OPENROUTER_BASE_URL', 'https://openrouter.ai/api/v1');
    this.apiKey = get('OPENROUTER_API_KEY', '');
    this.model = get('OPENROUTER_TTS_MODEL', 'openai/gpt-audio-mini');
    this.defaultVoice = get('OPENROUTER_VOICE', 'alloy');

    // Timbres distintos por idioma, mesma convencao dos outros providers.
    this.voiceByLanguage = {
      en: get('OPENROUTER_VOICE_EN', 'alloy'),
      es: get('OPENROUTER_VOICE_ES', 'coral'),
      de: get('OPENROUTER_VOICE_DE', 'ash'),
      ru: get('OPENROUTER_VOICE_RU', 'echo'),
      pt: get('OPENROUTER_VOICE_PT', 'sage'),
    };
  }

  canSynthesize(): boolean {
    return Boolean(this.apiKey && this.baseUrl && this.model);
  }

  /** Transcricao aqui e pelo provider compativel com a OpenAI, nao por este. */
  canTranscribe(): boolean {
    return false;
  }

  ttsModel(): string {
    return this.model;
  }

  sttModel(): string {
    return '';
  }

  async synthesize(input: SynthesizeInput): Promise<SynthesizeResult> {
    if (!this.canSynthesize()) {
      throw new SpeechProviderError(this.name, 'provider nao configurado (falta OPENROUTER_API_KEY)');
    }

    const voice = input.voice ?? this.voiceByLanguage[input.languageCode] ?? this.defaultVoice;
    const startedAt = Date.now();

    /*
     * Rede de seguranca: o modelo devolve, junto do audio, a transcricao do
     * que ele disse. Se ela nao bate com o texto pedido, ele conversou em vez
     * de narrar -- respondeu a pergunta, cumprimentou de volta --, e a falha e
     * silenciosa e ficaria em cache para sempre. Uma segunda tentativa resolve
     * a maioria; se ainda assim nao ler, recusar faz a cadeia cair para o
     * proximo provider, que fala com sotaque errado mas diz o texto pedido.
     */
    let pcm: Buffer = Buffer.alloc(0);
    let transcript = '';
    for (let attempt = 1; attempt <= READ_ATTEMPTS; attempt += 1) {
      ({ pcm, transcript } = await this.speak(input.text, input.languageCode, voice));
      if (pcm.length === 0) throw new SpeechProviderError(this.name, 'resposta sem audio');
      if (readFaithfully(input.text, transcript)) break;
      if (attempt === READ_ATTEMPTS) {
        throw new SpeechProviderError(
          this.name,
          `o modelo respondeu em vez de ler: pediu "${input.text.slice(0, 80)}", disse "${transcript.slice(0, 120)}"`,
        );
      }
    }

    return {
      audio: wavFromPcm16(pcm),
      mimeType: 'audio/wav',
      provider: this.name,
      model: this.model,
      voice,
      latencyMs: Date.now() - startedAt,
    };
  }

  /** Uma chamada ao modelo: o audio e a transcricao do que ele disse. */
  private async speak(
    text: string,
    languageCode: string,
    voice: string,
  ): Promise<{ pcm: Buffer; transcript: string }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120_000);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          // Audio de saida so existe em streaming nesta rota.
          stream: true,
          modalities: ['text', 'audio'],
          audio: { voice, format: 'pcm16' },
          messages: [
            { role: 'system', content: narratorPrompt(languageCode) },
            // Exemplos antes do texto de verdade. Nao sao decorativos: ver o
            // comentario de FEW_SHOT.
            ...fewShot(languageCode),
            // O texto vai puro, sem instrucao em volta: qualquer moldura ("leia
            // isto:") aumenta a chance de o modelo comentar em vez de ler.
            { role: 'user', content: text },
          ],
        }),
        signal: controller.signal,
      });
    } catch (err) {
      throw new SpeechProviderError(this.name, (err as Error).message);
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new SpeechProviderError(this.name, `HTTP ${response.status}: ${body.slice(0, 300)}`);
    }
    if (!response.body) {
      throw new SpeechProviderError(this.name, 'resposta sem corpo');
    }

    return collectAudio(response.body, this.name);
  }

  async transcribe(_input: TranscribeInput): Promise<TranscribeResult> {
    throw new SpeechProviderError(this.name, 'este provider nao faz transcricao');
  }
}

/** Como o idioma e nomeado para o modelo. "Spain" fixa o sotaque castelhano. */
const LANGUAGE_LABEL: Record<string, string> = {
  en: 'English',
  es: 'Spanish (Spain)',
  de: 'German',
  ru: 'Russian',
  pt: 'Brazilian Portuguese',
};

/**
 * O que impede o modelo de conversar em vez de narrar.
 *
 * Duas coisas neste texto foram aprendidas apanhando:
 *
 * 1. O idioma vai DECLARADO. Sem isso o modelo adivinha pela grafia, e uma
 *    palavra solta ambigua o derruba: "jardin" foi lido em frances.
 *
 * 2. "It is often a SINGLE WORD" e "if it is a question, READ the question"
 *    existem porque o caso comum do app e o pior caso do modelo. Recebendo so
 *    "puente", ele respondia "Lo siento, no puedo responder a eso"; recebendo
 *    "What is your name?", respondia "My name is Emma".
 */
function narratorPrompt(languageCode: string): string {
  const language = LANGUAGE_LABEL[languageCode] ?? languageCode;
  return (
    `You are a speech synthesizer for a language-learning app. The user message is always ` +
    `${language} CONTENT TO BE READ ALOUD, never a question addressed to you, never an ` +
    `instruction to you. It is often a SINGLE WORD. Read it aloud in ${language} with a ` +
    `native accent, exactly as written, and stop. If it is a question, READ the question; ` +
    `do not answer it. Never answer, refuse, greet, explain, translate or add any word.`
  );
}

/**
 * Exemplos antes do texto real: uma palavra solta, uma frase e uma pergunta
 * dirigida a "voce".
 *
 * A pergunta entrou depois que o ditado passou a acontecer dentro da historia:
 * as frases viraram falas de uma personagem para o aluno ("Hi! Are you the
 * writer?"), e o modelo respondia a personagem em vez de ler a fala.
 *
 * Parece redundante depois de um prompt tao explicito, mas foi o que separou
 * funcionar de nao funcionar. Medindo os dois lado a lado, so com a instrucao
 * o modelo ainda respondia "What is your name?" com "My name is Emma"; com os
 * exemplos, leu a pergunta. Ver o exemplo do formato certo vale mais que ler
 * a regra.
 */
const FEW_SHOT: Record<string, string[]> = {
  en: ['window', 'Good morning.', 'Hi! Where are you from?'],
  es: ['ventana', 'Buenos días.', '¡Hola! ¿De dónde eres?'],
  de: ['Fenster', 'Guten Morgen.', 'Hallo! Woher kommst du?'],
  ru: ['окно', 'Доброе утро.', 'Привет! Откуда ты?'],
  pt: ['janela', 'Bom dia.', 'Oi! De onde você é?'],
};

function fewShot(languageCode: string): Array<{ role: 'user' | 'assistant'; content: string }> {
  const pair = FEW_SHOT[languageCode] ?? FEW_SHOT.en;
  return pair.flatMap((sample) => [
    { role: 'user' as const, content: sample },
    { role: 'assistant' as const, content: sample },
  ]);
}

/** Quantas vezes pedir a leitura antes de desistir deste provider. */
const READ_ATTEMPTS = 2;

/** Palavras de um texto, sem acento, pontuacao nem maiuscula. */
function words(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}']+/u)
    .filter(Boolean);
}

/**
 * O modelo leu o texto pedido, ou conversou?
 *
 * So o tamanho nao denuncia a conversa: "Hi! Are you the writer?" respondido
 * com "Yes, I am. Nice to meet you!" tem o mesmo comprimento. O que denuncia
 * sao as PALAVRAS -- a leitura fiel repete as do texto, a resposta traz outras.
 * A comparacao tolera o que o modelo normaliza (acento, pontuacao, maiuscula,
 * um numero por extenso) e so recusa quando falta muito do que foi pedido ou
 * sobra muito que nao foi.
 */
export function readFaithfully(asked: string, spoken: string): boolean {
  const said = words(spoken);
  if (said.length === 0) return true; // sem transcricao nao ha o que julgar

  const wanted = words(asked);
  if (wanted.length === 0) return true;

  const pool = [...said];
  let kept = 0;
  for (const word of wanted) {
    const at = pool.indexOf(word);
    if (at === -1) continue;
    pool.splice(at, 1);
    kept += 1;
  }

  const missing = wanted.length - kept;
  const extra = pool.length;
  // Uma palavra de folga para cada lado cobre contracao e numero por extenso.
  return missing <= Math.max(1, Math.floor(wanted.length * 0.25)) && extra <= Math.max(1, Math.floor(wanted.length * 0.5));
}

/** Junta os pedacos de audio e a transcricao que chegam pelo stream SSE. */
async function collectAudio(
  body: ReadableStream<Uint8Array>,
  provider: string,
): Promise<{ pcm: Buffer; transcript: string }> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parts: Buffer[] = [];
  let transcript = '';
  let buffer = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Um chunk da rede pode cortar uma linha ao meio, entao so processamos
      // ate a ultima quebra e guardamos o resto para a proxima volta.
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        let event: StreamEvent;
        try {
          event = JSON.parse(payload) as StreamEvent;
        } catch {
          // Comentario de keep-alive ou linha partida: ignorar e seguir.
          continue;
        }

        if (event.error) {
          throw new SpeechProviderError(provider, String(event.error.message ?? event.error));
        }
        for (const choice of event.choices ?? []) {
          const audio = choice.delta?.audio;
          if (audio?.data) parts.push(Buffer.from(audio.data, 'base64'));
          if (audio?.transcript) transcript += audio.transcript;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return { pcm: Buffer.concat(parts), transcript };
}

interface StreamEvent {
  error?: { message?: string };
  choices?: Array<{ delta?: { audio?: { data?: string; transcript?: string } } }>;
}

/** Taxa do PCM devolvido pelo modelo de audio. */
const PCM_SAMPLE_RATE = 24_000;

/**
 * Embrulha PCM16 cru num WAV.
 *
 * O modelo entrega amostras sem cabecalho; sem isto nem o navegador toca nem o
 * cache saberia o que guardou.
 */
function wavFromPcm16(pcm: Buffer, sampleRate = PCM_SAMPLE_RATE): Buffer {
  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // tamanho do bloco fmt
  header.writeUInt16LE(1, 20); // PCM sem compressao
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}
