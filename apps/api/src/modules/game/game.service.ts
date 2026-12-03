import { Injectable } from '@nestjs/common';
import { appDayKey } from '../../common/timezone';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { GamificationService } from '../gamification/gamification.service';
import { buildJourney, JOURNEY_EPOCH } from './journey';
import { buildBoard } from './rewards';
import { Scene, sceneAt } from './syllabus';

/**
 * Conquistas antigas que nao tem equivalente nos carimbos derivados da
 * jornada. As de sessao e de sequencia ja saem de la, e repeti-las daria dois
 * carimbos para o mesmo feito.
 */
const STAMP_ACHIEVEMENTS = new Set(['WORDS_100', 'WORDS_1000', 'FIRST_CONVERSATION', 'FIRST_PROMOTION']);

/** O combo guardado no plano ao fechar a sessao (`plan.game.bestCombo`). */
function comboOf(plan: unknown): number {
  const game = (plan as { game?: { bestCombo?: unknown } } | null)?.game;
  return typeof game?.bestCombo === 'number' ? game.bestCombo : 0;
}

@Injectable()
export class GameService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  /**
   * A jornada com o que se ganha nela: desafios do dia, a semana e os
   * carimbos do passaporte. E o que a tela do jogo consome.
   */
  async board(userId: string) {
    const [journey, streak, achievements] = await Promise.all([
      this.journey(userId),
      this.prisma.streak.findUnique({ where: { userId } }),
      this.gamification.listAchievements(userId),
    ]);

    const board = buildBoard(journey, appDayKey(new Date()), {
      longestStreak: streak?.longest ?? 0,
      achievements: achievements
        .filter((a) => STAMP_ACHIEVEMENTS.has(a.code))
        .map((a) => ({ code: a.code, name: a.name, description: a.description, unlocked: a.unlocked })),
    });
    return { ...journey, ...board };
  }

  async journey(userId: string) {
    const sessions = await this.prisma.studySession.findMany({
      where: {
        userId,
        completed: true,
        // Um dia de folga para tras: a data e gravada em UTC e o dia do app e
        // o de Brasilia. O corte exato quem faz e o `buildJourney`.
        date: { gte: new Date(new Date(`${JOURNEY_EPOCH}T00:00:00Z`).getTime() - 86_400_000) },
      },
      select: {
        date: true,
        completed: true,
        xpEarned: true,
        plan: true,
        activities: { where: { completed: true }, select: { score: true } },
      },
      orderBy: { date: 'asc' },
    });

    return buildJourney(
      sessions.map((s) => ({
        dayKey: appDayKey(s.date),
        completed: s.completed,
        scores: s.activities.filter((a) => a.score !== null).map((a) => a.score as number),
        xpEarned: s.xpEarned,
        bestCombo: comboOf(s.plan),
        skipped: s.activities.filter((a) => a.score === null).length,
      })),
      appDayKey(new Date()),
    );
  }

  /**
   * A cena de hoje: a da fase que o aluno esta jogando.
   *
   * Antes de fechar a sessao do dia e a proxima fase; depois de fechar, e a
   * que ele acabou de ganhar -- o treino livre do resto do dia continua na
   * mesma cena. Null quando a fase ainda nao tem cena escrita, e ai o conteudo
   * volta a ser escolhido so por dominio.
   */
  async todayScene(userId: string): Promise<Scene | null> {
    const journey = await this.journey(userId);
    const index = journey.todayDone ? journey.fases.length - 1 : journey.next.index;
    return sceneAt(index);
  }
}
