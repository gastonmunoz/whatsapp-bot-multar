import { Body, Controller, Headers, HttpException, HttpStatus, Post } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { WebhookService } from './webhook.service';
import { StateService } from '../state/state.service';
import { KapsoInboundPayload, TestRequestBody } from './dto/kapso-payload.dto';

@Controller('api')
export class WebhookController {
  constructor(
    private readonly service: WebhookService,
    private readonly state: StateService,
  ) {}

  @Post('webhook')
  async webhook(
    @Headers('x-kapso-signature') signature: string | undefined,
    @Body() payload: KapsoInboundPayload,
  ) {
    this.verifySignature(signature, payload);
    if (payload.message_id && this.state.isDuplicate(payload.message_id)) {
      return { ok: true, deduped: true };
    }
    const phone = payload.from;
    const text = payload.text ?? '';
    if (!phone) {
      throw new HttpException('missing from', HttpStatus.BAD_REQUEST);
    }
    const media = payload.media?.[0];
    const result = await this.service.process({
      phone,
      message: text,
      mediaUrl: media?.url,
      mediaMimeType: media?.mime_type,
      mediaBase64: media?.base64,
    });
    await this.service.sendOutbound(phone, result.bot_response);
    return { ok: true, intent: result.intent_detected, latency_ms: result.latency_ms };
  }

  @Post('test')
  async test(@Body() body: TestRequestBody) {
    if (!body?.phone || !body?.message) {
      throw new HttpException('phone and message required', HttpStatus.BAD_REQUEST);
    }
    const result = await this.service.process({
      phone: body.phone,
      message: body.message,
      mediaUrl: body.media_url,
      mediaMimeType: body.media_mime_type,
    });
    return { ok: true, ...result };
  }

  private verifySignature(signature: string | undefined, payload: unknown): void {
    const secret = process.env.KAPSO_WEBHOOK_SECRET;
    if (!secret) return;
    if (!signature) {
      throw new HttpException('missing signature', HttpStatus.UNAUTHORIZED);
    }
    const expected = createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new HttpException('invalid signature', HttpStatus.UNAUTHORIZED);
    }
  }
}
