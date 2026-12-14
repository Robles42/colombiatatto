import { beforeEach, expect, it } from 'vitest';
import supertest from 'supertest';
import { createHmac } from 'node:crypto';
import { openDatabase } from '../src/db/database.js';
import { AppointmentRepository } from '../src/db/appointments.js';
import { MockWhatsAppProvider } from '../src/providers/whatsapp/MockProvider.js';
import { runReminderBatch } from '../src/jobs/reminderScheduler.js';
import { buildApp } from '../src/app.js';

const config = {
  NODE_ENV: 'test', PORT: 3000, DATABASE_PATH: ':memory:', JWT_SECRET: 'test-secret-long-enough', STUDIO_ADMIN_PIN: '4321',
  STUDIO_NAME: 'ColombiaTatto', STUDIO_TIMEZONE: 'America/Mazatlan', STUDIO_ADDRESS: 'Calle 1', STUDIO_MAPS_URL: 'https://maps.example',
  STUDIO_OWNER_PHONE: '+526671234567', DEFAULT_COUNTRY_CODE: '+52', REMINDER_HOURS_BEFORE: 24, WHATSAPP_PROVIDER: 'mock',
  WHATSAPP_APP_SECRET: 'testsecret', WHATSAPP_VERIFY_TOKEN: 'verify', WHATSAPP_PHONE_NUMBER_ID: '', WHATSAPP_ACCESS_TOKEN: '',
  EVOLUTION_BASE_URL: '', EVOLUTION_API_KEY: '', EVOLUTION_INSTANCE: '', VERIFY_WEBHOOK_SIGNATURE: true
} as const;

let db: ReturnType<typeof openDatabase>;
let repo: AppointmentRepository;
let provider: MockWhatsAppProvider;

beforeEach(() => {
  db = openDatabase(':memory:');
  repo = new AppointmentRepository(db);
  provider = new MockWhatsAppProvider();
});

it('no duplica recordatorio en ejecuciones concurrentes/secuenciales', async () => {
  repo.create({ client_name: 'Ana', phone_e164: '+526671234567', appointment_at_utc: '2026-12-15T12:00:00.000Z', concept: 'Tatuaje', deposit_amount: 0 });
  const now = new Date('2026-12-14T12:00:00.000Z');
  await runReminderBatch(repo, provider, config as never, db, now);
  await runReminderBatch(repo, provider, config as never, db, now);
  expect(provider.sent).toHaveLength(1);
});

async function postWebhook(app: Awaited<ReturnType<typeof buildApp>>, payload: Buffer, signature: string): Promise<{ body: Record<string, unknown>; statusCode: number }> {
  await app.ready();
  try {
    const response = await supertest(app.server)
      .post('/webhooks/whatsapp')
      .set('content-type', 'application/json')
      .set('x-hub-signature-256', signature)
      .send(payload.toString('utf8'));
    return { body: response.body as Record<string, unknown>, statusCode: response.statusCode };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error;
    const response = await app.inject({
      method: 'POST', url: '/webhooks/whatsapp',
      headers: { 'content-type': 'application/json', 'x-hub-signature-256': signature },
      payload: payload.toString('utf8')
    });
    return { body: response.json() as Record<string, unknown>, statusCode: response.statusCode };
  }
}

function payloadFor(id: string, text: string): Buffer {
  return Buffer.from(JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ id, from: '526671234567', text: { body: text } }] } }] }] }));
}

it('procesa confirmación, reagenda, alerta al dueño y deduplica webhooks', async () => {
  const app = await buildApp({ db, provider, env: config as never });
  const firstPayload = payloadFor('m1', 'Confirmo!');
  const firstSignature = `sha256=${createHmac('sha256', 'testsecret').update(firstPayload).digest('hex')}`;
  repo.create({ client_name: 'Ana', phone_e164: '+526671234567', appointment_at_utc: '2026-12-15T12:00:00.000Z', concept: 'Tatuaje', deposit_amount: 0 });
  await postWebhook(app, firstPayload, firstSignature);
  expect(repo.list('all')[0]?.status).toBe('confirmed');

  const secondPayload = payloadFor('m2', 'necesito reagendar');
  const secondSignature = `sha256=${createHmac('sha256', 'testsecret').update(secondPayload).digest('hex')}`;
  await postWebhook(app, secondPayload, secondSignature);
  expect(repo.list('all')[0]?.status).toBe('reschedule_requested');
  expect(provider.sent.some((message) => message.to === config.STUDIO_OWNER_PHONE)).toBe(true);

  const duplicate = await postWebhook(app, secondPayload, secondSignature);
  expect(duplicate.body.status).toBe('duplicate');
  await app.close();
});

it('rechaza firma HMAC inválida', async () => {
  const app = await buildApp({ db, provider, env: { ...config, NODE_ENV: 'production' } as never });
  const response = await postWebhook(app, Buffer.from(JSON.stringify({ entry: [] })), 'sha256=bad');
  expect(response.statusCode).toBe(401);
  await app.close();
});
