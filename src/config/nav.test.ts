import { describe, expect, it } from "vitest";
import { getNav, getPages, nav } from "./nav";

describe("Phase 0 portal navigation", () => {
  it("provides the requested student menu", () => {
    expect(getNav("student").map((entry) => entry.label)).toEqual(["Dashboard", "Exams", "Fees & documents", "Results", "Past papers"]);
    expect(getPages("student").map((entry) => entry.label)).toEqual(["Dashboard", "Register", "Schedule", "Online exam", "Lab", "Payments", "Hall ticket", "Receipts", "My results", "Revaluation", "Past papers"]);
  });
  it("provides the requested teacher menu", () => {
    expect(getNav("teacher").map((entry) => entry.label)).toEqual(["Dashboard", "Evaluation", "Lab", "Exams"]);
    expect(getPages("teacher").map((entry) => entry.label)).toEqual(["Dashboard", "Scripts", "Revaluation requests", "Lab", "Schedule & duties", "Question bank", "Past papers"]);
  });
  it("provides the requested admin menu", () => {
    expect(getNav("admin").map((entry) => entry.label)).toEqual(["Dashboard", "Setup", "Exams", "Registrations", "Results"]);
    expect(getPages("admin").map((entry) => entry.label)).toEqual(["Dashboard", "Users & roles", "Master data", "Evaluator assignment", "Audit log", "Cycles & schedule", "Answer scripts", "Online exam setup", "Lab setup", "Past papers", "Registrations & payments", "Hall ticket release", "Marks & results", "Revaluation"]);
  });
  it("keeps notifications and profile out of the sidebar", () => {
    const paths = nav.flatMap((entry) => [entry.path, ...(entry.children?.map((child) => child.path) ?? [])]);
    expect(paths.some((path) => path.endsWith("/profile") || path.endsWith("/notifications"))).toBe(false);
  });
  it("limits menus to six top-level items and two levels", () => {
    for (const role of ["student", "teacher", "admin"] as const) {
      expect(getNav(role).length).toBeLessThanOrEqual(6);
      expect(getPages(role).every((entry) => !entry.children)).toBe(true);
    }
  });
  it("does not mix role menus", () => {
    for (const role of ["student", "teacher", "admin"] as const) {
      expect(getPages(role).every((entry) => entry.path.startsWith(`/${role}/`) && entry.roles.length === 1 && entry.roles.includes(role))).toBe(true);
    }
  });
});