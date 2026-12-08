import { useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { getPage } from "@/config/nav";
import type { PortalRole } from "@/lib/portal-types";
import { Button } from "@/components/ui/button";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ role, children }: { role: PortalRole; children: ReactNode }) {
  const [storedCollapsed, setStoredCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    try { setStoredCollapsed(localStorage.getItem("exam-sidebar-collapsed") === "true"); } catch { /* Storage can be disabled. */ }
    const media = window.matchMedia("(max-width: 1023px)");
    const update = () => setMobile(media.matches);
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => { setMobileOpen(false); }, [pathname]);
  const collapsed = !mobile && storedCollapsed;
  const toggleSidebar = () => {
    if (mobile) { setMobileOpen((value) => !value); return; }
    const next = !storedCollapsed;
    setStoredCollapsed(next);
    try { localStorage.setItem("exam-sidebar-collapsed", String(next)); } catch { /* State still works in memory. */ }
  };
  const page = pathname.split("/").at(-1) ?? "dashboard";
  const title = getPage(role, page)?.label ?? (page === "profile" ? "Profile" : "Dashboard");
  return <div className={`portal-shell${collapsed ? " is-collapsed" : ""}${mobileOpen ? " mobile-open" : ""}`}>
    <Button variant="ghost" className="mobile-overlay" aria-label="Dismiss navigation" onClick={() => setMobileOpen(false)} />
    <Sidebar role={role} collapsed={collapsed} pathname={pathname} toggleSidebar={toggleSidebar} onNavigate={() => setMobileOpen(false)} />
    <div className="portal-main"><Topbar role={role} title={title} mobileOpen={mobileOpen} openSidebar={() => setMobileOpen(true)} />
      <main className="portal-content">{children}</main>
    </div>
  </div>;
}