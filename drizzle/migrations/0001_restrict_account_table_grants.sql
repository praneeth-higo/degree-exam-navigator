REVOKE ALL ON public.profiles,public.user_roles,public.audit_log FROM anon,authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE(full_name) ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles,public.audit_log TO authenticated;
REVOKE ALL ON public.audit_log FROM service_role;
GRANT SELECT ON public.audit_log TO service_role;