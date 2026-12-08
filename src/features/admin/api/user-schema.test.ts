import { describe, expect, it } from 'vitest';
import { addUserSchema } from './user-schema';
const account = { full_name: 'Test account', email: 'test@example.invalid', role: 'student', password: 'TestPassword123' };
describe('Account input validation', () => {
  it('allows only admin, teacher and student roles', () => { for (const role of ['admin', 'teacher', 'student']) expect(addUserSchema.safeParse({ ...account, role }).success).toBe(true); expect(addUserSchema.safeParse({ ...account, role: 'superadmin' }).success).toBe(false); });
  it('rejects invalid account emails', () => expect(addUserSchema.safeParse({ ...account, email: 'not-an-email' }).success).toBe(false));
});
