import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { StudentDashboard } from "@/features/student/components/StudentDashboard";
import { pageHead } from "@/lib/page-head";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => pageHead("Student dashboard", "Student examination overview, upcoming exams, academic performance and activity."),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <AppShell role="student"><StudentDashboard /></AppShell>;
}
