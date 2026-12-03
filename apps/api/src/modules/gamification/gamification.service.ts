import { Injectable, Logger } from '@nestjs/common';
import { appDayKey } from '../../common/timezone';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { PROMOTION_WON } from '../promotion/promotion.rules';
import { levelFromXp } from './levels';

/** O item da loja que cobre um dia faltado (o mesmo id do catalogo do jogo). */
const DAY_OFF_ITEM = 'folga';

/** Conquistas avaliadas apos cada sessao concluida. */
const ACHIEVEMENT_RULES: Array<{
  code: string;
  check: (s: UserStats) => boolean;
}> = [
  { code: 'FIRST_SESSION', check: (s) => s.sessionsCompleted >= 1 },
  { code: 'STREAK_7', check: (s) => s.streak >= 7 },
  { code: 'STREAK_30', check: (s) => s.streak >= 30 },
  { code: 'WORDS_100', check: (s) => s.vocabularyCount >= 100 },
  { code: 'WORDS_1000', check: (s) => s.vocabularyCount >= 1000 },
  { code: 'FIRST_CONVERSATION', check: (s) => s.conversations >= 1 },
  { code: 'TEN_SESSIONS', check: (s) => s.sessionsCompleted >= 10 },
  // Subir um idioma de nivel e o unico degrau do app que diz algo sobre a
  // lingua -- o resto da progressao e XP, que sobe todo dia.
  { code: 'FIRST_PROMOTION', check: (s) => s.promotions >= 1 },
];

interface UserStats {
  sessionsCompleted: number;
  streak: number;
  vocabularyCount: number;
  conversations: number;
  /** Chefes de fase vencidos. */
  promotions: number;
}

