import { createFileRoute, redirect } from '@tanstack/react-router';
import { getIdentity } from '@/features/auth/api/identity';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { PasswordForm } from '@/features/auth/components/PasswordForm';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/change-password')({ ssr: false,
  beforeLoad: async () => { const identity = await getIdentity(); if (!identity) throw redirect({ to: '/login' }); if (!identity.profile.is_active) throw redirect({ to: '/login', search: { reason: 'inactive' } }); },
  head: () => pageHead('Change password', 'Update your temporary examination account password securely.'), component: () => <AuthFrame><PasswordForm /></AuthFrame>,
});
