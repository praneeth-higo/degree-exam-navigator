import { ClipboardText, CheckCircle, Wallet, ChartBar, UsersThree, PencilSimple, ArrowsClockwise, CalendarDots } from "@phosphor-icons/react";
import type { AdminMetrics, ExamMode, RoleDashboard } from "@/lib/portal-types";

export const examTerm = "Nov 2026 exams";
export const studentDashboard: RoleDashboard = {
  name: "Ananya Sharma",
  greeting: "A little preparation. A lot of possibility.",
  subtitle: "Your semester is taking shape. Stay on top of what’s next.",
  stats: [
    { label: "Registered exams", value: "06", detail: "Semester V · B.Sc. Computer Science", icon: ClipboardText },
    { label: "Exams completed", value: "02", detail: "4 more on your schedule", icon: CheckCircle },
    { label: "Fees paid", value: "₹2,400", detail: "All payments up to date", icon: Wallet },
    { label: "Last semester CGPA", value: "8.6", detail: "+0.4 from Semester III", icon: ChartBar },
  ],
  chart: [
    { name: "Sem I", value: 7.4 }, { name: "Sem II", value: 7.8 },
    { name: "Sem III", value: 8.2 }, { name: "Sem IV", value: 8.6 },
  ],
  upcoming: [
    { id: "s-exam-1", title: "Database management systems", detail: "24 Nov · 9:30 AM – 12:30 PM · Room 204", tone: "info" },
    { id: "s-exam-2", title: "Computer networks", detail: "27 Nov · 9:30 AM – 12:30 PM · Room 108", tone: "info" },
    { id: "s-exam-3", title: "Web technology lab", detail: "30 Nov · 10:00 AM – 12:00 PM · Lab 02", tone: "pending" },
  ],
  notifications: [
    { id: "s-note-1", title: "Your hall ticket is ready", detail: "Nov 2026 · Semester V", tone: "success" },
    { id: "s-note-2", title: "Exam registration confirmed", detail: "All 6 subjects registered successfully", tone: "info" },
  ],
};

export const teacherDashboard: RoleDashboard = {
  name: "Dr. Meera Rao",
  greeting: "Behind every result, a thoughtful educator.",
  subtitle: "A clear view of your evaluations, duties and upcoming exams.",
  stats: [
    { label: "Assigned evaluations", value: "128", detail: "Across 3 courses", icon: ClipboardText },
    { label: "Evaluations completed", value: "96", detail: "32 evaluations remaining", icon: CheckCircle },
    { label: "Revaluation requests", value: "08", detail: "Awaiting your review", icon: ArrowsClockwise },
    { label: "Upcoming duties", value: "03", detail: "This examination cycle", icon: CalendarDots },
  ],
  chart: [
    { name: "Mon", value: 12 }, { name: "Tue", value: 18 },
    { name: "Wed", value: 16 }, { name: "Thu", value: 28 }, { name: "Fri", value: 22 },
  ],
  upcoming: [
    { id: "t-duty-1", title: "Database management systems", detail: "24 Nov · 9:30 AM · Invigilation · Room 204", tone: "info" },
    { id: "t-duty-2", title: "Web technology lab", detail: "30 Nov · 10:00 AM · External evaluation", tone: "pending" },
  ],
  notifications: [
    { id: "t-note-1", title: "New evaluation assignment", detail: "32 scripts · Computer networks", tone: "info" },
    { id: "t-note-2", title: "Marks submission acknowledged", detail: "Database management systems · Batch A", tone: "success" },
  ],
};

export const adminStats = [
  { label: "Total registrations", value: "1,248", detail: "Across all examination types", icon: UsersThree },
  { label: "Fees collected", value: "₹8,42,400", detail: "94% of expected fees", icon: Wallet },
  { label: "Exams scheduled", value: "42", detail: "Theory, lab and online", icon: CalendarDots },
  { label: "Revaluation requests", value: "36", detail: "12 pending assignment", icon: PencilSimple },
];

const categories = ["B.Sc.", "B.Com.", "B.A.", "B.B.A."];
const points = (values: readonly number[]) => values.map((value, index) => ({ name: categories[index] ?? "Other", value }));
export const adminMetrics: Record<ExamMode, AdminMetrics> = {
  theory: { registrations: points([420, 320, 260, 180]), feesPaid: points([294000, 224000, 182000, 126000]), revaluation: points([16, 10, 7, 3]), results: [{ name: "Pass", value: 88 }, { name: "Fail", value: 12 }] },
  lab: { registrations: points([280, 120, 80, 60]), feesPaid: points([84000, 36000, 24000, 18000]), revaluation: points([4, 2, 1, 1]), results: [{ name: "Pass", value: 94 }, { name: "Fail", value: 6 }] },
  online: { registrations: points([180, 140, 100, 80]), feesPaid: points([36000, 28000, 20000, 16000]), revaluation: points([3, 2, 1, 0]), results: [{ name: "Pass", value: 91 }, { name: "Fail", value: 9 }] },
};