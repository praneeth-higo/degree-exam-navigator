// TODO remove before launch: development-only access self-check.
import { createFileRoute, notFound } from '@tanstack/react-router';
import { SecurityCheckPage } from '@/features/dev/SecurityCheckPage';
import { pageHead } from '@/lib/page-head';

export const Route = createFileRoute('/_authenticated/dev/security-check')({
  // Only the development preview serves this page; a published build answers "not found".
  beforeLoad: () => { if (!import.meta.env.DEV) throw notFound(); },
  head: () => ({ meta: [...pageHead('Security self-check', 'Development-only check of the access rules for the signed-in account.').meta, { name: 'robots', content: 'noindex' }] }),
  component: SecurityCheckPage,
});
