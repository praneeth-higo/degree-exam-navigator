CREATE TABLE public.teacher_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, subject_id)
);
CREATE INDEX teacher_subjects_subject_idx ON public.teacher_subjects (subject_id);
GRANT SELECT, INSERT, DELETE ON public.teacher_subjects TO authenticated;
GRANT ALL ON public.teacher_subjects TO service_role;
ALTER TABLE public.teacher_subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY teacher_subjects_read ON public.teacher_subjects FOR SELECT TO authenticated USING ((SELECT public.is_admin()) OR ((SELECT public.is_teacher()) AND teacher_id = (SELECT auth.uid())));
CREATE POLICY teacher_subjects_admin_insert ON public.teacher_subjects FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY teacher_subjects_admin_delete ON public.teacher_subjects FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

CREATE FUNCTION public.check_teacher_assignment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = NEW.teacher_id AND r.role = 'teacher') THEN RAISE EXCEPTION 'Only teacher accounts can be assigned to a subject' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE FUNCTION public.log_teacher_assignment() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_action(auth.uid(), 'evaluator_assigned', 'teacher_subjects', NEW.id::text, jsonb_build_object('teacher_id', NEW.teacher_id, 'subject_id', NEW.subject_id));
    RETURN NEW;
  END IF;
  PERFORM public.log_action(auth.uid(), 'evaluator_removed', 'teacher_subjects', OLD.id::text, jsonb_build_object('teacher_id', OLD.teacher_id, 'subject_id', OLD.subject_id));
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.check_teacher_assignment(), public.log_teacher_assignment() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER teacher_subjects_role_check BEFORE INSERT OR UPDATE ON public.teacher_subjects FOR EACH ROW EXECUTE FUNCTION public.check_teacher_assignment();
CREATE TRIGGER teacher_subjects_audit AFTER INSERT OR DELETE ON public.teacher_subjects FOR EACH ROW EXECUTE FUNCTION public.log_teacher_assignment();

CREATE TABLE public.answer_scripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
  file_path text NOT NULL UNIQUE,
  file_size int CHECK (file_size BETWEEN 1 AND 15728640),
  status text NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded','in_evaluation','submitted','published')),
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (exam_id, student_id)
);
CREATE INDEX answer_scripts_student_idx ON public.answer_scripts (student_id);
CREATE INDEX answer_scripts_uploaded_by_idx ON public.answer_scripts (uploaded_by);
GRANT SELECT ON public.answer_scripts TO authenticated;
GRANT ALL ON public.answer_scripts TO service_role;
ALTER TABLE public.answer_scripts ENABLE ROW LEVEL SECURITY;
CREATE POLICY answer_scripts_read ON public.answer_scripts FOR SELECT TO authenticated USING (
  (SELECT public.is_admin())
  OR ((SELECT public.is_teacher()) AND exam_id IN (
    SELECT e.id FROM public.exams e JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id WHERE ts.teacher_id = (SELECT auth.uid())
  ))
);

CREATE POLICY answer_script_files_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'answer-scripts' AND (
    (SELECT public.is_admin())
    OR ((SELECT public.is_teacher()) AND EXISTS (
      SELECT 1 FROM public.answer_scripts s JOIN public.exams e ON e.id = s.exam_id JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id
      WHERE s.file_path = objects.name AND ts.teacher_id = (SELECT auth.uid())
    ))
  )
);
CREATE POLICY answer_script_files_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'answer-scripts' AND (SELECT public.is_admin()));
CREATE POLICY answer_script_files_admin_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'answer-scripts' AND (SELECT public.is_admin()) AND NOT EXISTS (SELECT 1 FROM public.answer_scripts s WHERE s.file_path = objects.name AND s.status <> 'uploaded'))
  WITH CHECK (bucket_id = 'answer-scripts' AND (SELECT public.is_admin()));
CREATE POLICY answer_script_files_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'answer-scripts' AND (SELECT public.is_admin()) AND NOT EXISTS (SELECT 1 FROM public.answer_scripts s WHERE s.file_path = objects.name));

