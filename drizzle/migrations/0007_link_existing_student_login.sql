CREATE FUNCTION public.link_existing_student_login(_actor_id uuid, _student_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_email text; v_user uuid; v_role public.app_role;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = _actor_id AND r.role = 'admin' AND p.is_active AND NOT p.must_change_password) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  SELECT s.email INTO v_email FROM public.students s WHERE s.id = _student_id AND s.user_id IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Student already has a login'; END IF;
  SELECT u.id INTO v_user FROM auth.users u WHERE lower(u.email) = lower(v_email) ORDER BY u.created_at LIMIT 1;
  IF v_user IS NULL THEN RETURN 'not_found'; END IF;
  SELECT r.role INTO v_role FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = v_user;
  IF v_role IS DISTINCT FROM 'student'::public.app_role THEN RETURN 'non_student'; END IF;
  IF EXISTS (SELECT 1 FROM public.students s WHERE s.user_id = v_user) THEN RETURN 'already_linked'; END IF;
  UPDATE public.students SET user_id = v_user WHERE id = _student_id;
  PERFORM public.log_action(_actor_id, 'student_login_linked', 'students', _student_id::text, jsonb_build_object('user_id', v_user));
  RETURN 'linked';
END $$;
REVOKE ALL ON FUNCTION public.link_existing_student_login(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.link_existing_student_login(uuid, uuid) TO service_role;