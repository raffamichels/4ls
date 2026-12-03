import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { appDayKey } from '../../common/timezone';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { GamificationService } from '../gamification/gamification.service';
import { BOSS_PASS, buildJourney, JOURNEY_EPOCH, REVANCHE_PASS } from './journey';
import { buildBoard } from './rewards';
import { Scene, sceneAt } from './syllabus';

/**
 * Conquistas antigas que nao tem equivalente nos carimbos derivados da
 * jornada. As de sessao e de sequencia ja saem de la, e repeti-las daria dois
 * carimbos para o mesmo feito.
 */
const STAMP_ACHIEVEMENTS = new Set(['WORDS_100', 'WORDS_1000', 'FIRST_CONVERSATION', 'FIRST_PROMOTION']);

/** O que o jogo guarda no plano da sessao (`plan.game`). */
function gameOf(plan: unknown): { bestCombo: number; choice?: string } {
  const game = (plan as { game?: { bestCombo?: unknown; choice?: unknown } } | null)?.game;
  return {
    bestCombo: typeof game?.bestCombo === 'number' ? game.bestCombo : 0,
    choice: typeof game?.choice === 'string' ? game.choice : undefined,
  };
}

/**
 * Blocos que atravessam os idiomas (ou que nao sao de idioma nenhum) ficam
 * gravados sob o idioma prioritario so por convencao: contar a nota deles daria
 * ponto na aposta a uma cidade que nao jogou.
 */
const NOT_A_CITY_BLOCK = new Set(['contrast', 'compare', 'production', 'assessment', 'boss', 'revanche']);

function cityScore(
  activities: Array<{ score: number | null; type: string; language: { code: string } | null }>,
  code: string,
): number | null {
  const scores = activities
    .filter((a) => a.score !== null && a.language?.code === code && !NOT_A_CITY_BLOCK.has(a.type))
    .map((a) => a.score as number);
  return scores.length ? Math.round(scores.reduce((sum, v) => sum + v, 0) / scores.length) : null;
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
        activities: {
          where: { completed: true },
          select: { score: true, type: true, payload: true, language: { select: { code: true } } },
        },
      },
      orderBy: { date: 'asc' },
    });

    return buildJourney(
      sessions.map((s) => ({
        dayKey: appDayKey(s.date),
        completed: s.completed,
        scores: s.activities.filter((a) => a.score !== null).map((a) => a.score as number),
        xpEarned: s.xpEarned,
        bestCombo: gameOf(s.plan).bestCombo,
        choice: gameOf(s.plan).choice,
        skipped: s.activities.filter((a) => a.score === null).length,
        langScores: { en: cityScore(s.activities, 'en'), es: cityScore(s.activities, 'es') },
        bossPassed: s.activities
          .filter((a) => a.type === 'boss' && (a.score ?? 0) >= BOSS_PASS)
          .map((a) => Number((a.payload as { chapter?: unknown } | null)?.chapter))
          .filter((c) => Number.isInteger(c)),
        revancheWon: s.activities.some((a) => a.type === 'revanche' && (a.score ?? 0) >= REVANCHE_PASS),
      })),
      appDayKey(new Date()),
    );
  }

  /**
   * Grava a escolha que o aluno fez na historia ao fim da fase de um dia.
   *
   * Fica no plano da sessao daquele dia, junto do combo: e dado do jogo. A
   * escolha e uma so por fase; refazer nao troca, senao a lembranca ja ganha
   * mudaria de uma visita para outra.
   */
  async choose(userId: string, dayKey: string, option: string) {
    const sessions = await this.prisma.studySession.findMany({
      where: { userId, completed: true },
      select: { id: true, date: true, plan: true },
      orderBy: { date: 'desc' },
      take: 14,
    });
    const session = sessions.find((s) => appDayKey(s.date) === dayKey);
    if (!session) throw new NotFoundException('Fase nao encontrada.');

    const plan = (session.plan as Record<string, unknown> | null) ?? {};
    const game = (plan.game as Record<string, unknown> | undefined) ?? {};
    if (typeof game.choice === 'string') throw new BadRequestException('Esta escolha ja foi feita.');

    await this.prisma.studySession.update({
      where: { id: session.id },
      data: { plan: { ...plan, game: { ...game, choice: option } } as object },
    });
    return { dayKey, choice: option };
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
