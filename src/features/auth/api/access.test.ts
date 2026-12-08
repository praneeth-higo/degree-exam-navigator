import { describe, expect, it } from 'vitest';
import { portalAccess } from './access';
import type { Profile } from '../types';
const profile: Profile = { id: 'student-id', email: 'student@example.invalid', full_name: 'Test student', is_active: true, must_change_password: false, created_at: '2026-12-08T00:00:00Z', role: 'student' };
describe('Phase 1 portal access', () => {
  it('blocks inactive accounts', () => expect(portalAccess({ ...profile, is_active: false }, 'student')).toBe('inactive'));
  it('requires changing a temporary password before any portal', () => expect(portalAccess({ ...profile, must_change_password: true }, 'admin')).toBe('change-password'));
  it('redirects students from admin to their own dashboard', () => expect(portalAccess(profile, 'admin')).toBe('own-dashboard'));
  it('allows students into their assigned portal', () => expect(portalAccess(profile, 'student')).toBe('allowed'));
  it('redirects teachers from student to their own dashboard', () => expect(portalAccess({ ...profile, role: 'teacher' }, 'student')).toBe('own-dashboard'));
  it('allows administrators into their assigned portal', () => expect(portalAccess({ ...profile, role: 'admin' }, 'admin')).toBe('allowed'));
});
