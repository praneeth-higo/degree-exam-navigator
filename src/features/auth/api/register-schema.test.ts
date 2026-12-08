import { describe, expect, it } from 'vitest';
import { registerSchema } from './register-schema';
const base = { full_name: 'Asha Rao', password: 'long-enough-1', role: 'student' };
describe('self-registration rules', () => {
  it('accepts a college email like name.edu@college.in', () => {
    expect(registerSchema.safeParse({ ...base, email: 'Name.Edu@College.in' }).success).toBe(true);
  });
  it('refuses emails outside the college', () => {
    expect(registerSchema.safeParse({ ...base, email: 'name@gmail.com' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, email: 'name@college.in.example.com' }).success).toBe(false);
  });
  it('lets only students and employees register, never admins', () => {
    expect(registerSchema.safeParse({ ...base, email: 'a@college.in', role: 'teacher' }).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, email: 'a@college.in', role: 'admin' }).success).toBe(false);
  });
});
