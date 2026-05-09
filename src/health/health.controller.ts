import { Controller, Get } from '@nestjs/common';
import { StateService } from '../state/state.service';

const STARTED_AT = Date.now();
const DEPLOYED_AT = new Date().toISOString();

@Controller()
export class HealthController {
  constructor(private readonly state: StateService) {}

  @Get()
  health() {
    return {
      ok: true,
      bot: 'MultAR',
      slug: 'multar',
      office: 'Decodificador de multas de transito AMBA + generador de escritos de descargo',
      version: '0.1.0',
      uptime_seconds: Math.floor((Date.now() - STARTED_AT) / 1000),
      active_phones_in_memory: this.state.activePhonesCount(),
      deployed_at: DEPLOYED_AT,
    };
  }
}
