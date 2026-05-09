import { Injectable, Logger } from '@nestjs/common';
import { LlmService } from '../llm/llm.service';
import { INTENTS, IntentName } from './intents.config';

@Injectable()
export class IntentService {
  private readonly logger = new Logger(IntentService.name);

  constructor(private readonly llm: LlmService) {}

  async classify(message: string, hasMedia: boolean): Promise<IntentName> {
    if (hasMedia) return 'analyze_multa';
    const trimmed = message.trim().toLowerCase();
    if (/^(hola|buenas|buen dia|que tal|hey|holis)/.test(trimmed)) return 'greeting';

    const list = INTENTS.map(i => `- ${i.name}: ${i.description}`).join('\n');
    const prompt = `Clasifica el mensaje del usuario en UNA de estas categorias. Responde SOLO el nombre exacto.

Categorias:
${list}

Mensaje del usuario: "${message}"

Responde solo el nombre de la categoria.`;

    try {
      const result = await this.llm.classifyHaiku(prompt);
      const name = result.trim().toLowerCase().replace(/[^a-z_]/g, '');
      const match = INTENTS.find(i => i.name === name);
      if (match) return match.name;
    } catch (e) {
      this.logger.warn(`intent fallback: ${(e as Error).message}`);
    }
    return 'general_question';
  }
}
