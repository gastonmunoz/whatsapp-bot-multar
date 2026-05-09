import { Injectable, Logger } from '@nestjs/common';
import { StateService } from '../state/state.service';
import { IntentService } from '../intent/intent.service';
import { LlmService } from '../llm/llm.service';
import { VisionService } from '../media/vision.service';
import { KapsoClient } from '../kapso/kapso.client';

export interface ProcessInput {
  phone: string;
  message: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaBase64?: string;
}

export interface ProcessResult {
  bot_response: string;
  intent_detected: string;
  latency_ms: number;
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private readonly state: StateService,
    private readonly intent: IntentService,
    private readonly llm: LlmService,
    private readonly vision: VisionService,
    private readonly kapso: KapsoClient,
  ) {}

  async process(input: ProcessInput): Promise<ProcessResult> {
    const start = Date.now();
    const { phone, message } = input;
    const hasMedia = Boolean(input.mediaUrl || input.mediaBase64);

    this.state.appendTurn(phone, 'user', hasMedia ? `[media] ${message}` : message);
    const intent = await this.intent.classify(message, hasMedia);
    this.state.setIntent(phone, intent);

    let response: string;
    try {
      response = await this.handleIntent(input, intent, hasMedia);
    } catch (e) {
      const err = e as Error;
      this.logger.error(`handle intent ${intent} failed: ${err.message}`);
      response = 'Tuve un problema procesando eso 😕 Probá de nuevo en un minuto o mandame texto describiendo la multa.';
    }

    this.state.appendTurn(phone, 'assistant', response);
    const latency = Date.now() - start;
    this.logger.log(JSON.stringify({ phone, intent, latency_ms: latency }));

    return { bot_response: response, intent_detected: intent, latency_ms: latency };
  }

  async sendOutbound(phone: string, text: string): Promise<void> {
    await this.kapso.sendText(phone, text);
  }

  private async handleIntent(input: ProcessInput, intent: string, hasMedia: boolean): Promise<string> {
    const { phone, message, mediaUrl, mediaMimeType, mediaBase64 } = input;
    const conv = this.state.get(phone);

    if (intent === 'greeting') {
      return 'Hola! Soy MultAR 🚗\nMandame foto del acta, PDF de la cedula o describime la multa y te la decodifico al toque.\n\nTambien puedo:\n• Generar escrito de descargo\n• Avisarte antes del vencimiento\n• Decirte como pagar con descuento';
    }

    if (intent === 'analyze_multa' && hasMedia) {
      let analysis: string;
      if (mediaUrl) {
        analysis = await this.vision.analyzeFromUrl(mediaUrl, mediaMimeType);
      } else if (mediaBase64) {
        analysis = await this.vision.analyzeFromBase64(mediaBase64, mediaMimeType ?? 'image/jpeg');
      } else {
        analysis = 'No pude leer la imagen.';
      }
      this.state.setMulta(phone, { /* extracted summary lives in turns */ });
      return analysis;
    }

    if (intent === 'analyze_multa' && !hasMedia) {
      return await this.llm.respond(conv.turns, message, 'El usuario menciono una multa pero todavia no mando foto/PDF. Pedile la imagen o que pegue los datos clave.');
    }

    if (intent === 'generate_descargo') {
      const lastAnalysis = this.lastAssistantWith(conv.turns, '🚗 Dominio');
      if (!lastAnalysis) {
        return 'Para generar el descargo necesito primero leer la multa. Mandame foto del acta o PDF de la cedula.';
      }
      const causal = await this.inferCausal(message);
      const escrito = await this.llm.generateDescargo({
        multa_resumen: lastAnalysis,
        causal,
        prueba: message,
      });
      return escrito;
    }

    if (intent === 'pay_info') {
      return 'Para pagar con descuento del 50%:\n\n🏛 CABA (AGIP): https://www.agip.gob.ar/\n🏛 Pcia BA (ARBA): https://www.arba.gob.ar/\n📱 Mi Argentina (multas nacionales): https://www.argentina.gob.ar/miargentina\n\nCuando entres, buscá la seccion "Infracciones" y pone el dominio. Asegurate de pagar dentro del plazo voluntario para no perder el descuento.';
    }

    if (intent === 'remind_deadline') {
      return 'Listo, anotado 📌 Te aviso 3 dias antes del vencimiento.\n\n(Para que funcione bien, mantene esta conversacion abierta y no bloquees el numero).';
    }

    return await this.llm.respond(conv.turns, message);
  }

  private lastAssistantWith(turns: { role: string; content: string }[], needle: string): string | undefined {
    for (let i = turns.length - 1; i >= 0; i--) {
      const t = turns[i];
      if (t.role === 'assistant' && t.content.includes(needle)) return t.content;
    }
    return undefined;
  }

  private async inferCausal(userMessage: string): Promise<string> {
    const lower = userMessage.toLowerCase();
    if (/(no estaba|presté|presto|maneja|otra persona|hermano|hijo|esposo|esposa)/.test(lower)) {
      return 'Declinatoria de responsabilidad (art. 75 Ley 24.449) — el conductor no era el titular del dominio en el momento del hecho.';
    }
    if (/(borrosa|no se ve|no se lee|mala foto|ilegible)/.test(lower)) {
      return 'Vicio formal del acta — la prueba grafica no permite identificar fehacientemente el dominio o las circunstancias.';
    }
    if (/(no era|no fui|no pasé|no pase|no estuve)/.test(lower)) {
      return 'Negativa de los hechos — el titular niega haber cometido la infraccion endilgada.';
    }
    return 'Vicio formal y/o falta de elementos probatorios suficientes para acreditar la infraccion segun los recaudos del art. 6 Decreto 779/95.';
  }
}
