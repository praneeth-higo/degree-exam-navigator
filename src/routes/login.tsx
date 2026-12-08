import { createFileRoute } from '@tanstack/react-router';
import type { PortalRole } from '@/lib/portal-types';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { parseLoginDoor } from '@/features/auth/api/login-doors';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { reason?: string; role?: PortalRole } => {
    const role = parseLoginDoor(search['role']);
    return { ...(search['reason'] === 'inactive' ? { reason: 'inactive' } : {}), ...(role ? { role } : {}) };
  },
  head: () => pageHead('Sign in', 'Sign in to your college examination account as a student, employee or administrator.'),
  component: Login,
});
function Login() {
  const { reason, role } = Route.useSearch();
  return <AuthFrame><LoginForm key={role ?? 'any'} {...(role ? { door: role } : {})} notice={reason === 'inactive' ? 'Your account is inactive. Contact the examination office.' : ''} /></AuthFrame>;
}
