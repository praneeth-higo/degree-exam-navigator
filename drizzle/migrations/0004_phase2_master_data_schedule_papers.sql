CREATE TABLE public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{0,19}$'),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{0,19}$'),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  semester int NOT NULL CHECK (semester BETWEEN 1 AND 12),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX subjects_program_idx ON public.subjects (program_id, semester);
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  roll_no text NOT NULL UNIQUE CHECK (roll_no ~ '^[A-Z0-9][A-Z0-9/_-]{0,29}$'),
  full_name text NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 120),
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND length(email) <= 254 AND email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  semester int NOT NULL CHECK (semester BETWEEN 1 AND 12),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX students_program_idx ON public.students (program_id, semester);
CREATE TABLE public.exam_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id uuid NOT NULL REFERENCES public.exam_cycles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 60),
  kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('mid','final','other')),
  max_marks int NOT NULL CHECK (max_marks BETWEEN 1 AND 1000),
  sort_order int NOT NULL DEFAULT 0,
  schedule_pdf_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cycle_id, name)
);
CREATE TABLE public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  exam_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  venue text CHECK (venue IS NULL OR length(venue) <= 120),
  max_marks int NOT NULL CHECK (max_marks BETWEEN 1 AND 1000),
  type text NOT NULL DEFAULT 'theory' CHECK (type IN ('theory','lab','online')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assessment_id, subject_id),
  CHECK (end_time > start_time)
);
CREATE INDEX exams_subject_idx ON public.exams (subject_id);
CREATE TABLE public.question_papers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  year int NOT NULL CHECK (year BETWEEN 1990 AND 2100),
  assessment_label text CHECK (assessment_label IS NULL OR length(assessment_label) <= 60),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  file_path text NOT NULL UNIQUE,
  uploaded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX question_papers_subject_idx ON public.question_papers (subject_id, year);

REVOKE ALL ON public.programs, public.subjects, public.students, public.exam_cycles, public.assessments, public.exams, public.question_papers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.programs, public.subjects, public.students, public.exam_cycles, public.assessments, public.exams, public.question_papers TO authenticated;
GRANT ALL ON public.programs, public.subjects, public.students, public.exam_cycles, public.assessments, public.exams, public.question_papers TO service_role;

ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_papers ENABLE ROW LEVEL SECURITY;

CREATE POLICY programs_read ON public.programs FOR SELECT TO authenticated USING (true);
CREATE POLICY programs_admin_write ON public.programs FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY subjects_read ON public.subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY subjects_admin_write ON public.subjects FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY cycles_read ON public.exam_cycles FOR SELECT TO authenticated USING (true);
CREATE POLICY cycles_admin_write ON public.exam_cycles FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY assessments_read ON public.assessments FOR SELECT TO authenticated USING (true);
CREATE POLICY assessments_admin_write ON public.assessments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY papers_read ON public.question_papers FOR SELECT TO authenticated USING (true);
CREATE POLICY papers_admin_write ON public.question_papers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin() AND uploaded_by = auth.uid());
CREATE POLICY students_admin_all ON public.students FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY students_read_own ON public.students FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY exams_admin_all ON public.exams FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY exams_teacher_read ON public.exams FOR SELECT TO authenticated USING (public.is_teacher());
CREATE POLICY exams_student_read ON public.exams FOR SELECT TO authenticated USING (
  public.is_student() AND EXISTS (
    SELECT 1 FROM public.students s JOIN public.subjects sub ON sub.id = exams.subject_id
    WHERE s.user_id = auth.uid() AND s.is_active AND s.program_id = sub.program_id AND s.semester = sub.semester));

CREATE POLICY exam_files_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id IN ('schedule-pdfs','question-papers'));
CREATE POLICY exam_files_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id IN ('schedule-pdfs','question-papers') AND public.is_admin());
CREATE POLICY exam_files_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id IN ('schedule-pdfs','question-papers') AND public.is_admin()) WITH CHECK (bucket_id IN ('schedule-pdfs','question-papers') AND public.is_admin());
CREATE POLICY exam_files_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id IN ('schedule-pdfs','question-papers') AND public.is_admin());

