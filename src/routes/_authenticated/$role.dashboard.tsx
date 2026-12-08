import { createFileRoute } from "@tanstack/react-router";
import { StudentDashboard } from "@/features/student/components/StudentDashboard";
import { TeacherDashboard } from "@/features/teacher/components/TeacherDashboard";
import { AdminDashboard } from "@/features/admin/components/AdminDashboard";
import { isPortalRole, roleLabels } from "@/config/nav";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/$role/dashboard")({
  head: ({ params }) => pageHead(`${isPortalRole(params.role) ? roleLabels[params.role] : "Portal"} dashboard`, "Examination schedules, activity and academic metrics for your college portal."),
  component: PortalDashboard,
});

function PortalDashboard() {
  const { role } = Route.useParams();
  if (role === "teacher") return <TeacherDashboard />;
  if (role === "admin") return <AdminDashboard />;
  return <StudentDashboard />;
}