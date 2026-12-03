import { Global, Module } from '@nestjs/common';
import { GamificationModule } from '../gamification/gamification.module';
import { GameController } from './game.controller';
import { GameService } from './game.service';

/**
 * Global: a cena de hoje e lida por todos os modulos que servem conteudo de
 * estudo (can-do, vocabulario, escuta...), e o jogo nao depende de nenhum deles.
 */
@Global()
@Module({
  imports: [GamificationModule],
  controllers: [GameController],
  providers: [GameService],
  exports: [GameService],
})
export class GameModule {}
