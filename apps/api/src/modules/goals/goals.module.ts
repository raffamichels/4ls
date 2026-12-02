import { Module } from '@nestjs/common';
import { PromotionModule } from '../promotion/promotion.module';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';

@Module({
  imports: [PromotionModule],
  controllers: [GoalsController],
  providers: [GoalsService],
})
export class GoalsModule {}