@Injectable()
export class GamificationService {
  private readonly logger = new Logger(GamificationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Dias de folga comprados na loja e ainda nao usados, do mais antigo ao mais
   * novo. Sem a tabela da loja (banco ainda nao migrado) nao ha folga nenhuma,
   * e a sequencia segue a regra de sempre.
   */
  private async heldDaysOff(userId: string): Promise<Array<{ id: string }>> {
    try {
      return await this.prisma.storePurchase.findMany({
        where: { userId, item: DAY_OFF_ITEM, usedOn: null },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
    } catch {
      return [];
    }
  }

  /**
   * Atualiza o streak considerando o dia local do usuario.
   * Estudar duas vezes no mesmo dia nao incrementa; pular um dia zera, a nao
   * ser que haja um dia de folga guardado para cada dia faltado.
   */
  async touchStreak(userId: string) {
    const streak =
      (await this.prisma.streak.findUnique({ where: { userId } })) ??
      (await this.prisma.streak.create({ data: { userId } }));

    const today = startOfDay(new Date());
    const last = streak.lastActiveDay ? startOfDay(streak.lastActiveDay) : null;

    if (last && last.getTime() === today.getTime()) {
      return streak; // ja contabilizado hoje
    }

    const missed = last ? daysBetween(last, today) - 1 : -1;
    let continued = missed === 0;

    if (last && missed > 0 && streak.current > 0) {
      const held = await this.heldDaysOff(userId);
      if (held.length >= missed) {
        // Cada dia faltado gasta uma folga, e ela fica marcada com o dia que cobriu.
        await Promise.all(
          held.slice(0, missed).map((folga, i) =>
            this.prisma.storePurchase.update({
              where: { id: folga.id },
              data: { usedOn: appDayKey(new Date(last.getTime() + (i + 1) * 86_400_000 + 43_200_000)) },
            }),
          ),
        );
        continued = true;
      }
    }

    const current = continued ? streak.current + 1 : 1;

    return this.prisma.streak.update({
      where: { userId },
      data: {
        current,
        longest: Math.max(current, streak.longest),
        lastActiveDay: today,
      },
    });
  }

  async getStreak(userId: string) {
    const streak = await this.prisma.streak.findUnique({ where: { userId } });
    if (!streak) return { current: 0, longest: 0, lastActiveDay: null };

    // Se o usuario perdeu um dia, o streak exibido ja deve ser 0 -- a menos
    // que as folgas guardadas cubram os dias faltados ate ontem.
    const today = startOfDay(new Date());
    const last = streak.lastActiveDay ? startOfDay(streak.lastActiveDay) : null;
    if (last) {
      const missed = daysBetween(last, today) - 1;
      if (missed > 0) {
        const held = streak.current > 0 ? await this.heldDaysOff(userId) : [];
        if (held.length < missed) return { ...streak, current: 0 };
      }
    }
    return streak;
  }

  /** XP de hoje e da semana corrente. */
  async xpSummary(userId: string) {
    const today = startOfDay(new Date());
    const weekStart = startOfDay(new Date());
    weekStart.setDate(weekStart.getDate() - 6);

    const [todayAgg, weekAgg, totalAgg] = await Promise.all([
      this.prisma.studySession.aggregate({
        where: { userId, date: { gte: today } },
        _sum: { xpEarned: true },
      }),
      this.prisma.studySession.aggregate({
        where: { userId, date: { gte: weekStart } },
        _sum: { xpEarned: true },
      }),
      this.prisma.studySession.aggregate({
        where: { userId },
        _sum: { xpEarned: true },
      }),
    ]);

    const total = totalAgg._sum.xpEarned ?? 0;

    return {
      today: todayAgg._sum.xpEarned ?? 0,
      week: weekAgg._sum.xpEarned ?? 0,
      total,
      // O nivel viaja junto com o XP porque e derivado dele: calcular no
      // frontend duplicaria a curva em dois lugares, e a curva e regra de
      // produto -- ela precisa de um dono so.
      progress: levelFromXp(total),
    };
  }

  /** Avalia todas as regras e desbloqueia o que for novo. Retorna as novas. */
  async evaluateAchievements(userId: string) {
    const [sessionsCompleted, streak, vocabularyCount, conversations, promotions] =
      await Promise.all([
        this.prisma.studySession.count({ where: { userId, completed: true } }),
        this.getStreak(userId).then((s) => s.current),
        this.prisma.userVocabulary.count({ where: { userId } }),
        this.prisma.conversation.count({ where: { userId } }),
        // Conta pela pericia da vitoria: a derrota e guardada com outra, entao
        // nao ha JSON para ler aqui.
        this.prisma.assessment.count({ where: { userId, skill: PROMOTION_WON } }),
      ]);

    const stats: UserStats = {
      sessionsCompleted,
      streak,
      vocabularyCount,
      conversations,
      promotions,
    };
    const earnedCodes = ACHIEVEMENT_RULES.filter((r) => r.check(stats)).map((r) => r.code);
    if (earnedCodes.length === 0) return [];

    const achievements = await this.prisma.achievement.findMany({
      where: { code: { in: earnedCodes } },
    });
    const already = await this.prisma.userAchievement.findMany({
      where: { userId, achievementId: { in: achievements.map((a) => a.id) } },
      select: { achievementId: true },
    });
    const alreadyIds = new Set(already.map((a) => a.achievementId));
    const toUnlock = achievements.filter((a) => !alreadyIds.has(a.id));

    if (toUnlock.length === 0) return [];

    await this.prisma.userAchievement.createMany({
      data: toUnlock.map((a) => ({ userId, achievementId: a.id })),
      skipDuplicates: true,
    });

    return toUnlock;
  }

  async listAchievements(userId: string) {
    const [all, unlocked] = await Promise.all([
      this.prisma.achievement.findMany({ orderBy: { xp: 'asc' } }),
      this.prisma.userAchievement.findMany({ where: { userId } }),
    ]);
    const unlockedMap = new Map(unlocked.map((u) => [u.achievementId, u.unlockedAt]));

    return all.map((a) => ({
      ...a,
      unlocked: unlockedMap.has(a.id),
      unlockedAt: unlockedMap.get(a.id) ?? null,
    }));
  }
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}
