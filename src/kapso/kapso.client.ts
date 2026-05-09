import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class KapsoClient {
  private readonly logger = new Logger(KapsoClient.name);

  async sendText(phone: string, text: string): Promise<void> {
    const apiKey = process.env.KAPSO_API_KEY;
    const baseUrl = process.env.KAPSO_BASE_URL ?? 'https://api.kapso.ai';
    if (!apiKey) {
      this.logger.warn('KAPSO_API_KEY missing — skipping outbound send');
      return;
    }
    try {
      await axios.post(
        `${baseUrl}/v1/messages`,
        { to: phone, type: 'text', text: { body: text } },
        {
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          timeout: 10000,
        },
      );
    } catch (e) {
      const err = e as { message?: string };
      this.logger.error(`kapso send failed: ${err.message ?? 'unknown'}`);
    }
  }
}
