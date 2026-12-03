import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { PRACTICABLE_TYPES } from './mission.engine';
import { StudyService } from './study.service';

class CompleteActivityDto {
  @IsNumber() @Min(0) durationSeconds!: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) score?: number;
}

class MissDto {
  /** O que foi pedido (o enunciado, ou a traducao a montar). */
  @IsString() @MaxLength(240) q!: string;
  /** A resposta certa. */
  @IsString() @MaxLength(240) a!: string;
  @IsIn(['en', 'es']) lang!: string;
}

class CompleteSessionDto {
  /** Maior sequencia de acertos da sessao, contada no aparelho. */
  @IsOptional() @IsInt() @Min(0) @Max(999) bestCombo?: number;
  /** O que ele errou hoje: volta amanha como revanche. */
  @IsOptional() @IsArray() @ArrayMaxSize(6) @ValidateNested({ each: true }) @Type(() => MissDto)
  misses?: MissDto[];
}

class PracticeDto {
  @IsString() languageCode!: string;
  @IsIn([...PRACTICABLE_TYPES]) type!: string;
  @IsOptional() @IsNumber() @Min(3) @Max(20) minutes?: number;
  /** So para a prova do capitulo (`boss`): qual capitulo ela cobra. */
  @IsOptional() @IsInt() @Min(0) @Max(999) chapter?: number;
  /** So para a volta (`revisit`): o dia da fase antiga. */
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) dayKey?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('study')
export class StudyController {
  constructor(private readonly service: StudyService) {}

  /** Sessao de hoje (cria na primeira chamada do dia). */
  @Get('today')
  today(@CurrentUser('id') userId: string, @Query('ai') ai?: string) {
    return this.service.todaySession(userId, ai === 'true');
  }

  @Get('history')
  history(@CurrentUser('id') userId: string, @Query('limit') limit?: string) {
    return this.service.history(userId, limit ? Number(limit) : 30);
  }

  /** Adiciona um bloco escolhido pelo aluno a sessao de hoje. */
  @Post('practice')
  practice(@CurrentUser('id') userId: string, @Body() dto: PracticeDto) {
    return this.service.addPractice(userId, dto);
  }

  @Post('activities/:id/complete')
  completeActivity(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: CompleteActivityDto,
  ) {
    return this.service.completeActivity(userId, id, dto);
  }

  @Post('sessions/:id/complete')
  completeSession(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: CompleteSessionDto,
  ) {
    return this.service.completeSession(userId, id, {
      bestCombo: dto?.bestCombo ?? 0,
      misses: (dto?.misses ?? []).map((m) => ({ q: m.q, a: m.a, lang: m.lang })),
    });
  }
}
