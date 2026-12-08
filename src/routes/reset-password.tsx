import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AuthFrame } from '@/features/auth/components/AuthFrame';
import { PasswordForm } from '@/features/auth/components/PasswordForm';
import { useAuth } from '@/features/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { pageHead } from '@/lib/page-head';
export const Route = createFileRoute('/reset-password')({ head: () => pageHead('Reset password', 'Set a new password using your secure examination account recovery link.'), component: ResetPassword });
function ResetPassword() {
  const [recovery, setRecovery] = useState<boolean | null>(null);
  const { user, loading, recovery: recovered } = useAuth();
  useEffect(() => { setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'); }, []);
  return <AuthFrame>{recovery === null || loading ? <p role="status">Checking reset link…</p> : (recovery || recovered) && user ? <PasswordForm recovery /> : <><h2 className="page-title">Reset link unavailable</h2><p className="page-description">This link is invalid or expired. Request a new one.</p><Button asChild className="mt-5"><Link to="/forgot-password">Request reset link</Link></Button></>}</AuthFrame>;
}
