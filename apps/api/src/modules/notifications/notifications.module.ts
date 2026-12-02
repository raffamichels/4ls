import { Module } from '@nestjs/common';
import { GamificationModule } from '../gamification/gamification.module';
import { StudyModule } from '../study/study.module';
import { CronController, NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [StudyModule, GamificationModule],
  controllers: [NotificationsController, CronController],
  providers: [NotificationsService],
})
export class NotificationsModule {}
