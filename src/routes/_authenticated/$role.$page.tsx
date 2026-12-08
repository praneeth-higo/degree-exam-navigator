import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPage, isPortalRole, placeholderPhase, roleLabels } from "@/config/nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/button";
import { RoleLink } from "@/components/layout/RoleLink";
import { ProfilePage } from "@/features/auth/components/ProfilePage";
import { adminPages } from "@/features/admin/pages";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/$role/$page")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  beforeLoad: ({ params }) => {
    if (!isPortalRole(params.role) || (!getPage(params.role, params.page) && params.page !== "profile")) throw notFound();
  },
  loader: async ({ params, context }) => { if (params.role === "admin") await adminPages[params.page]?.preload(context.queryClient); },
  head: ({ params }) => {
    const role = params.role;
    const label = isPortalRole(role) ? (getPage(role, params.page)?.label ?? "Profile") : "Unavailable";
    const built = params.page === "profile" || (role === "admin" && params.page in adminPages);
    return pageHead(`${label} · ${isPortalRole(role) ? roleLabels[role] : "Portal"}`, `${label} in the college examination portal.${built ? "" : ` Planned for ${placeholderPhase}.`}`);
  },
  component: PortalPlaceholder,
});

function PortalPlaceholder() {
  const { role, page } = Route.useParams();
  if (!isPortalRole(role)) return null;
  if (page === "profile") return <ProfilePage />;
  const AdminPage = role === "admin" ? adminPages[page]?.component : undefined;
  if (AdminPage) return <AdminPage />;
  const entry = getPage(role, page);
  const label = entry?.label ?? "Profile";
  return <><PageHeader title={label} description={`${roleLabels[role]} portal${entry ? ` · ${entry.id}` : ""}`} />
    <EmptyState title={`${label} is coming next`} description={`Planned for ${placeholderPhase}. This section is not available yet.`}
      action={<Button variant="outline" asChild><RoleLink portalRole={role} page="dashboard">Back to dashboard</RoleLink></Button>} />
  </>;
}