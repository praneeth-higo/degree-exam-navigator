import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell";

const state = vi.hoisted(() => ({ pathname: "/student/dashboard", width: 1024 }));
vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (value: { location: { pathname: string } }) => string }) =>
    select({ location: { pathname: state.pathname } }),
}));
vi.mock("./Sidebar", () => ({
  Sidebar: ({ collapsed, toggleSidebar }: { collapsed: boolean; toggleSidebar: () => void }) =>
    <button onClick={toggleSidebar}>{collapsed ? "Expand sidebar" : "Collapse sidebar"}</button>,
}));
vi.mock("./Topbar", () => ({
  Topbar: ({ mobileOpen, openSidebar }: { mobileOpen: boolean; openSidebar: () => void }) =>
    <button aria-expanded={mobileOpen} onClick={openSidebar}>Open navigation</button>,
}));

beforeEach(() => {
  localStorage.clear();
  state.pathname = "/student/dashboard";
  state.width = 1024;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(max-width: 1023px)" && state.width < 1024,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Sidebar state", () => {
  it("remembers desktop collapse at 1024px across remounts", () => {
    const view = render(<AppShell role="student">Dashboard</AppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(localStorage.getItem("exam-sidebar-collapsed")).toBe("true");
    view.unmount();
    render(<AppShell role="student">Dashboard</AppShell>);
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("uses the drawer at 1023px without overwriting desktop collapse", () => {
    state.width = 1023;
    localStorage.setItem("exam-sidebar-collapsed", "true");
    render(<AppShell role="student">Dashboard</AppShell>);
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "true");
    expect(localStorage.getItem("exam-sidebar-collapsed")).toBe("true");
  });

  it("closes the drawer when the route changes without a sidebar click", () => {
    state.width = 1023;
    const view = render(<AppShell role="student">Dashboard</AppShell>);
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "true");
    state.pathname = "/student/results";
    view.rerender(<AppShell role="student">Results</AppShell>);
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "false");
  });
});