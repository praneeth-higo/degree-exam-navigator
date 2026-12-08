CREATE OR REPLACE FUNCTION public.register_self_account(_user_id uuid, _full_name text, _role public.app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF _role NOT IN ('student','teacher') THEN RAISE EXCEPTION 'Only students and employees can register'; END IF;
  IF length(btrim(coalesce(_full_name,''))) = 0 OR length(_full_name) > 120 THEN RAISE EXCEPTION 'A full name is required'; END IF;
  UPDATE public.profiles SET full_name = btrim(_full_name), must_change_password = false, is_active = (_role = 'student') WHERE id = _user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
  UPDATE public.user_roles SET role = _role WHERE user_id = _user_id;
  PERFORM public.log_action(_user_id, 'self_registered', 'profiles', _user_id::text, jsonb_build_object('role', _role));
END
$function$;
REVOKE ALL ON FUNCTION public.register_self_account(uuid,text,public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_self_account(uuid,text,public.app_role) TO service_role;