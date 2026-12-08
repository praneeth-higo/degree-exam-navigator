import type { ReactNode } from 'react';
import { GraduationCap } from '@phosphor-icons/react';
export function AuthFrame({ children }: { children: ReactNode }) {
  return <main className="login-page"><section className="login-brand">
    <div className="flex items-center gap-3"><div className="brand-icon"><GraduationCap weight="fill" size={24} /></div><div><p className="text-xl font-bold">Exam office.</p><p className="mt-1 text-xs text-sidebar-muted">Examination management</p></div></div>
    <div><h1>Exam Management System</h1><p className="mt-5 text-sm text-sidebar-muted">Degree college · Academic year 2026–27</p></div>
    <p className="text-xs text-sidebar-muted">Student · Employee · Administrator</p>
  </section><section className="login-form-section"><div className="login-form">{children}</div></section></main>;
}
