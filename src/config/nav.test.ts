import { describe, expect, it } from "vitest";
import { getNav, getPages, nav } from "./nav";

describe("Phase 4.1 portal navigation", () => {
  it("provides the requested student menu", () => {
    expect(getNav("student").map((entry) => entry.label)).toEqual(["Dashboard", "Exams", "Fees & documents", "My results", "Past papers"]);
    expect(getPages("student").map((entry) => entry.label)).toEqual(["Dashboard", "Register", "Schedule", "Payments", "Hall ticket", "My results", "Past papers"]);
  });
  it("provides the requested teacher menu", () => {
    expect(getNav("teacher").map((entry) => entry.label)).toEqual(["Dashboard", "Scripts", "Exams"]);
    expect(getPages("teacher").map((entry) => entry.label)).toEqual(["Dashboard", "Scripts", "Schedule & duties", "Past papers"]);
  });
  it("provides the requested admin menu", () => {
    expect(getNav("admin").map((entry) => entry.label)).toEqual(["Dashboard", "Setup", "Exams", "Registrations", "Marks & results"]);
    expect(getPages("admin").map((entry) => entry.label)).toEqual(["Dashboard", "Users & roles", "Master data", "Evaluator assignment", "Audit log", "Cycles & schedule", "Answer scripts", "Past papers", "Registrations & payments", "Hall ticket release", "Marks & results"]);
  });
  it("keeps disabled items in configuration but not rendered menus", () => {
    const all = nav.flatMap((entry) => entry.children ?? [entry]);
    for (const page of ["online-exam", "lab", "receipts", "revaluation", "question-bank"]) {
      const entries = all.filter((entry) => entry.path.endsWith(`/${page}`));
      expect(entries.length).toBeGreaterThan(0);
      expect(entries.every((entry) => !entry.enabled)).toBe(true);
      for (const role of ["student", "teacher", "admin"] as const) {
        expect(getPages(role).some((entry) => entry.path.endsWith(`/${page}`))).toBe(false);
      }
    }
  });
  it("promotes single-child groups to links and uses the requested hall-ticket release path", () => {
    expect(getNav("teacher").find((entry) => entry.label === "Scripts")?.children).toBeUndefined();
    expect(getNav("student").find((entry) => entry.label === "My results")?.children).toBeUndefined();
    expect(getNav("admin").find((entry) => entry.label === "Marks & results")?.children).toBeUndefined();
    expect(getPages("admin").find((entry) => entry.label === "Hall ticket release")?.path).toBe("/admin/hall-tickets");
  });
  it("uses the exact requested page destinations", () => {
    const expected = {
      student: ["dashboard", "register", "schedule", "payments", "hall-ticket", "results", "past-papers"],
      teacher: ["dashboard", "scripts", "schedule", "past-papers"],
      admin: ["dashboard", "users", "master-data", "assignments", "audit-log", "cycles", "scripts", "past-papers", "registrations", "hall-tickets", "results"],
    };
    for (const role of ["student", "teacher", "admin"] as const) {
      expect(getPages(role).map((entry) => entry.path)).toEqual(expected[role].map((page) => `/${role}/${page}`));
    }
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