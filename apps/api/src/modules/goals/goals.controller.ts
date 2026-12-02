import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { IsDateString, IsIn, IsString } from 'class-validator';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { CEFR_ORDER } from '../promotion/promotion.rules';
import { GoalsService } from './goals.service';

class SetGoalDto {
  @IsString() languageCode!: string;
  @IsIn([...CEFR_ORDER]) targetLevel!: string;
  @IsDateString() deadline!: string;
}

@UseGuards(JwtAuthGuard)
@Controller('goals')
export class GoalsController {
  constructor(private readonly service: GoalsService) {}

  @Get('current')
  current(@CurrentUser('id') userId: string) {
    return this.service.current(userId);
  }

  @Put()
  set(@CurrentUser('id') userId: string, @Body() dto: SetGoalDto) {
    return this.service.set(userId, dto);
  }
}
