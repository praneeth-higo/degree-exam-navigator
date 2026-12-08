import { Link } from "@tanstack/react-router";
import { forwardRef, type AriaAttributes, type ComponentPropsWithoutRef } from "react";
import type { PortalRole } from "@/lib/portal-types";

type RoleLinkProps = AriaAttributes & Pick<ComponentPropsWithoutRef<"a">,
  "children" | "className" | "onClick" | "onPointerMove" | "onPointerLeave" | "onFocus" | "onBlur" | "onKeyDown" | "tabIndex" | "id" | "role"
> & { portalRole: PortalRole; page: string; active?: boolean };
export const RoleLink = forwardRef<HTMLAnchorElement, RoleLinkProps>(function RoleLink({ portalRole, page, children, active, ...props }, ref) {
  const shared = { ...props, ref, "data-active": active };
  return page === "dashboard"
    ? <Link to="/$role/dashboard" params={{ role: portalRole }} {...shared}>{children}</Link>
    : <Link to="/$role/$page" params={{ role: portalRole, page }} {...shared}>{children}</Link>;
});