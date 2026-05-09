import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { HealthController } from './health/health.controller';
import { WebhookController } from './webhook/webhook.controller';
import { WebhookService } from './webhook/webhook.service';
import { StateService } from './state/state.service';
import { IntentService } from './intent/intent.service';
import { LlmService } from './llm/llm.service';
import { VisionService } from './media/vision.service';
import { KapsoClient } from './kapso/kapso.client';
import { ReminderService } from './reminder/reminder.service';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [HealthController, WebhookController],
  providers: [
    WebhookService,
    StateService,
    IntentService,
    LlmService,
    VisionService,
    KapsoClient,
    ReminderService,
  ],
})
export class AppModule {}
