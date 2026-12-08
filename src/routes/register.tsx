import { createFileRoute, redirect } from '@tanstack/react-router';
// Self-registration is retired: accounts are created by the admin. Old links land on the matching sign in.
export const Route = createFileRoute('/register')({
  validateSearch: (search: Record<string, unknown>): { role?: 'teacher' } => search['role'] === 'teacher' ? { role: 'teacher' } : {},
  beforeLoad: ({ search }) => { throw redirect({ to: '/login', search: { role: search.role ?? 'student' }, replace: true }); },
});
