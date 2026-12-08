import { Outlet, createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { AppShell } from '@/components/layout/AppShell';
import { isPortalRole } from '@/config/nav';
import { portalAccess } from '@/features/auth/api/access';
import { identityOptions } from '@/features/auth/api/identity';
import { supabase } from '@/integrations/supabase/client';
export const Route = createFileRoute('/_authenticated/$role')({
  beforeLoad: async ({ params, context }) => {
    if (!isPortalRole(params.role)) throw notFound();
    const identity = await context.queryClient.fetchQuery(identityOptions());
    if (!identity) throw redirect({ to: '/login' });
    const access = portalAccess(identity.profile, params.role);
    if (access === 'inactive') {
      await context.queryClient.cancelQueries(); context.queryClient.clear();
      await supabase.auth.signOut();
      throw redirect({ to: '/login', search: { reason: 'inactive' } });
    }
    if (access === 'change-password') throw redirect({ to: '/change-password' });
    if (access === 'own-dashboard') throw redirect({ to: '/$role/dashboard', params: { role: identity.profile.role } });
  }, component: PortalLayout,
});
function PortalLayout() {
  const { role } = Route.useParams();
  if (!isPortalRole(role)) return null;
  return <AppShell role={role}><Outlet /></AppShell>;
}
