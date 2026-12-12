import { z } from 'zod';
export const addUserSchema = z.object({
  full_name: z.string().trim().min(1, 'Enter a full name.').max(120),
  email: z.email('Enter a valid email address.').trim().toLowerCase(),
  role: z.enum(['teacher', 'admin'], { error: 'Add user supports only Teacher and Admin. Create students in Master data using Add, Import, or Create logins.' }),
  password: z.string().min(8, 'Use at least 8 characters.').max(72),
});
export const setStatusSchema = z.object({ targetId: z.uuid(), active: z.boolean() });
export type AddUserInput = z.infer<typeof addUserSchema>;
