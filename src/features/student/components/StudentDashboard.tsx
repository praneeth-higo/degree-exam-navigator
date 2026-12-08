import { RoleDashboard } from "@/components/layout/RoleDashboard";
import { studentDashboard } from "@/mocks/dashboards";
import { studentExams } from "@/mocks/exams";

export function StudentDashboard() {
  return <RoleDashboard role="student" data={studentDashboard} exams={studentExams} />;
}