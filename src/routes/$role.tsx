import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { isPortalRole } from "@/config/nav";

export const Route = createFileRoute("/$role")({
  beforeLoad: ({ params }) => { if (!isPortalRole(params.role)) throw notFound(); },
  component: PortalLayout,
});

function PortalLayout() {
  const { role } = Route.useParams();
  if (!isPortalRole(role)) return null;
  return <AppShell role={role}><Outlet /></AppShell>;
}