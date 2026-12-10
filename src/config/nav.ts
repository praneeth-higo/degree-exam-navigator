import {
  SquaresFour, ClipboardText, CalendarDots, Desktop, Flask, Wallet,
  Ticket, Receipt, ChartBar, ArrowsClockwise, Files, PencilSimple,
  UsersThree, Database, UserCheck, ClockCounterClockwise, CalendarCheck,
  BookOpen, Gear, CheckCircle, FilePdf,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { NavItem, PortalRole } from "@/lib/portal-types";

function item(role: PortalRole, id: string, label: string, icon: Icon, page: string): NavItem {
  return { id, label, icon, path: `/${role}/${page}`, roles: [role] };
}

function group(role: PortalRole, id: string, label: string, icon: Icon, children: NavItem[]): NavItem {
  return { ...item(role, id, label, icon, children[0]?.path.split("/").at(-1) ?? "dashboard"), children };
}

export const nav: readonly NavItem[] = [
  item("student", "S2", "Dashboard", SquaresFour, "dashboard"),
  group("student", "student-exams", "Exams", ClipboardText, [
    item("student", "S3", "Register", PencilSimple, "register"),
    item("student", "S6", "Schedule", CalendarDots, "schedule"),
    item("student", "S7", "Online exam", Desktop, "online-exam"),
    item("student", "S8", "Lab", Flask, "lab"),
  ]),
  group("student", "student-fees", "Fees & documents", Wallet, [
    item("student", "S4", "Payments", Wallet, "payments"),
    item("student", "S5-hall-ticket", "Hall ticket", Ticket, "hall-ticket"),
    item("student", "S5-receipts", "Receipts", Receipt, "receipts"),
  ]),
  group("student", "student-results", "Results", ChartBar, [
    item("student", "S9", "My results", ChartBar, "results"),
    item("student", "S10", "Revaluation", ArrowsClockwise, "revaluation"),
  ]),
  item("student", "S11", "Past papers", Files, "past-papers"),
  item("teacher", "T2", "Dashboard", SquaresFour, "dashboard"),
  group("teacher", "teacher-evaluation", "Evaluation", PencilSimple, [
    item("teacher", "T3", "Scripts", FilePdf, "scripts"),
    item("teacher", "T4", "Revaluation requests", ArrowsClockwise, "revaluation"),
  ]),
  item("teacher", "T5", "Lab", Flask, "lab"),
  group("teacher", "teacher-exams", "Exams", ClipboardText, [
    item("teacher", "T7", "Schedule & duties", CalendarCheck, "schedule"),
    item("teacher", "T6", "Question bank", BookOpen, "question-bank"),
    item("teacher", "T8", "Past papers", Files, "past-papers"),
  ]),
  item("admin", "A12", "Dashboard", SquaresFour, "dashboard"),
  group("admin", "admin-setup", "Setup", Gear, [
    item("admin", "A1", "Users & roles", UsersThree, "users"),
    item("admin", "A2", "Master data", Database, "master-data"),
    item("admin", "A4", "Evaluator assignment", UserCheck, "assignments"),
    item("admin", "A13", "Audit log", ClockCounterClockwise, "audit-log"),
  ]),
  group("admin", "admin-exams", "Exams", ClipboardText, [
    item("admin", "A3", "Cycles & schedule", CalendarDots, "cycles"),
    item("admin", "A3-scripts", "Answer scripts", FilePdf, "scripts"),
    item("admin", "A7", "Online exam setup", Desktop, "online-exam"),
    item("admin", "A8", "Lab setup", Flask, "lab"),
    item("admin", "A9", "Past papers", Files, "past-papers"),
  ]),
  group("admin", "admin-registrations", "Registrations", UsersThree, [
    item("admin", "A5", "Registrations & payments", Wallet, "registrations"),
    item("admin", "A6", "Hall ticket release", Ticket, "hall-ticket"),
  ]),
  group("admin", "admin-results", "Results", ChartBar, [
    item("admin", "A11", "Marks & results", CheckCircle, "results"),
    item("admin", "A10", "Revaluation", ArrowsClockwise, "revaluation"),
  ]),
];

export const roles: readonly PortalRole[] = ["student", "teacher", "admin"];
export const roleLabels: Record<PortalRole, string> = { student: "Student", teacher: "Teacher", admin: "Admin" };
export const isPortalRole = (value: string): value is PortalRole => roles.some((role) => role === value);
export const getNav = (role: PortalRole) => nav.filter((entry) => entry.roles.includes(role));
export const getPages = (role: PortalRole) => getNav(role).flatMap((entry) => entry.children ?? [entry]);
export const getPage = (role: PortalRole, page: string) => getPages(role).find((entry) => entry.path === `/${role}/${page}`);

// Phase 0 doesn't infer a future delivery schedule that hasn't been specified.
export const placeholderPhase = "Phase 1 or later";