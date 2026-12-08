import * as Dropdown from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";

export function Menu({ trigger, children, side = "bottom", align = "end", label }: {
  trigger: ReactNode; children: ReactNode; side?: "bottom" | "right"; align?: "start" | "end"; label?: string;
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content aria-label={label} side={side} align={align} sideOffset={8}
          className="z-50 min-w-48 max-w-80 rounded-lg border bg-popover p-1.5 text-popover-foreground">
          {children}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function MenuItem({ children, onSelect, asChild = false }: {
  children: ReactNode; onSelect?: () => void; asChild?: boolean;
}) {
  return <Dropdown.Item asChild={asChild} {...(onSelect ? { onSelect } : {})}
    className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-xs outline-none focus:bg-accent [&_svg]:size-4">{children}</Dropdown.Item>;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <Dropdown.Label className="border-b px-3 py-2.5 text-xs font-bold">{children}</Dropdown.Label>;
}