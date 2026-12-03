import { Global, Module } from '@nestjs/common';
import { GameController } from './game.controller';
import { GameService } from './game.service';

/**
 * Global: a cena de hoje e lida por todos os modulos que servem conteudo de
 * estudo (can-do, vocabulario, escuta...), e o jogo nao depende de nenhum deles.
 */
@Global()
@Module({
  controllers: [GameController],
  providers: [GameService],
  exports: [GameService],
})
export class GameModule {}
