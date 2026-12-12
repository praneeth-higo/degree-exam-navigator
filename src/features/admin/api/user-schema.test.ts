import { describe, expect, it } from 'vitest';
import { addUserSchema } from './user-schema';
const account = { full_name: 'Test account', email: 'test@example.invalid', role: 'teacher', password: 'TestPassword123' };
describe('Account input validation', () => {
  it('allows only Teacher and Admin accounts', () => { for (const role of ['admin', 'teacher']) expect(addUserSchema.safeParse({ ...account, role }).success).toBe(true); expect(addUserSchema.safeParse({ ...account, role: 'superadmin' }).success).toBe(false); });
  it('rejects student creation with directions to Master data', () => { const result = addUserSchema.safeParse({ ...account, role: 'student' }); expect(result.success).toBe(false); if (!result.success) expect(result.error.issues[0]?.message).toContain('Create students in Master data'); });
  it('rejects invalid account emails', () => expect(addUserSchema.safeParse({ ...account, email: 'not-an-email' }).success).toBe(false));
});
