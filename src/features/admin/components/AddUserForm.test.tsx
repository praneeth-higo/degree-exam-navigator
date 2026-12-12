import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AddUserForm } from './AddUserForm';
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('../api/users.functions', () => ({ createUser: vi.fn() }));
vi.mock('@/components/ui/select', () => ({
  Select: ({ children, defaultValue, onValueChange }: { children: React.ReactNode; defaultValue: string; onValueChange: (value: string) => void }) =>
    <select aria-label="Role" defaultValue={defaultValue} onChange={event => onValueChange(event.target.value)}>{children}</select>,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ children, value }: { children: React.ReactNode; value: string }) => <option value={value}>{children}</option>,
  SelectTrigger: () => null, SelectValue: () => null,
}));
afterEach(cleanup);
describe('Add user roles', () => {
  it('defaults to Teacher and offers only Teacher and Admin', () => {
    render(<QueryClientProvider client={new QueryClient()}><AddUserForm open onOpenChange={vi.fn()} /></QueryClientProvider>);
    expect(screen.getByRole('combobox', { name: 'Role' })).toHaveValue('teacher');
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['Teacher', 'Admin']);
    fireEvent.change(screen.getByRole('combobox', { name: 'Role' }), { target: { value: 'admin' } });
    expect(screen.getByRole('combobox', { name: 'Role' })).toHaveValue('admin');
  });
});
