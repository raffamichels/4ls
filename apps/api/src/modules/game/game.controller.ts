import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsString, Matches, MaxLength } from 'class-validator';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { GameService } from './game.service';

class ChoiceDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/) dayKey!: string;
  @IsString() @MaxLength(40) option!: string;
}

@UseGuards(JwtAuthGuard)
@Controller('game')
export class GameController {
  constructor(private readonly service: GameService) {}

  @Get('journey')
  journey(@CurrentUser('id') userId: string) {
    return this.service.board(userId);
  }

  @Post('choice')
  choice(@CurrentUser('id') userId: string, @Body() dto: ChoiceDto) {
    return this.service.choose(userId, dto.dayKey, dto.option);
  }
}
