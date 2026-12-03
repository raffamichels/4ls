import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { GamificationService } from '../gamification/gamification.service';
import { StudyService } from '../study/study.service';
import { ReminderKind, reminderMessage } from './reminder.message';

export interface PushPayload {
  title: string;
  body: string;
  tag?: string;
  url?: string;
}

/**
 * Lembrete diario por notificacao push (Web Push, padrao do navegador).
 *
 * Nao depende de loja nem de app nativo: o service worker do PWA recebe o push
 * mesmo com o app fechado. Quem dispara e o cron da Vercel (ver vercel.json),
 * que chama `/api/cron/reminder` no horario do lembrete e no do resgate.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private configured = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly study: StudyService,
    private readonly gamification: GamificationService,
  ) {}

  publicKey() {
    return { publicKey: this.config.get<string>('VAPID_PUBLIC_KEY', '') || null };
  }

  async subscribe(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: sub.endpoint },
      create: { userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      // O mesmo aparelho reinscrito (ou trocado de conta) atualiza a linha.
      update: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    });
    return { subscribed: true };
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
    return { subscribed: false };
  }

  async status(userId: string, endpoint?: string) {
    const count = await this.prisma.pushSubscription.count({
      where: { userId, ...(endpoint ? { endpoint } : {}) },
    });
    return { subscribed: count > 0, available: Boolean(this.publicKey().publicKey) };
  }

  /** Manda a notificacao de teste: o jeito de saber que o caminho todo funciona. */
  async test(userId: string) {
    const sent = await this.sendToUser(userId, {
      title: 'Lembrete ativado',
      body: 'É assim que o Postcards vai te chamar às 18h, com o que tem na sessão do dia.',
      tag: 'test',
      url: '/',
    });
    return { sent };
  }

  /** Roda pelo cron: avisa cada aluno inscrito sobre a sessao de hoje. */
  async sendReminders(kind: ReminderKind) {
    const users = await this.prisma.pushSubscription.findMany({
      distinct: ['userId'],
      select: { userId: true },
    });

    let sent = 0;
    let skipped = 0;
    for (const { userId } of users) {
      try {
        // Cria a sessao se ainda nao existir: o lembrete fala do dia real, e e
        // essa mesma sessao que o aluno vai encontrar ao tocar na notificacao.
        const [session, streak] = await Promise.all([
          this.study.todaySession(userId),
          this.gamification.getStreak(userId),
        ]);
        const message = reminderMessage(kind, session, streak.current);
        if (!message) {
          skipped++;
          continue;
        }
        sent += await this.sendToUser(userId, message);
      } catch (err) {
        this.logger.warn(`Lembrete falhou para ${userId}: ${(err as Error).message}`);
      }
    }

    return { kind, users: users.length, sent, skipped };
  }

  private async sendToUser(userId: string, payload: PushPayload): Promise<number> {
    this.ensureConfigured();
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });

    let sent = 0;
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
          // Lembrete das 18h que so chega as 23h nao serve: expira em 3 horas.
          { TTL: 3 * 3600, urgency: 'high' },
        );
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410: o navegador desinscreveu (app desinstalado, permissao
        // revogada). A inscricao morreu e nao volta -- apagar evita tentar
        // de novo todo dia.
        if (status === 404 || status === 410) {
          await this.prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
        } else {
          this.logger.warn(`Push falhou (${status ?? '?'}): ${(err as Error).message}`);
        }
      }
    }
    return sent;
  }

  private ensureConfigured() {
    if (this.configured) return;
    const publicKey = this.config.get<string>('VAPID_PUBLIC_KEY', '');
    const privateKey = this.config.get<string>('VAPID_PRIVATE_KEY', '');
    if (!publicKey || !privateKey) {
      throw new ServiceUnavailableException(
        'Notificacoes precisam de VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY no .env da API.',
      );
    }
    // O "subject" e o contato que o servico de push usa se precisar reclamar.
    // A URL do app basta, e nao expoe o e-mail de ninguem.
    const subject = this.config.get<string>('VAPID_SUBJECT') || 'https://4ls-web-three.vercel.app';
    webpush.setVapidDetails(subject, publicKey, privateKey);
    this.configured = true;
  }
}
