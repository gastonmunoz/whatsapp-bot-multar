import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('MultAR webhook (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.KAPSO_WEBHOOK_SECRET = '';
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / returns ok health', async () => {
    const res = await request(app.getHttpServer()).get('/');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.bot).toBe('MultAR');
  });

  it('POST /api/test rejects empty body', async () => {
    const res = await request(app.getHttpServer()).post('/api/test').send({});
    expect(res.status).toBe(400);
  });

  it('POST /api/test returns greeting for "hola" without calling LLM heavy paths', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/test')
      .send({ phone: '+5491150000000', message: 'hola' });
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.bot_response).toBe('string');
    expect(res.body.bot_response.length).toBeGreaterThan(0);
    expect(res.body.intent_detected).toBe('greeting');
  });
});
