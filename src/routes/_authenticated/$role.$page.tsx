import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPage, isPortalRole, placeholderPhase, roleLabels } from "@/config/nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/button";
import { RoleLink } from "@/components/layout/RoleLink";
import { ProfilePage } from "@/features/auth/components/ProfilePage";
import { UsersPage } from "@/features/admin/components/UsersPage";
import { usersOptions } from "@/features/admin/api/users-options";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/$role/$page")({
  beforeLoad: ({ params }) => {
    if (!isPortalRole(params.role) || (!getPage(params.role, params.page) && params.page !== "profile")) throw notFound();
  },
  loader: async ({ params, context }) => { if (params.role === "admin" && params.page === "users") await context.queryClient.ensureQueryData(usersOptions()); },
  head: ({ params }) => {
    const role = params.role;
    const label = isPortalRole(role) ? (getPage(role, params.page)?.label ?? "Profile") : "Unavailable";
    return pageHead(`${label} · ${isPortalRole(role) ? roleLabels[role] : "Portal"}`, `${label} in the college examination portal. Planned for ${placeholderPhase}.`);
  },
  component: PortalPlaceholder,
});

function PortalPlaceholder() {
  const { role, page } = Route.useParams();
  if (!isPortalRole(role)) return null;
  if (page === "profile") return <ProfilePage />;
  if (role === "admin" && page === "users") return <UsersPage />;
  const entry = getPage(role, page);
  const label = entry?.label ?? "Profile";
  return <><PageHeader title={label} description={`${roleLabels[role]} portal${entry ? ` · ${entry.id}` : ""}`} />
    <EmptyState title={`${label} is coming next`} description={`Planned for ${placeholderPhase}. This section is not available in Phase 0.`}
      action={<Button variant="outline" asChild><RoleLink portalRole={role} page="dashboard">Back to dashboard</RoleLink></Button>} />
  </>;
}