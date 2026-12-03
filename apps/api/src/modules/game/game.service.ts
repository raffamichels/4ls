import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { appDayKey } from '../../common/timezone';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { GamificationService } from '../gamification/gamification.service';
import { BOSS_PASS, buildJourney, JOURNEY_EPOCH, REVANCHE_PASS, REVISIT_PASS } from './journey';
import { buildBoard } from './rewards';
import { buildWallet, CATALOG, milesOfDay, PurchaseRow } from './store';
import { Scene, sceneAt } from './syllabus';

/**
 * Conquistas antigas que nao tem equivalente nos carimbos derivados da
 * jornada. As de sessao e de sequencia ja saem de la, e repeti-las daria dois
 * carimbos para o mesmo feito.
 */
const STAMP_ACHIEVEMENTS = new Set(['WORDS_100', 'WORDS_1000', 'FIRST_CONVERSATION', 'FIRST_PROMOTION']);

/** O que o jogo guarda no plano da sessao (`plan.game`). */
function gameOf(plan: unknown): { bestCombo: number; choice?: string; misses: Miss[] } {
  const game = (plan as { game?: { bestCombo?: unknown; choice?: unknown; misses?: unknown } } | null)?.game;
  return {
    bestCombo: typeof game?.bestCombo === 'number' ? game.bestCombo : 0,
    choice: typeof game?.choice === 'string' ? game.choice : undefined,
    misses: Array.isArray(game?.misses)
      ? (game.misses as Miss[]).filter(
          (m) => m && typeof m.q === 'string' && typeof m.a === 'string' && (m.lang === 'en' || m.lang === 'es'),
        )
      : [],
  };
}

/** Um erro guardado: o que foi pedido, a resposta certa e o idioma. */
export interface Miss {
  q: string;
  a: string;
  lang: string;
}

/** Itens de uma volta: os erros da fase e, para completar, frases da cena. */
const REVISIT_ITEMS = 6;

/**
 * Blocos que atravessam os idiomas (ou que nao sao de idioma nenhum) ficam
 * gravados sob o idioma prioritario so por convencao: contar a nota deles daria
 * ponto na aposta a uma cidade que nao jogou.
 */
