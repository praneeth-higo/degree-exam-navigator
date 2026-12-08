import { z } from 'zod';
export const passwordSchema = z.object({
  password: z.string().min(8, 'Use at least 8 characters.').max(72, 'Use no more than 72 characters.'),
  current_password: z.string().optional(),
});
