import { describe, expect, it } from 'vitest';
import { canEnterDoor, loginDoors, parseLoginDoor } from './login-doors';
describe('login doors', () => {
  it('offers exactly Student, Employee and Admin entries', () => {
    expect(loginDoors.map((door) => door.label)).toEqual(['Student', 'Employee', 'Admin']);
  });
  it('lets an account in only through the entry matching its role', () => {
    expect(canEnterDoor('admin', 'admin')).toBe(true);
    expect(canEnterDoor('student', 'admin')).toBe(false);
    expect(canEnterDoor('teacher', 'student')).toBe(false);
    expect(canEnterDoor('admin', 'teacher')).toBe(false);
  });
  it('ignores unknown entries in the address', () => {
    expect(parseLoginDoor('teacher')).toBe('teacher');
    expect(parseLoginDoor('parent')).toBeUndefined();
  });
});