const NOT_A_CITY_BLOCK = new Set(['contrast', 'compare', 'production', 'assessment', 'boss', 'revanche', 'revisit']);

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
    const [journey, streak, achievements, purchases] = await Promise.all([
      this.journey(userId),
      this.prisma.streak.findUnique({ where: { userId } }),
      this.gamification.listAchievements(userId),
      this.purchases(userId),
    ]);

    const today = appDayKey(new Date());
    const wallet = buildWallet(journey, purchases);
    const board = buildBoard(journey, today, {
      daysOff: wallet.folgas.used,
      longestStreak: streak?.longest ?? 0,
      achievements: achievements
        .filter((a) => STAMP_ACHIEVEMENTS.has(a.code))
        .map((a) => ({ code: a.code, name: a.name, description: a.description, unlocked: a.unlocked })),
    });
    return {
      ...journey,
      ...board,
      miles: { balance: wallet.balance, today: milesOfDay(journey, today), daysOff: wallet.folgas.held },
      owned: wallet.items.filter((i) => i.kind !== 'folga' && i.owned > 0).map((i) => i.id),
    };
  }

  /**
   * As compras da loja. Sem a tabela (banco ainda nao migrado) a loja abre
   * vazia em vez de derrubar o mapa inteiro.
   */
  private async purchases(userId: string): Promise<PurchaseRow[]> {
    try {
      return await this.prisma.storePurchase.findMany({
        where: { userId },
        select: { item: true, cost: true, usedOn: true },
      });
    } catch {
      return [];
    }
  }

  async wallet(userId: string) {
    const [journey, purchases] = await Promise.all([this.journey(userId), this.purchases(userId)]);
    return buildWallet(journey, purchases);
  }

  /** Compra um item da loja com milhas. O saldo e conferido aqui, nao na tela. */
  async buy(userId: string, itemId: string) {
    const item = CATALOG.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Item nao encontrado.');

    const wallet = await this.wallet(userId);
    const entry = wallet.items.find((i) => i.id === itemId);
    if (!entry?.canBuy) throw new BadRequestException(entry?.why ?? 'Nao da para comprar agora.');

    await this.prisma.storePurchase.create({ data: { userId, item: item.id, cost: item.cost } });
    return this.wallet(userId);
  }

  /**
   * O diario de viagem: uma pagina por fase jogada, da mais nova para a mais
   * antiga, com o que a fase ensinou nas duas cidades e o que escapou nela.
   */
  async diary(userId: string) {
    const [journey, sessions] = await Promise.all([this.journey(userId), this.gameSessions(userId)]);
    const byDay = new Map(sessions.map((s) => [appDayKey(s.date), gameOf(s.plan)]));
    const today = appDayKey(new Date());

    return {
      pages: [...journey.fases].reverse().map((fase) => {
        const scene = sceneAt(fase.index);
        const misses = byDay.get(fase.dayKey)?.misses ?? [];
        return {
          index: fase.index,
          chapter: fase.chapter,
          step: fase.step,
          dayKey: fase.dayKey,
          stars: fase.stars,
          score: fase.score,
          winner: fase.winner,
          choice: fase.choice,
          revisited: fase.revisited,
          // A fase de hoje ainda nao e uma volta; fase sem cena e sem erro nao tem o que cobrar.
          canRevisit: fase.dayKey !== today && (misses.length > 0 || (scene?.words.length ?? 0) > 0),
          scene: scene
            ? {
                key: scene.key,
                title: scene.title,
                shared: scene.shared,
                en: { city: scene.en.city, place: scene.en.place },
                es: { city: scene.es.city, place: scene.es.place },
                words: scene.words.map((w) => ({
                  gloss: w.gloss,
                  pt: w.en.translation,
                  en: { term: w.en.term, example: w.en.example },
                  es: { term: w.es.term, example: w.es.example },
                })),
              }
            : null,
          misses,
        };
      }),
    };
  }

  /**
   * O que a volta a uma fase antiga cobra: primeiro o que o aluno errou nela,
   * depois frases da cena daquela fase, alternando as cidades, ate fechar a
   * conta. Nada e gerado: tudo ja passou pela tela dele.
   */
  async revisitPayload(userId: string, dayKey: string): Promise<{ dayKey: string; index: number; misses: Miss[] }> {
    const [journey, sessions] = await Promise.all([this.journey(userId), this.gameSessions(userId)]);
    const fase = journey.fases.find((f) => f.dayKey === dayKey);
    if (!fase) throw new NotFoundException('Fase nao encontrada.');
    if (fase.dayKey === appDayKey(new Date())) throw new BadRequestException('A fase de hoje ainda nao e uma volta.');

    const session = sessions.find((s) => appDayKey(s.date) === dayKey);
    const items: Miss[] = [...(session ? gameOf(session.plan).misses : [])];
    const have = new Set(items.map((m) => m.a));

    const scene = sceneAt(fase.index);
    for (const [i, word] of (scene?.words ?? []).entries()) {
      if (items.length >= REVISIT_ITEMS) break;
      const lang = i % 2 === 0 ? 'en' : 'es';
      const side = word[lang];
      if (have.has(side.example)) continue;
      items.push({ q: side.translation, a: side.example, lang });
      have.add(side.example);
    }

    if (items.length === 0) throw new BadRequestException('Esta fase nao tem o que cobrar.');
    return { dayKey, index: fase.index, misses: items.slice(0, REVISIT_ITEMS) };
  }

  /** Os planos das sessoes da jornada, para ler o que o jogo guardou neles. */
  private gameSessions(userId: string) {
    return this.prisma.studySession.findMany({
      where: {
        userId,
        completed: true,
        date: { gte: new Date(new Date(`${JOURNEY_EPOCH}T00:00:00Z`).getTime() - 86_400_000) },
      },
      select: { date: true, plan: true },
      orderBy: { date: 'asc' },
    });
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
        missCount: gameOf(s.plan).misses.length,
        revisited: s.activities
          .filter((a) => a.type === 'revisit' && (a.score ?? 0) >= REVISIT_PASS)
          .map((a) => (a.payload as { dayKey?: unknown } | null)?.dayKey)
          .filter((d): d is string => typeof d === 'string'),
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
