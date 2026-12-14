DO $$ DECLARE v_def text; BEGIN
 SELECT pg_get_functiondef('public.guard_admin_record_delete()'::regprocedure) INTO v_def;
 v_def := replace(v_def, E'BEGIN\n', E'BEGIN\n  IF auth.role() = ''service_role'' THEN RETURN OLD; END IF;\n');
 EXECUTE v_def;
END $$;
CREATE FUNCTION public.guard_admin_role_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(610204);
 IF OLD.role='admin' AND NOT EXISTS(SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id WHERE p.id<>OLD.user_id AND p.is_active AND NOT p.must_change_password AND r.role='admin') THEN RAISE EXCEPTION 'The last active administrator login cannot be deleted.'; END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.guard_admin_role_delete() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_admin_role_delete BEFORE DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.guard_admin_role_delete();