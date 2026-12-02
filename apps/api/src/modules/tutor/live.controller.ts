import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { LiveService } from './live.service';

class StartLiveDto {
  @IsString() languageCode!: string;
}

class LiveTurnDto {
  @IsIn(['user', 'assistant']) role!: 'user' | 'assistant';
  @IsString() @MaxLength(4000) content!: string;
}

class FinishLiveDto {
  @IsArray()
  @ArrayMaxSize(400)
  @ValidateNested({ each: true })
  @Type(() => LiveTurnDto)
  turns!: LiveTurnDto[];

  @IsInt() @Min(0) @Max(4 * 3600) seconds!: number;
}

/** Conversa ao vivo por voz. O audio vai direto do navegador para a OpenAI. */
@UseGuards(JwtAuthGuard)
@Controller('tutor/live')
export class LiveController {
  constructor(private readonly service: LiveService) {}

  @Get('status')
  status() {
    return this.service.status();
  }

  /** Cria a conversa e devolve o token temporario da sessao em tempo real. */
  @Post('start')
  start(@CurrentUser('id') userId: string, @Body() dto: StartLiveDto) {
    return this.service.start(userId, dto.languageCode);
  }

  /** Grava a transcricao e avalia as falas do aluno. */
  @Post(':id/finish')
  finish(@CurrentUser('id') userId: string, @Param('id') id: string, @Body() dto: FinishLiveDto) {
    return this.service.finish(userId, id, dto.turns, dto.seconds);
  }
}
