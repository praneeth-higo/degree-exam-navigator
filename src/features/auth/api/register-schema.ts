import { z } from 'zod';
import { collegeEmailDomain } from '@/config/registration';
export const registerSchema = z.object({
  full_name: z.string().trim().min(1, 'Enter your full name.').max(120, 'Use no more than 120 characters.'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.'))
    .refine((email) => email.endsWith(`@${collegeEmailDomain}`), `Use your college email ending in @${collegeEmailDomain}.`),
  password: z.string().min(8, 'Use at least 8 characters.').max(72, 'Use no more than 72 characters.'),
  role: z.enum(['student', 'teacher']),
});
export type RegisterInput = z.infer<typeof registerSchema>;
