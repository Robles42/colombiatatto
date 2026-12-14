import { z } from 'zod';

export const loginBodySchema = z.object({ pin: z.string().min(1) }).strict();
