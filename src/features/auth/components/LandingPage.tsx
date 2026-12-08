import { GraduationCap, Lightning } from '@phosphor-icons/react';
import { notices } from '@/mocks/notices';
import { loginDoors } from '../api/login-doors';
import { RoleDoorCard } from './RoleDoorCard';
export function LandingPage() {
  return <div className="landing">
    <header className="landing-header"><div className="brand-icon"><GraduationCap weight="fill" size={22} /></div><div><p className="brand-wordmark">Exam office.</p><p className="brand-caption">Degree college · Examination management</p></div></header>
    <main className="landing-body">
      <div className="landing-intro"><h1>Exam Management System</h1><p>One place for students, employees and the examination office to manage registrations, schedules, marks and results.</p></div>
      <section aria-label="Choose your sign in" className="door-grid">{loginDoors.map((door) => <RoleDoorCard key={door.role} door={door} />)}</section>
      <section className="notice-panel"><h2>Spotlight</h2><ul>{notices.map((notice) => <li key={notice}><Lightning weight="fill" size={14} className="notice-icon" />{notice}</li>)}</ul></section>
    </main>
    <footer className="landing-footer">Examination office · Degree college</footer>
  </div>;
}
