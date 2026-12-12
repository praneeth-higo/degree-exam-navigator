import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { getPage, isPortalRole, placeholderPhase, roleLabels } from "@/config/nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/button";
import { RoleLink } from "@/components/layout/RoleLink";
import { ProfilePage } from "@/features/auth/components/ProfilePage";
import { adminPages } from "@/features/admin/pages";
import { studentPages } from "@/features/student/pages";
import { teacherPages } from "@/features/teacher/pages";
import { pageHead } from "@/lib/page-head";

/** Screens that are built, by role; every other menu page shows the placeholder. */
const builtPage = (role: string, page: string) => role === "admin" ? adminPages[page] : role === "teacher" ? teacherPages[page] : role === "student" ? studentPages[page] : undefined;

export const Route = createFileRoute("/_authenticated/$role/$page")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  beforeLoad: ({ params }) => {
    if (params.role === "admin" && params.page === "hall-ticket") throw redirect({ to: "/$role/$page", params: { role: "admin", page: "hall-tickets" }, statusCode: 301, replace: true });
    if (!isPortalRole(params.role) || (!getPage(params.role, params.page) && params.page !== "profile")) throw notFound();
  },
  loader: async ({ params, context }) => { await builtPage(params.role, params.page)?.preload(context.queryClient); },
  head: ({ params }) => {
    const role = params.role;
    const label = isPortalRole(role) ? (getPage(role, params.page)?.label ?? "Profile") : "Unavailable";
    const built = params.page === "profile" || Boolean(builtPage(role, params.page));
    return pageHead(`${label} · ${isPortalRole(role) ? roleLabels[role] : "Portal"}`, `${label} in the college examination portal.${built ? "" : ` Planned for ${placeholderPhase}.`}`);
  },
  component: PortalPlaceholder,
});

function PortalPlaceholder() {
  const { role, page } = Route.useParams();
  if (!isPortalRole(role)) return null;
  if (page === "profile") return <ProfilePage />;
  const BuiltPage = builtPage(role, page)?.component;
  if (BuiltPage) return <BuiltPage />;
  const entry = getPage(role, page);
  const label = entry?.label ?? "Profile";
  return <><PageHeader title={label} description={`${roleLabels[role]} portal${entry ? ` · ${entry.id}` : ""}`} />
    <EmptyState title="Built in a later step" description={`${label} is not available yet.`}
      action={<Button variant="outline" asChild><RoleLink portalRole={role} page="dashboard">Back to dashboard</RoleLink></Button>} />
  </>;
}