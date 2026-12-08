import { createFileRoute } from "@tanstack/react-router";
import { GraduationCap, ArrowRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/login")({
  head: () => pageHead("Sign in", "Sign in to the college Exam Management System student, teacher or administrator portal."),
  component: Login,
});

function Login() {
  return <main className="login-page"><section className="login-brand"><div className="flex items-center gap-3"><div className="brand-icon"><GraduationCap weight="fill" size={24} /></div><div><p className="text-xl font-bold">Exam office.</p><p className="mt-1 text-xs text-sidebar-muted">Examination management</p></div></div>
    <div><h1>Exam Management System</h1><p className="mt-5 text-sm text-sidebar-muted">Degree college · Academic year 2026–27</p></div><p className="text-xs text-sidebar-muted">Student · Teacher · Administrator</p>
  </section><section className="login-form-section"><form className="login-form" onSubmit={(event) => event.preventDefault()}>
    <h2 className="page-title">Welcome back</h2><p className="page-description">Sign in to your college account.</p>
    <label className="form-field" htmlFor="email">Email address<input id="email" type="email" name="email" autoComplete="username" placeholder="you@college.edu" /></label>
    <label className="form-field" htmlFor="password">Password<input id="password" type="password" name="password" autoComplete="current-password" placeholder="Enter your password" /></label>
    <Button type="button" className="mt-2 h-11 w-full">Sign in<ArrowRight weight="fill" /></Button>
    <p className="mt-6 text-center text-[11px] text-muted-foreground">Examination office · Degree college</p>
  </form></section></main>;
}