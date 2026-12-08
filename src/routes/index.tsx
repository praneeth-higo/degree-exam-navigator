import { createFileRoute } from '@tanstack/react-router';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/')({ head: () => pageHead('Exam office', 'Secure access to the college Exam Management System student, teacher and administrator portals.'), component: () => <AuthFrame><LoginForm /></AuthFrame> });
