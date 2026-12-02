import { Module } from '@nestjs/common';
import { ErrorsModule } from '../errors/errors.module';
import { StudyModule } from '../study/study.module';
import { VocabularyModule } from '../vocabulary/vocabulary.module';
import { LiveController } from './live.controller';
import { LiveService } from './live.service';
import { TutorController } from './tutor.controller';
import { TutorService } from './tutor.service';

@Module({
  imports: [ErrorsModule, VocabularyModule, StudyModule],
  controllers: [TutorController, LiveController],
  providers: [TutorService, LiveService],
  exports: [TutorService],
})
export class TutorModule {}
