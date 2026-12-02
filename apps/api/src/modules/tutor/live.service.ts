import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { livePrompt, LIVE_PERSONAS } from '../../infrastructure/ai/prompts/live';
import { xpForLiveConversation } from '../gamification/xp.rules';
import { StudyService } from '../study/study.service';
import { TutorService } from './tutor.service';

/**
 * Conversa ao vivo por voz, em tempo real (OpenAI Realtime via WebRTC).
 *
 * O audio NAO passa por aqui. O navegador fala direto com a OpenAI; este
 * servico so faz as duas pontas que precisam da chave ou do banco:
 *
 * 1. `start` -- cria a conversa e emite um token TEMPORARIO para o navegador
 *    abrir a sessao. A chave de verdade nunca sai do servidor. Isso tambem e o
 *    que torna o modo viavel na Vercel: uma funcao serverless nao segura um
 *    WebSocket de audio aberto por vinte minutos, mas emitir um token e uma
 *    requisicao de 300 ms.
 * 2. `finish` -- grava a transcricao e manda as falas do aluno pela mesma
 *    avaliacao do Speaking Lab. E isso que faz a conversa livre alimentar o
 *    Error Intelligence e, por ele, o foco das licoes dos dias seguintes.
 *
 * Durante a conversa ninguem corrige nada: corrigir a cada frase mata a
 * conversa. A correcao vem toda no fim, de uma vez.
 */
const REALTIME_URL = 'https://api.openai.com/v1/realtime/client_secrets';

/**
 * Modelo padrao: o mini. Para conversa de aluno a diferenca de qualidade nao
 * compensa o triplo do preco; `OPENAI_REALTIME_MODEL` troca sem deploy de codigo.
 */
const DEFAULT_MODEL = 'gpt-realtime-2.1-mini';

/** Transcricao das falas do aluno: so ela permite a avaliacao no fim. */
const TRANSCRIBE_MODEL = 'gpt-4o-mini-transcribe';

/**
 * Validade do token, nao da conversa. Ele so precisa durar ate o navegador
 * abrir a conexao; a sessao aberta segue ate 60 minutos.
 */
const TOKEN_TTL_SECONDS = 120;

/** Abaixo disso nao ha fala bastante para uma avaliacao dizer algo util. */
const MIN_WORDS_TO_EVALUATE = 15;

export interface LiveTurn {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable()
export class LiveService {
  private readonly logger = new Logger(LiveService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly tutor: TutorService,
    private readonly study: StudyService,
  ) {}

  status() {
    return { available: Boolean(this.apiKey()), model: this.model() };
  }

  async start(userId: string, languageCode: string) {
    const apiKey = this.apiKey();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'A conversa ao vivo precisa de OPENAI_REALTIME_API_KEY (chave direta da OpenAI) no .env da API.',
      );
    }

    const persona = LIVE_PERSONAS[languageCode];
    if (!persona) {
      throw new NotFoundException(`Ainda nao ha conversa ao vivo para "${languageCode}".`);
    }

    const context = await this.tutor.learnerContext(userId, languageCode);
    const model = this.model();

    const response = await fetch(REALTIME_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expires_after: { anchor: 'created_at', seconds: TOKEN_TTL_SECONDS },
        session: {
          type: 'realtime',
          model,
          instructions: livePrompt(context, persona),
          audio: {
            input: {
              transcription: { model: TRANSCRIBE_MODEL, language: languageCode },
              /*
               * Semantico e pouco ansioso, e nao por silencio: aluno pausa no
               * meio da frase procurando a palavra, e um detector por silencio
               * responderia em cima dele. Este espera a frase PARECER acabada.
               */
              turn_detection: { type: 'semantic_vad', eagerness: 'low' },
            },
            output: {
              voice: this.config.get<string>(`OPENAI_REALTIME_VOICE_${languageCode.toUpperCase()}`) || persona.voice,
            },
          },
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      this.logger.warn(`Realtime recusou o token: ${response.status} ${detail.slice(0, 300)}`);
      throw new BadGatewayException('A OpenAI recusou abrir a conversa. Confira a chave e o modelo.');
    }

    const secret = (await response.json()) as { value: string; expires_at: number };

    const conversation = await this.prisma.conversation.create({
      data: {
        userId,
        languageId: await this.languageId(languageCode),
        title: `Ao vivo com ${persona.name}`,
        kind: 'live',
      },
    });

    return {
      conversationId: conversation.id,
      clientSecret: secret.value,
      expiresAt: secret.expires_at,
      persona: { name: persona.name, place: persona.place },
    };
  }

  async finish(userId: string, conversationId: string, turns: LiveTurn[], seconds: number) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      include: { language: true },
    });
    if (!conversation) throw new NotFoundException('Conversa nao encontrada.');
    // Encerrar duas vezes (toque duplo, nova tentativa apos erro de rede) nao
    // pode gravar a transcricao em dobro nem pagar o XP de novo.
    if (conversation.endedAt) {
      return { evaluated: conversation.score !== null, words: conversation.userWords ?? 0, seconds, xp: 0, evaluation: null };
    }

    const clean = turns
      .map((t) => ({ role: t.role, content: t.content.trim() }))
      .filter((t) => t.content && (t.role === 'user' || t.role === 'assistant'));

    await this.prisma.$transaction([
      this.prisma.message.createMany({
        data: clean.map((t) => ({ conversationId, role: t.role, content: t.content })),
      }),
      this.prisma.conversation.update({ where: { id: conversationId }, data: { endedAt: new Date() } }),
    ]);

    const spoken = clean.filter((t) => t.role === 'user').map((t) => t.content);
    const words = spoken.join(' ').split(/\s+/).filter(Boolean).length;
    const xp = xpForLiveConversation(words);

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { durationSeconds: seconds, userWords: words },
    });
    await this.study.creditXp(userId, xp);

    if (words < MIN_WORDS_TO_EVALUATE) {
      return { evaluated: false, words, seconds, xp, evaluation: null };
    }

    /*
     * A avaliacao recebe a conversa inteira como contexto, mas so as falas do
     * aluno sao o texto avaliado: corrigir o nativo seria ruido.
     */
    const mission = `Conversa livre e espontanea, por voz, com um nativo (${clean.length} falas, ${Math.round(seconds / 60)} min). Avalie o que o aluno disse; as falas estao separadas por " / ".`;

    try {
      const evaluation = await this.tutor.evaluateSpeaking(userId, {
        languageCode: conversation.language.code,
        mission,
        transcript: spoken.join(' / '),
      });
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { score: evaluation.average },
      });
      return { evaluated: true, words, seconds, xp, evaluation };
    } catch (err) {
      // A conversa ja esta salva; perder a avaliacao nao pode perder a conversa.
      this.logger.warn(`Avaliacao da conversa ao vivo falhou: ${(err as Error).message}`);
      return { evaluated: false, words, seconds, xp, evaluation: null };
    }
  }

  private apiKey(): string {
    return this.config.get<string>('OPENAI_REALTIME_API_KEY', '');
  }

  private model(): string {
    return this.config.get<string>('OPENAI_REALTIME_MODEL') || DEFAULT_MODEL;
  }

  private async languageId(code: string): Promise<string> {
    const language = await this.prisma.language.findUnique({ where: { code } });
    if (!language) throw new NotFoundException(`Idioma "${code}" nao encontrado.`);
    return language.id;
  }
}