CREATE FUNCTION public.import_subjects(_rows jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; i int := 0; n int; ins int := 0; upd int := 0; rej jsonb := '[]'::jsonb;
  v_code text; v_name text; v_prog uuid; v_new boolean;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF _rows IS NULL OR jsonb_typeof(_rows) <> 'array' THEN RAISE EXCEPTION 'Rows must be a list'; END IF;
  IF jsonb_array_length(_rows) > 1000 THEN RAISE EXCEPTION 'An import can hold at most 1000 rows'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(_rows) LOOP
    i := i + 1; n := CASE WHEN r->>'row' ~ '^\d{1,6}$' THEN (r->>'row')::int ELSE i END;
    v_code := upper(btrim(coalesce(r->>'code',''))); v_name := btrim(coalesce(r->>'name',''));
    IF v_code !~ '^[A-Z0-9][A-Z0-9_-]{0,19}$' THEN rej := rej || jsonb_build_object('row',n,'reason','Subject code is missing or invalid'); CONTINUE; END IF;
    IF length(v_name) NOT BETWEEN 1 AND 120 THEN rej := rej || jsonb_build_object('row',n,'reason','Subject name is required (up to 120 characters)'); CONTINUE; END IF;
    IF coalesce(btrim(r->>'semester'),'') !~ '^(1[0-2]|[1-9])$' THEN rej := rej || jsonb_build_object('row',n,'reason','Semester must be a number from 1 to 12'); CONTINUE; END IF;
    SELECT id INTO v_prog FROM public.programs WHERE code = upper(btrim(coalesce(r->>'program_code','')));
    IF v_prog IS NULL THEN rej := rej || jsonb_build_object('row',n,'reason','Unknown programme code'); CONTINUE; END IF;
    INSERT INTO public.subjects(code,name,program_id,semester) VALUES (v_code,v_name,v_prog,btrim(r->>'semester')::int)
      ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, program_id = EXCLUDED.program_id, semester = EXCLUDED.semester
      RETURNING (xmax = 0) INTO v_new;
    IF v_new THEN ins := ins + 1; ELSE upd := upd + 1; END IF;
  END LOOP;
  PERFORM public.log_action(auth.uid(),'import_subjects','subjects',NULL,jsonb_build_object('inserted',ins,'updated',upd,'rejected',jsonb_array_length(rej)));
  RETURN jsonb_build_object('inserted',ins,'updated',upd,'rejected',rej);
END $$;

CREATE FUNCTION public.import_students(_rows jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; i int := 0; n int; ins int := 0; upd int := 0; rej jsonb := '[]'::jsonb;
  v_roll text; v_name text; v_email text; v_prog uuid; v_new boolean;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF _rows IS NULL OR jsonb_typeof(_rows) <> 'array' THEN RAISE EXCEPTION 'Rows must be a list'; END IF;
  IF jsonb_array_length(_rows) > 1000 THEN RAISE EXCEPTION 'An import can hold at most 1000 rows'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(_rows) LOOP
    i := i + 1; n := CASE WHEN r->>'row' ~ '^\d{1,6}$' THEN (r->>'row')::int ELSE i END;
    v_roll := upper(btrim(coalesce(r->>'roll_no',''))); v_name := btrim(coalesce(r->>'full_name','')); v_email := lower(btrim(coalesce(r->>'email','')));
    IF v_roll !~ '^[A-Z0-9][A-Z0-9/_-]{0,29}$' THEN rej := rej || jsonb_build_object('row',n,'reason','Roll number is missing or invalid'); CONTINUE; END IF;
    IF length(v_name) NOT BETWEEN 1 AND 120 THEN rej := rej || jsonb_build_object('row',n,'reason','Full name is required (up to 120 characters)'); CONTINUE; END IF;
    IF length(v_email) > 254 OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN rej := rej || jsonb_build_object('row',n,'reason','Email address is missing or invalid'); CONTINUE; END IF;
    IF coalesce(btrim(r->>'semester'),'') !~ '^(1[0-2]|[1-9])$' THEN rej := rej || jsonb_build_object('row',n,'reason','Semester must be a number from 1 to 12'); CONTINUE; END IF;
    SELECT id INTO v_prog FROM public.programs WHERE code = upper(btrim(coalesce(r->>'program_code','')));
    IF v_prog IS NULL THEN rej := rej || jsonb_build_object('row',n,'reason','Unknown programme code'); CONTINUE; END IF;
    IF EXISTS (SELECT 1 FROM public.students WHERE email = v_email AND roll_no <> v_roll) THEN rej := rej || jsonb_build_object('row',n,'reason','Email is already used by another student'); CONTINUE; END IF;
    IF EXISTS (SELECT 1 FROM public.students WHERE roll_no = v_roll AND user_id IS NOT NULL AND email <> v_email) THEN rej := rej || jsonb_build_object('row',n,'reason','Email cannot change after a login is created'); CONTINUE; END IF;
    INSERT INTO public.students(roll_no,full_name,email,program_id,semester) VALUES (v_roll,v_name,v_email,v_prog,btrim(r->>'semester')::int)
      ON CONFLICT (roll_no) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, program_id = EXCLUDED.program_id, semester = EXCLUDED.semester
      RETURNING (xmax = 0) INTO v_new;
    IF v_new THEN ins := ins + 1; ELSE upd := upd + 1; END IF;
  END LOOP;
  PERFORM public.log_action(auth.uid(),'import_students','students',NULL,jsonb_build_object('inserted',ins,'updated',upd,'rejected',jsonb_array_length(rej)));
  RETURN jsonb_build_object('inserted',ins,'updated',upd,'rejected',rej);
END $$;

CREATE FUNCTION public.import_schedule(_assessment_id uuid, _rows jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; i int := 0; n int; ins int := 0; upd int := 0; rej jsonb := '[]'::jsonb;
  v_assessment text; v_subject uuid; v_date date; v_start time; v_end time; v_venue text; v_new boolean;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF _rows IS NULL OR jsonb_typeof(_rows) <> 'array' THEN RAISE EXCEPTION 'Rows must be a list'; END IF;
  IF jsonb_array_length(_rows) > 1000 THEN RAISE EXCEPTION 'An import can hold at most 1000 rows'; END IF;
  SELECT name INTO v_assessment FROM public.assessments WHERE id = _assessment_id;
  IF v_assessment IS NULL THEN RAISE EXCEPTION 'Assessment not found'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(_rows) LOOP
    i := i + 1; n := CASE WHEN r->>'row' ~ '^\d{1,6}$' THEN (r->>'row')::int ELSE i END;
    IF lower(btrim(coalesce(r->>'assessment',''))) <> lower(v_assessment) THEN rej := rej || jsonb_build_object('row',n,'reason','Assessment does not match ' || v_assessment); CONTINUE; END IF;
    SELECT id INTO v_subject FROM public.subjects WHERE code = upper(btrim(coalesce(r->>'subject_code','')));
    IF v_subject IS NULL THEN rej := rej || jsonb_build_object('row',n,'reason','Unknown subject code'); CONTINUE; END IF;
    IF coalesce(btrim(r->>'exam_date'),'') !~ '^\d{4}-\d{2}-\d{2}$' THEN rej := rej || jsonb_build_object('row',n,'reason','Exam date must be YYYY-MM-DD'); CONTINUE; END IF;
    BEGIN v_date := btrim(r->>'exam_date')::date; EXCEPTION WHEN others THEN rej := rej || jsonb_build_object('row',n,'reason','Exam date is not a real date'); CONTINUE; END;
    IF coalesce(btrim(r->>'start_time'),'') !~ '^([01]\d|2[0-3]):[0-5]\d$' OR coalesce(btrim(r->>'end_time'),'') !~ '^([01]\d|2[0-3]):[0-5]\d$' THEN rej := rej || jsonb_build_object('row',n,'reason','Times must be HH:MM'); CONTINUE; END IF;
    v_start := btrim(r->>'start_time')::time; v_end := btrim(r->>'end_time')::time;
    IF v_end <= v_start THEN rej := rej || jsonb_build_object('row',n,'reason','End time must be after start time'); CONTINUE; END IF;
    IF coalesce(btrim(r->>'max_marks'),'') !~ '^\d{1,4}$' OR btrim(r->>'max_marks')::int NOT BETWEEN 1 AND 1000 THEN rej := rej || jsonb_build_object('row',n,'reason','Max marks must be a number from 1 to 1000'); CONTINUE; END IF;
    v_venue := nullif(btrim(coalesce(r->>'venue','')),'');
    IF length(v_venue) > 120 THEN rej := rej || jsonb_build_object('row',n,'reason','Venue is too long'); CONTINUE; END IF;
    INSERT INTO public.exams(assessment_id,subject_id,exam_date,start_time,end_time,venue,max_marks) VALUES (_assessment_id,v_subject,v_date,v_start,v_end,v_venue,btrim(r->>'max_marks')::int)
      ON CONFLICT (assessment_id,subject_id) DO UPDATE SET exam_date = EXCLUDED.exam_date, start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time, venue = EXCLUDED.venue, max_marks = EXCLUDED.max_marks
      RETURNING (xmax = 0) INTO v_new;
    IF v_new THEN ins := ins + 1; ELSE upd := upd + 1; END IF;
  END LOOP;
  PERFORM public.log_action(auth.uid(),'import_schedule','exams',_assessment_id::text,jsonb_build_object('inserted',ins,'updated',upd,'rejected',jsonb_array_length(rej)));
  RETURN jsonb_build_object('inserted',ins,'updated',upd,'rejected',rej);
END $$;

CREATE FUNCTION public.link_student_login(_actor_id uuid, _student_id uuid, _user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id = r.user_id WHERE r.user_id = _actor_id AND r.role = 'admin' AND p.is_active AND NOT p.must_change_password) THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  UPDATE public.students SET user_id = _user_id WHERE id = _student_id AND user_id IS NULL RETURNING full_name INTO v_name;
  IF NOT FOUND THEN RAISE EXCEPTION 'Student already has a login'; END IF;
  UPDATE public.profiles SET full_name = v_name, must_change_password = true WHERE id = _user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account not found'; END IF;
  UPDATE public.user_roles SET role = 'student' WHERE user_id = _user_id;
  PERFORM public.log_action(_actor_id,'student_login_created','students',_student_id::text,'{}'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.import_subjects(jsonb), public.import_students(jsonb), public.import_schedule(uuid, jsonb), public.link_student_login(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.import_subjects(jsonb), public.import_students(jsonb), public.import_schedule(uuid, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.link_student_login(uuid, uuid, uuid) TO service_role;