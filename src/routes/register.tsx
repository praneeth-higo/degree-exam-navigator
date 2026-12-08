import { createFileRoute } from '@tanstack/react-router';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/register')({
  validateSearch: (search: Record<string, unknown>): { role?: 'teacher' } => search['role'] === 'teacher' ? { role: 'teacher' } : {},
  head: () => pageHead('Register', 'Register for the college Exam Management System with your college email as a student or employee.'),
  component: Register,
});
function Register() {
  const { role } = Route.useSearch();
  return <AuthFrame><RegisterForm key={role ?? 'student'} door={role ?? 'student'} /></AuthFrame>;
}
