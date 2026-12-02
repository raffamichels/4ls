import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CefrLevel } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { PromotionService } from '../promotion/promotion.service';
import { goalProgress, levelIndex } from './goals.rules';

@Injectable()
export class GoalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promotion: PromotionService,
  ) {}

  /** A meta ativa com o progresso medido hoje, ou null se nao houver. */
  async current(userId: string) {
    const goal = await this.prisma.goal.findFirst({
      where: { userId, archivedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!goal) return null;

    const gates = await this.promotion.status(userId);
    const gate = gates.find((g) => g.languageCode === goal.languageCode);
    if (!gate) return null; // idioma saiu da matricula: a meta deixa de valer

    const progress = goalProgress({
      currentLevel: gate.currentLevel,
      targetLevel: goal.targetLevel,
      deadline: goal.deadline,
      now: new Date(),
      gate,
    });

    // Cumprir e registrado uma vez so, no primeiro dia em que e verdade.
    if (progress.state === 'achieved' && !goal.achievedAt) {
      await this.prisma.goal.update({ where: { id: goal.id }, data: { achievedAt: new Date() } });
    }

    return {
      id: goal.id,
      languageCode: goal.languageCode,
      languageName: gate.languageName,
      deadline: goal.deadline,
      ...progress,
    };
  }

  /** Define a meta. A anterior e arquivada, nao apagada: o historico fica. */
  async set(userId: string, input: { languageCode: string; targetLevel: string; deadline: string }) {
    const enrolled = await this.prisma.userLanguage.findFirst({
      where: { userId, language: { code: input.languageCode } },
    });
    if (!enrolled) throw new NotFoundException(`Voce nao esta estudando "${input.languageCode}".`);

    if (levelIndex(input.targetLevel) <= levelIndex(enrolled.currentLevel)) {
      throw new BadRequestException(
        `A meta precisa ser acima do seu nivel atual (${enrolled.currentLevel}).`,
      );
    }

    const deadline = new Date(input.deadline);
    if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      throw new BadRequestException('O prazo precisa ser uma data futura.');
    }

    await this.prisma.$transaction([
      this.prisma.goal.updateMany({
        where: { userId, archivedAt: null },
        data: { archivedAt: new Date() },
      }),
      this.prisma.goal.create({
        data: {
          userId,
          languageCode: input.languageCode,
          targetLevel: input.targetLevel as CefrLevel,
          deadline,
        },
      }),
    ]);

    return this.current(userId);
  }
}
