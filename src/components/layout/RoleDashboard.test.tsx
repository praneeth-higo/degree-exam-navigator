import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoleDashboard } from './RoleDashboard';
import type { RoleDashboard as DashboardData } from '@/lib/portal-types';
vi.mock('./RoleLink', () => ({ RoleLink: ({ portalRole, page, children }: { portalRole: string; page: string; children: React.ReactNode }) => <a href={`/${portalRole}/${page}`}>{children}</a> }));
vi.mock('./ActivityPanel', () => ({ ActivityPanel: () => null }));
vi.mock('@/components/charts/LineChart', () => ({ LineChart: () => null }));
vi.mock('@/components/charts/BarChart', () => ({ BarChart: () => null }));
const data: DashboardData = { name: 'Demo', greeting: 'Welcome', subtitle: '', stats: [], chart: [], upcoming: [], notifications: [] };
afterEach(cleanup);
describe('Dashboard destinations', () => {
  it('sends teachers to scripts and schedule', () => {
    render(<RoleDashboard data={data} role="teacher" exams={[]} />);
    expect(screen.getByRole('link', { name: 'Enter marks' })).toHaveAttribute('href', '/teacher/scripts');
    expect(screen.getByRole('link', { name: 'View schedule' })).toHaveAttribute('href', '/teacher/schedule');
  });
  it('sends students to hall ticket and schedule', () => {
    render(<RoleDashboard data={data} role="student" exams={[]} />);
    expect(screen.getByRole('link', { name: 'View hall ticket' })).toHaveAttribute('href', '/student/hall-ticket');
    expect(screen.getByRole('link', { name: 'View schedule' })).toHaveAttribute('href', '/student/schedule');
  });
});
