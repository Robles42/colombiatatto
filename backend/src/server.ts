import { env } from './config/env.js'; import { openDatabase } from './db/database.js';
import { buildApp } from './app.js'; import { startReminderScheduler } from './jobs/reminderScheduler.js';
import { CloudApiWhatsAppProvider } from './providers/whatsapp/CloudApiProvider.js'; import { EvolutionQrWhatsAppProvider } from './providers/whatsapp/EvolutionQrProvider.js'; import { MockWhatsAppProvider } from './providers/whatsapp/MockProvider.js';
import { AppointmentRepository } from './db/appointments.js';
const db=openDatabase(env.DATABASE_PATH);
const provider=env.WHATSAPP_PROVIDER==='evolution'?new EvolutionQrWhatsAppProvider(env.EVOLUTION_BASE_URL,env.EVOLUTION_API_KEY,env.EVOLUTION_INSTANCE):env.WHATSAPP_PROVIDER==='mock'?new MockWhatsAppProvider():new CloudApiWhatsAppProvider(env.WHATSAPP_PHONE_NUMBER_ID,env.WHATSAPP_ACCESS_TOKEN);
const app=await buildApp({db,provider});startReminderScheduler(new AppointmentRepository(db),provider,env,db);
await app.listen({port:env.PORT,host:'0.0.0.0'});
