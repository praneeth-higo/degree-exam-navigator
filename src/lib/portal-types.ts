import type { Icon } from "@phosphor-icons/react";

export type PortalRole = "student" | "teacher" | "admin";
export type ExamMode = "theory" | "lab" | "online";
export type StatusTone = "success" | "danger" | "info" | "pending";

export interface NavItem {
  id: string;
  label: string;
  icon: Icon;
  path: string;
  roles: readonly PortalRole[];
  enabled: boolean;
  children?: readonly NavItem[];
}

export interface Stat {
  label: string;
  value: string;
  detail: string;
  icon: Icon;
}

export interface ChartPoint {
  name: string;
  value: number;
}

export interface Activity {
  id: string;
  title: string;
  detail: string;
  tone: StatusTone;
}

export interface RoleDashboard {
  name: string;
  greeting: string;
  subtitle: string;
  stats: readonly Stat[];
  chart: readonly ChartPoint[];
  upcoming: readonly Activity[];
  notifications: readonly Activity[];
}

export interface AdminMetrics {
  registrations: readonly ChartPoint[];
  feesPaid: readonly ChartPoint[];
  revaluation: readonly ChartPoint[];
  results: readonly ChartPoint[];
}