import {
  SquaresFour, ClipboardText, CalendarDots, Desktop, Flask, Wallet,
  Ticket, Receipt, ChartBar, ArrowsClockwise, Files, PencilSimple,
  UsersThree, Database, UserCheck, ClockCounterClockwise, CalendarCheck,
  BookOpen, Gear, CheckCircle, FilePdf,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { NavItem, PortalRole } from "@/lib/portal-types";

function item(role: PortalRole, id: string, label: string, icon: Icon, page: string, enabled = true): NavItem {
  return { id, label, icon, path: `/${role}/${page}`, roles: [role], enabled };
}

function group(role: PortalRole, id: string, label: string, icon: Icon, children: NavItem[]): NavItem {
  return { ...item(role, id, label, icon, children[0]?.path.split("/").at(-1) ?? "dashboard"), children };
}

export const nav: readonly NavItem[] = [
  item("student", "S2", "Dashboard", SquaresFour, "dashboard"),
  group("student", "student-exams", "Exams", ClipboardText, [
    item("student", "S3", "Register", PencilSimple, "register"),
    item("student", "S6", "Schedule", CalendarDots, "schedule"),
    item("student", "S7", "Online exam", Desktop, "online-exam", false),
    item("student", "S8", "Lab", Flask, "lab", false),
  ]),
  group("student", "student-fees", "Fees & documents", Wallet, [
    item("student", "S4", "Payments", Wallet, "payments"),
    item("student", "S5-hall-ticket", "Hall ticket", Ticket, "hall-ticket"),
    item("student", "S5-receipts", "Receipts", Receipt, "receipts", false),
  ]),
  group("student", "student-results", "Results", ChartBar, [
    item("student", "S9", "My results", ChartBar, "results"),
    item("student", "S10", "Revaluation", ArrowsClockwise, "revaluation", false),
  ]),
  item("student", "S11", "Past papers", Files, "past-papers"),
  item("teacher", "T2", "Dashboard", SquaresFour, "dashboard"),
  group("teacher", "teacher-evaluation", "Evaluation", PencilSimple, [
    item("teacher", "T3", "Scripts", FilePdf, "scripts"),
    item("teacher", "T4", "Revaluation requests", ArrowsClockwise, "revaluation", false),
  ]),
  item("teacher", "T5", "Lab", Flask, "lab", false),
  group("teacher", "teacher-exams", "Exams", ClipboardText, [
    item("teacher", "T7", "Schedule & duties", CalendarCheck, "schedule"),
    item("teacher", "T6", "Question bank", BookOpen, "question-bank", false),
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
    item("admin", "A7", "Online exam setup", Desktop, "online-exam", false),
    item("admin", "A8", "Lab setup", Flask, "lab", false),
    item("admin", "A9", "Past papers", Files, "past-papers"),
  ]),
  group("admin", "admin-registrations", "Registrations", UsersThree, [
    item("admin", "A5", "Registrations & payments", Wallet, "registrations"),
    item("admin", "A6", "Hall ticket release", Ticket, "hall-tickets"),
  ]),
  group("admin", "admin-results", "Results", ChartBar, [
    item("admin", "A11", "Marks & results", CheckCircle, "results"),
    item("admin", "A10", "Revaluation", ArrowsClockwise, "revaluation", false),
  ]),
];

export const roles: readonly PortalRole[] = ["student", "teacher", "admin"];
export const roleLabels: Record<PortalRole, string> = { student: "Student", teacher: "Teacher", admin: "Admin" };
export const isPortalRole = (value: string): value is PortalRole => roles.some((role) => role === value);
/** Hide disabled entries and promote the sole enabled child, without mutating the source menu. */
export const getNav = (role: PortalRole): NavItem[] => nav.flatMap((entry) => {
  if (!entry.enabled || !entry.roles.includes(role)) return [];
  if (!entry.children) return [entry];
  const children = entry.children.filter((child) => child.enabled && child.roles.includes(role));
  if (children.length === 0) return [];
  const onlyChild = children[0];
  return children.length === 1 && onlyChild ? [onlyChild] : [{ ...entry, children }];
});
export const getPages = (role: PortalRole) => getNav(role).flatMap((entry) => entry.children ?? [entry]);
// Retain disabled pages for existing direct links; only the visible menu is filtered.
export const getPage = (role: PortalRole, page: string) => nav.filter((entry) => entry.roles.includes(role)).flatMap((entry) => entry.children ?? [entry]).find((entry) => entry.path === `/${role}/${page}`);

export const placeholderPhase = "a later step";