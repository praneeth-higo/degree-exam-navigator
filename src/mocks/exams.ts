import type { StatusTone } from "@/lib/portal-types";

export interface ExamRow {
  id: string; subject: string; code: string; date: string; time: string; venue: string; type: string; status: string; tone: StatusTone;
}
export const studentExams: readonly ExamRow[] = [
  { id: "CS501", subject: "Database management systems", code: "CS501", date: "24 Nov 2026", time: "9:30 AM", venue: "Room 204", type: "Theory", status: "Upcoming", tone: "info" },
  { id: "CS502", subject: "Computer networks", code: "CS502", date: "27 Nov 2026", time: "9:30 AM", venue: "Room 108", type: "Theory", status: "Upcoming", tone: "info" },
  { id: "CS503P", subject: "Web technology lab", code: "CS503P", date: "30 Nov 2026", time: "10:00 AM", venue: "Lab 02", type: "Lab", status: "Scheduled", tone: "pending" },
];
export const teacherExams: readonly ExamRow[] = [
  { id: "duty1", subject: "Database management systems", code: "CS501", date: "24 Nov 2026", time: "9:30 AM", venue: "Room 204", type: "Invigilation", status: "Assigned", tone: "info" },
  { id: "duty2", subject: "Computer networks", code: "CS502", date: "27 Nov 2026", time: "9:30 AM", venue: "Room 108", type: "Invigilation", status: "Assigned", tone: "info" },
  { id: "duty3", subject: "Web technology lab", code: "CS503P", date: "30 Nov 2026", time: "10:00 AM", venue: "Lab 02", type: "Evaluation", status: "Scheduled", tone: "pending" },
];