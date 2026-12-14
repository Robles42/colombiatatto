import { z } from 'zod';

export const createAppointmentSchema = z.object({
  client_name: z.string().trim().min(1).max(120),
  phone_e164: z.string().min(1),
  appointment_at: z.string().datetime({ offset: true }),
  concept: z.string().trim().min(1).max(1000),
  deposit_amount: z.coerce.number().min(0).default(0)
}).strict();

export type AppointmentFilter = 'upcoming' | 'today' | 'needs_attention' | 'all';
