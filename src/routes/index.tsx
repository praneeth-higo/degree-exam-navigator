import { createFileRoute } from '@tanstack/react-router';
import { LandingPage } from '@/features/auth/components/LandingPage';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/')({ head: () => pageHead('Exam office', 'Choose the student, employee or admin sign in for the college Exam Management System.'), component: LandingPage });
