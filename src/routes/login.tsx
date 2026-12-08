import { createFileRoute } from '@tanstack/react-router';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { reason?: string } => search['reason'] === 'inactive' ? { reason: 'inactive' } : {},
  head: () => pageHead('Sign in', 'Sign in to your college examination account as a student, teacher or administrator.'),
  component: Login,
});
function Login() {
  const { reason } = Route.useSearch();
  return <AuthFrame><LoginForm notice={reason === 'inactive' ? 'Your account is inactive. Contact the examination office.' : ''} /></AuthFrame>;
}
