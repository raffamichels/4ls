import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';
import { timingSafeEqual } from 'node:crypto';
import { CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

class SubscriptionKeysDto {
  @IsString() @MaxLength(200) p256dh!: string;
  @IsString() @MaxLength(100) auth!: string;
}

export class SubscribeDto {
  @IsUrl({ protocols: ['https'], require_tld: false }) @MaxLength(1000) endpoint!: string;
  @ValidateNested() @Type(() => SubscriptionKeysDto) keys!: SubscriptionKeysDto;
  /**
   * O `PushSubscription.toJSON()` do navegador manda este campo (quase sempre
   * null). Sem declara-lo, o `forbidNonWhitelisted` recusava a inscricao.
   */
  @IsOptional() expirationTime?: number | null;
}

class UnsubscribeDto {
  @IsString() endpoint!: string;
}

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get('public-key')
  publicKey() {
    return this.service.publicKey();
  }

  @Get('status')
  status(@CurrentUser('id') userId: string, @Query('endpoint') endpoint?: string) {
    return this.service.status(userId, endpoint);
  }

  @Post('subscribe')
  subscribe(@CurrentUser('id') userId: string, @Body() dto: SubscribeDto) {
    return this.service.subscribe(userId, dto);
  }

  @Delete('subscribe')
  unsubscribe(@CurrentUser('id') userId: string, @Body() dto: UnsubscribeDto) {
    return this.service.unsubscribe(userId, dto.endpoint);
  }

  @Post('test')
  test(@CurrentUser('id') userId: string) {
    return this.service.test(userId);
  }
}

class CronQueryDto {
  @IsOptional() @IsIn(['daily', 'rescue']) kind?: 'daily' | 'rescue';
}

/**
 * Chamado pelo cron da Vercel, nao pelo app. A Vercel manda
 * `Authorization: Bearer <CRON_SECRET>` sozinha quando a variavel existe no
 * projeto; sem ela (ou com outro valor) a rota recusa -- senao qualquer um
 * dispararia notificacao para todo mundo.
 */
@Controller('cron')
export class CronController {
  constructor(
    private readonly service: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  @Get('reminder')
  reminder(@Headers('authorization') authorization: string | undefined, @Query() query: CronQueryDto) {
    const secret = this.config.get<string>('CRON_SECRET', '');
    const expected = Buffer.from(`Bearer ${secret}`);
    const given = Buffer.from(authorization ?? '');
    if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new UnauthorizedException();
    }
    return this.service.sendReminders(query.kind ?? 'daily');
  }
}
