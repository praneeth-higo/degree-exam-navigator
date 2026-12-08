import { RoleDashboard } from "@/components/layout/RoleDashboard";
import { teacherDashboard } from "@/mocks/dashboards";
import { teacherExams } from "@/mocks/exams";

export function TeacherDashboard() {
  return <RoleDashboard role="teacher" data={teacherDashboard} exams={teacherExams} />;
}