CREATE FUNCTION public.register_script(_exam_id uuid, _roll_no text, _file_path text, _file_size int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text; v_program uuid; v_semester int; v_roll text := upper(btrim(coalesce(_roll_no, '')));
  v_student uuid; v_student_program uuid; v_student_semester int; v_active boolean; v_script uuid; v_status text;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501'; END IF;
  SELECT sub.code, sub.program_id, sub.semester INTO v_code, v_program, v_semester FROM public.exams e JOIN public.subjects sub ON sub.id = e.subject_id WHERE e.id = _exam_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exam not found'; END IF;
  SELECT s.id, s.program_id, s.semester, s.is_active INTO v_student, v_student_program, v_student_semester, v_active FROM public.students s WHERE s.roll_no = v_roll;
  IF NOT FOUND THEN RAISE EXCEPTION 'Student not found'; END IF;
  IF NOT v_active OR v_student_program <> v_program OR v_student_semester <> v_semester THEN RAISE EXCEPTION 'Student is not in this subject''s programme and semester'; END IF;
  IF _file_path IS DISTINCT FROM (_exam_id::text || '/' || v_roll || '_' || v_code || '.pdf') THEN RAISE EXCEPTION 'File name does not match the roll number and subject code'; END IF;
  IF _file_size IS NULL OR _file_size NOT BETWEEN 1 AND 15728640 THEN RAISE EXCEPTION 'File must be between 1 byte and 15 MB'; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'answer-scripts' AND o.name = _file_path) THEN RAISE EXCEPTION 'The file has not been uploaded'; END IF;
  SELECT a.id, a.status INTO v_script, v_status FROM public.answer_scripts a WHERE a.exam_id = _exam_id AND a.student_id = v_student FOR UPDATE;
  IF FOUND THEN
    IF v_status <> 'uploaded' THEN RAISE EXCEPTION 'This script is already in evaluation and cannot be replaced'; END IF;
    UPDATE public.answer_scripts SET file_path = _file_path, file_size = _file_size, uploaded_by = auth.uid(), uploaded_at = now() WHERE id = v_script;
    PERFORM public.log_action(auth.uid(), 'script_replaced', 'answer_scripts', v_script::text, jsonb_build_object('exam_id', _exam_id, 'roll_no', v_roll, 'file_size', _file_size));
    RETURN 'replaced';
  END IF;
  INSERT INTO public.answer_scripts(exam_id, student_id, file_path, file_size, uploaded_by) VALUES (_exam_id, v_student, _file_path, _file_size, auth.uid()) RETURNING id INTO v_script;
  PERFORM public.log_action(auth.uid(), 'script_registered', 'answer_scripts', v_script::text, jsonb_build_object('exam_id', _exam_id, 'roll_no', v_roll, 'file_size', _file_size));
  RETURN 'created';
END $$;

CREATE FUNCTION public.list_my_scripts(_exam_id uuid) RETURNS TABLE (script_id uuid, roll_no text, status text, uploaded_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_teacher() THEN RAISE EXCEPTION 'Teacher access required' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.exams e JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id WHERE e.id = _exam_id AND ts.teacher_id = auth.uid()) THEN RAISE EXCEPTION 'This subject is not assigned to you' USING ERRCODE = '42501'; END IF;
  RETURN QUERY SELECT a.id, st.roll_no, a.status, a.uploaded_at FROM public.answer_scripts a JOIN public.students st ON st.id = a.student_id WHERE a.exam_id = _exam_id ORDER BY st.roll_no;
END $$;

CREATE FUNCTION public.my_assigned_exams() RETURNS TABLE (exam_id uuid, assessment_id uuid, assessment_name text, subject_code text, subject_name text, exam_date date, scripts_uploaded int, students_expected int) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_teacher() THEN RAISE EXCEPTION 'Teacher access required' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
    SELECT e.id, a.id, a.name, sub.code, sub.name, e.exam_date,
      (SELECT count(*)::int FROM public.answer_scripts s WHERE s.exam_id = e.id),
      (SELECT count(*)::int FROM public.students st WHERE st.program_id = sub.program_id AND st.semester = sub.semester AND st.is_active)
    FROM public.teacher_subjects ts
    JOIN public.subjects sub ON sub.id = ts.subject_id
    JOIN public.exams e ON e.subject_id = sub.id
    JOIN public.assessments a ON a.id = e.assessment_id
    JOIN public.exam_cycles c ON c.id = a.cycle_id
    WHERE ts.teacher_id = auth.uid() AND c.status <> 'draft'
    ORDER BY e.exam_date, sub.code;
END $$;
REVOKE ALL ON FUNCTION public.register_script(uuid, text, text, int), public.list_my_scripts(uuid), public.my_assigned_exams() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_script(uuid, text, text, int), public.list_my_scripts(uuid), public.my_assigned_exams() TO authenticated, service_role;