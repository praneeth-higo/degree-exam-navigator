import { createFileRoute, redirect } from '@tanstack/react-router';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/auth')({ beforeLoad: () => { throw redirect({ to: '/login' }); }, head: () => pageHead('Account sign in', 'Secure access to your college examination account.') });
