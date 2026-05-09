import { Injectable } from '@nestjs/common';

export interface MultaData {
  dominio?: string;
  lugar?: string;
  fecha_infraccion?: string;
  articulo?: string;
  monto?: number;
  monto_descuento?: number;
  plazo_voluntario?: string;
  jurisdiccion?: 'CABA' | 'PBA' | 'NACIONAL' | 'OTRO';
  impugnable_score?: 'BAJA' | 'MEDIA' | 'ALTA';
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
  ts: number;
}

export interface ConversationState {
  phone: string;
  turns: ConversationTurn[];
  current_intent?: string;
  current_multa?: MultaData;
  pending_descargo?: { causal?: string; prueba?: string };
  reminders: { fecha_iso: string; multa_id: string; sent: boolean }[];
  updated_at: number;
}

const MAX_TURNS = 12;
const MAX_DEDUP = 100;

@Injectable()
export class StateService {
  private readonly conversations = new Map<string, ConversationState>();
  private readonly seenMessageIds: string[] = [];
  private readonly seenSet = new Set<string>();

  get(phone: string): ConversationState {
    let s = this.conversations.get(phone);
    if (!s) {
      s = { phone, turns: [], reminders: [], updated_at: Date.now() };
      this.conversations.set(phone, s);
    }
    return s;
  }

  appendTurn(phone: string, role: 'user' | 'assistant', content: string): void {
    const s = this.get(phone);
    s.turns.push({ role, content, ts: Date.now() });
    if (s.turns.length > MAX_TURNS) s.turns.splice(0, s.turns.length - MAX_TURNS);
    s.updated_at = Date.now();
  }

  setMulta(phone: string, multa: MultaData): void {
    const s = this.get(phone);
    s.current_multa = { ...(s.current_multa ?? {}), ...multa };
    s.updated_at = Date.now();
  }

  setIntent(phone: string, intent: string): void {
    const s = this.get(phone);
    s.current_intent = intent;
    s.updated_at = Date.now();
  }

  isDuplicate(messageId: string): boolean {
    if (this.seenSet.has(messageId)) return true;
    this.seenMessageIds.push(messageId);
    this.seenSet.add(messageId);
    if (this.seenMessageIds.length > MAX_DEDUP) {
      const old = this.seenMessageIds.shift();
      if (old) this.seenSet.delete(old);
    }
    return false;
  }

  activePhonesCount(): number {
    return this.conversations.size;
  }

  allConversations(): ConversationState[] {
    return Array.from(this.conversations.values());
  }
}
