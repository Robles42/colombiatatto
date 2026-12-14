import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000), DATABASE_PATH: z.string().default('./data/colombiatatto.db'),
  JWT_SECRET: z.string().min(16).default('development-secret-change-me'), STUDIO_ADMIN_PIN: z.string().min(4).default('1234'),
  STUDIO_NAME: z.string().default('ColombiaTatto'), STUDIO_TIMEZONE: z.string().default('America/Mazatlan'),
  STUDIO_ADDRESS: z.string().default(''), STUDIO_MAPS_URL: z.string().default(''), STUDIO_OWNER_PHONE: z.string().default(''),
  DEFAULT_COUNTRY_CODE: z.string().default('+52'), REMINDER_HOURS_BEFORE: z.coerce.number().positive().default(24),
  WHATSAPP_PROVIDER: z.enum(['cloud_api', 'evolution', 'mock']).default('cloud_api'), WHATSAPP_APP_SECRET: z.string().default(''),
  WHATSAPP_VERIFY_TOKEN: z.string().default(''), WHATSAPP_PHONE_NUMBER_ID: z.string().default(''), WHATSAPP_ACCESS_TOKEN: z.string().default(''),
  EVOLUTION_BASE_URL: z.string().default(''), EVOLUTION_API_KEY: z.string().default(''), EVOLUTION_INSTANCE: z.string().default(''),
  VERIFY_WEBHOOK_SIGNATURE: z.preprocess((value) => {
    if (value === undefined) return true;
    if (value === 'false' || value === false) return false;
    if (value === 'true' || value === true) return true;
    return value;
  }, z.boolean())
});
export const env = schema.parse(process.env);
export type Environment = typeof env;
