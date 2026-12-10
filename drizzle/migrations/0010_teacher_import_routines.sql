CREATE FUNCTION public.check_teacher_import_row(_actor_id uuid, _email text, _subject_codes text[]) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_unknown text[]; v_user uuid; v_role public.app_role;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = _actor_id AND r.role = 'admin' AND p.is_active AND NOT p.must_change_password) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF coalesce(cardinality(_subject_codes), 0) = 0 THEN RAISE EXCEPTION 'At least one subject code is required'; END IF;
  SELECT array_agg(DISTINCT upper(btrim(c)) ORDER BY upper(btrim(c))) INTO v_unknown FROM unnest(_subject_codes) c
    WHERE NOT EXISTS (SELECT 1 FROM public.subjects s WHERE s.code = upper(btrim(c)));
  IF v_unknown IS NOT NULL THEN RETURN jsonb_build_object('status', 'unknown_codes', 'unknown', to_jsonb(v_unknown)); END IF;
  SELECT u.id INTO v_user FROM auth.users u WHERE lower(u.email) = lower(btrim(_email)) ORDER BY u.created_at LIMIT 1;
  IF v_user IS NULL THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
  SELECT r.role INTO v_role FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = v_user;
  IF v_role IS DISTINCT FROM 'teacher'::public.app_role THEN RETURN jsonb_build_object('status', 'non_teacher'); END IF;
  RETURN jsonb_build_object('status', 'teacher', 'user_id', v_user);
END $$;

CREATE FUNCTION public.assign_imported_teacher(_actor_id uuid, _teacher_id uuid, _full_name text, _subject_codes text[]) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_added integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = _actor_id AND r.role = 'admin' AND p.is_active AND NOT p.must_change_password) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = _teacher_id AND r.role = 'teacher') THEN RAISE EXCEPTION 'Only teacher accounts can be assigned to a subject'; END IF;
  IF coalesce(cardinality(_subject_codes), 0) = 0 OR EXISTS (SELECT 1 FROM unnest(_subject_codes) c WHERE NOT EXISTS (SELECT 1 FROM public.subjects s WHERE s.code = upper(btrim(c)))) THEN RAISE EXCEPTION 'Unknown subject code'; END IF;
  UPDATE public.profiles SET full_name = btrim(_full_name) WHERE id = _teacher_id AND coalesce(btrim(full_name), '') = '' AND coalesce(btrim(_full_name), '') <> '';
  -- The assignment audit trigger records auth.uid(); name the verified admin for this transaction only.
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', _actor_id, 'role', 'service_role')::text, true);
  INSERT INTO public.teacher_subjects (teacher_id, subject_id)
    SELECT _teacher_id, s.id FROM public.subjects s WHERE s.code IN (SELECT upper(btrim(c)) FROM unnest(_subject_codes) c)
    ON CONFLICT (teacher_id, subject_id) DO NOTHING;
  GET DIAGNOSTICS v_added = ROW_COUNT;
  RETURN v_added;
END $$;

REVOKE ALL ON FUNCTION public.check_teacher_import_row(uuid, text, text[]), public.assign_imported_teacher(uuid, uuid, text, text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_teacher_import_row(uuid, text, text[]), public.assign_imported_teacher(uuid, uuid, text, text[]) TO service_role;