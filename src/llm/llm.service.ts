import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './prompts/system.prompt';
import { ConversationTurn } from '../state/state.service';

const SONNET = 'claude-sonnet-4-5-20250929';
const HAIKU = 'claude-haiku-4-5-20251001';

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private readonly client: Anthropic;

  constructor() {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }

  async classifyHaiku(prompt: string): Promise<string> {
    const res = await this.client.messages.create({
      model: HAIKU,
      max_tokens: 32,
      messages: [{ role: 'user', content: prompt }],
    });
    const block = res.content[0];
    return block.type === 'text' ? block.text : '';
  }

  async respond(
    history: ConversationTurn[],
    userMessage: string,
    extraContext?: string,
  ): Promise<string> {
    const messages = history.slice(-8).map(t => ({
      role: t.role,
      content: t.content,
    }));
    messages.push({ role: 'user', content: userMessage });
    const system = extraContext ? `${SYSTEM_PROMPT}\n\nContexto adicional:\n${extraContext}` : SYSTEM_PROMPT;
    const res = await this.client.messages.create({
      model: SONNET,
      max_tokens: 700,
      system,
      messages,
    });
    const block = res.content[0];
    return block.type === 'text' ? block.text : '';
  }

  async analyzeMultaImage(base64Image: string, mediaType: string): Promise<string> {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
    type Allowed = typeof allowed[number];
    const mt: Allowed = (allowed as readonly string[]).includes(mediaType)
      ? (mediaType as Allowed)
      : 'image/jpeg';
    const res = await this.client.messages.create({
      model: SONNET,
      max_tokens: 800,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mt, data: base64Image },
            },
            {
              type: 'text',
              text: 'Esta es la foto/imagen de un acta o cedula de notificacion de multa. Extrae los datos y devolveme el resumen en el formato exacto que tenes en tu system prompt.',
            },
          ],
        },
      ],
    });
    const block = res.content[0];
    return block.type === 'text' ? block.text : '';
  }

  async generateDescargo(input: {
    multa_resumen: string;
    causal: string;
    prueba?: string;
    titular_dominio?: string;
  }): Promise<string> {
    const prompt = `Genera un escrito de descargo modelo en formato listo para copiar y pegar en TAD GCBA o SUBA Pcia BA.

Datos de la multa:
${input.multa_resumen}

Causal alegada: ${input.causal}
Prueba/argumentacion adicional: ${input.prueba ?? 'el usuario no aporto prueba adicional'}
Titular del dominio: ${input.titular_dominio ?? '[completar por el usuario]'}

Estructura requerida:
1. Encabezado (Sr./a Funcionario, Nro de acta, dominio)
2. Hechos
3. Derecho (citar articulo Ley 24.449 y/o normativa local pertinente)
4. Petitorio
5. Cierre con disclaimer obligatorio que indique que es modelo orientativo y no reemplaza asesoramiento legal profesional.

Maximo 350 palabras. Espanol rioplatense formal.`;
    const res = await this.client.messages.create({
      model: SONNET,
      max_tokens: 900,
      messages: [{ role: 'user', content: prompt }],
    });
    const block = res.content[0];
    return block.type === 'text' ? block.text : '';
  }
}
