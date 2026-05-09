import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { StateService } from '../state/state.service';
import { KapsoClient } from '../kapso/kapso.client';

@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(
    private readonly state: StateService,
    private readonly kapso: KapsoClient,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM, { timeZone: 'America/Argentina/Buenos_Aires' })
  async checkReminders(): Promise<void> {
    const now = new Date();
    const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    let sent = 0;

    for (const conv of this.state.allConversations()) {
      for (const r of conv.reminders) {
        if (r.sent) continue;
        const due = new Date(r.fecha_iso);
        if (due >= now && due <= in3Days) {
          await this.kapso.sendText(
            conv.phone,
            `⏰ Recordatorio: la multa ${r.multa_id} vence el ${due.toISOString().slice(0, 10)}. Si pagás antes del vencimiento tenés 50% off. Decime "pagar" para pasarte el link.`,
          );
          r.sent = true;
          sent++;
        }
      }
    }
    if (sent > 0) this.logger.log(`reminders sent: ${sent}`);
  }
}
