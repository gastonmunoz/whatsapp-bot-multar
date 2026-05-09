import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { LlmService } from '../llm/llm.service';

@Injectable()
export class VisionService {
  private readonly logger = new Logger(VisionService.name);
  constructor(private readonly llm: LlmService) {}

  async analyzeFromUrl(url: string, mediaType?: string): Promise<string> {
    const res = await axios.get<ArrayBuffer>(url, { responseType: 'arraybuffer', timeout: 15000 });
    const base64 = Buffer.from(res.data).toString('base64');
    const mt = mediaType ?? res.headers['content-type'] ?? 'image/jpeg';
    return this.llm.analyzeMultaImage(base64, String(mt));
  }

  async analyzeFromBase64(base64: string, mediaType: string): Promise<string> {
    return this.llm.analyzeMultaImage(base64, mediaType);
  }
}
