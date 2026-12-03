import { Injectable } from '@nestjs/common';
import { appDayKey } from '../../common/timezone';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { buildJourney, JOURNEY_EPOCH } from './journey';
import { Scene, sceneAt } from './syllabus';

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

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
        activities: { where: { completed: true, score: { not: null } }, select: { score: true } },
      },
      orderBy: { date: 'asc' },
    });

    return buildJourney(
      sessions.map((s) => ({
        dayKey: appDayKey(s.date),
        completed: s.completed,
        scores: s.activities.map((a) => a.score as number),
        xpEarned: s.xpEarned,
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
