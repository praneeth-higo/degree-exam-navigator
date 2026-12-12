CREATE TABLE public.result_batches (
  exam_id uuid PRIMARY KEY REFERENCES public.exams(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'returned', 'published')),
  submitted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitted_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  return_remark text CHECK (return_remark IS NULL OR length(return_remark) <= 1000),
  published_at timestamptz
);
CREATE INDEX result_batches_submitted_by_idx ON public.result_batches (submitted_by);
CREATE INDEX result_batches_reviewed_by_idx ON public.result_batches (reviewed_by);
REVOKE ALL ON public.result_batches FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.result_batches TO authenticated;
GRANT ALL ON public.result_batches TO service_role;
ALTER TABLE public.result_batches ENABLE ROW LEVEL SECURITY;
CREATE POLICY result_batches_read ON public.result_batches FOR SELECT TO authenticated USING (
  (SELECT public.is_admin()) OR ((SELECT public.is_teacher()) AND exam_id IN (
    SELECT e.id FROM public.exams e JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id WHERE ts.teacher_id = (SELECT auth.uid()))));

CREATE TABLE public.script_marks (
  script_id uuid PRIMARY KEY REFERENCES public.answer_scripts(id) ON DELETE CASCADE,
  marks numeric(5,1) NOT NULL CHECK (marks >= 0),
  entered_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX script_marks_entered_by_idx ON public.script_marks (entered_by);
REVOKE ALL ON public.script_marks FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.script_marks TO authenticated;
GRANT ALL ON public.script_marks TO service_role;
ALTER TABLE public.script_marks ENABLE ROW LEVEL SECURITY;
CREATE POLICY script_marks_read ON public.script_marks FOR SELECT TO authenticated USING (
  (SELECT public.is_admin()) OR ((SELECT public.is_teacher()) AND script_id IN (
    SELECT s.id FROM public.answer_scripts s JOIN public.exams e ON e.id = s.exam_id JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id WHERE ts.teacher_id = (SELECT auth.uid()))));

CREATE TABLE public.script_marks_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id uuid NOT NULL REFERENCES public.answer_scripts(id) ON DELETE CASCADE,
  marks numeric(5,1) NOT NULL,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX script_marks_history_script_idx ON public.script_marks_history (script_id, changed_at DESC);
CREATE INDEX script_marks_history_changed_by_idx ON public.script_marks_history (changed_by);
REVOKE ALL ON public.script_marks_history FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.script_marks_history TO authenticated;
GRANT ALL ON public.script_marks_history TO service_role;
ALTER TABLE public.script_marks_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY script_marks_history_read ON public.script_marks_history FOR SELECT TO authenticated USING (
  (SELECT public.is_admin()) OR ((SELECT public.is_teacher()) AND script_id IN (
    SELECT s.id FROM public.answer_scripts s JOIN public.exams e ON e.id = s.exam_id JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id WHERE ts.teacher_id = (SELECT auth.uid()))));

-- History is insert-only: the saved marks of a version can never be rewritten.
CREATE FUNCTION public.reject_marks_history_update() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.script_id IS DISTINCT FROM OLD.script_id OR NEW.marks IS DISTINCT FROM OLD.marks OR NEW.changed_at IS DISTINCT FROM OLD.changed_at OR (NEW.changed_by IS NOT NULL AND NEW.changed_by IS DISTINCT FROM OLD.changed_by) THEN
    RAISE EXCEPTION 'Marks history cannot be changed';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER script_marks_history_no_update BEFORE UPDATE ON public.script_marks_history FOR EACH ROW EXECUTE FUNCTION public.reject_marks_history_update();

CREATE FUNCTION public.block_locked_marks() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_status text;
BEGIN
  SELECT b.status INTO v_status FROM public.answer_scripts s JOIN public.result_batches b ON b.exam_id = s.exam_id WHERE s.id = NEW.script_id;
  IF v_status IN ('pending_approval', 'published') THEN RAISE EXCEPTION 'Marks are locked: this result batch is % and cannot be changed', replace(v_status, '_', ' ') USING ERRCODE = 'P0001'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER script_marks_block_locked BEFORE INSERT OR UPDATE ON public.script_marks FOR EACH ROW EXECUTE FUNCTION public.block_locked_marks();

CREATE FUNCTION public.record_marks_history() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.script_marks_history(script_id, marks, changed_by, changed_at) VALUES (NEW.script_id, NEW.marks, NEW.entered_by, NEW.updated_at);
  RETURN NEW;
END $$;
CREATE TRIGGER script_marks_record_history AFTER INSERT OR UPDATE ON public.script_marks FOR EACH ROW EXECUTE FUNCTION public.record_marks_history();
REVOKE ALL ON FUNCTION public.reject_marks_history_update(), public.block_locked_marks(), public.record_marks_history() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.save_marks(_script_id uuid, _marks numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_exam uuid; v_subject uuid; v_max int; v_status text;
BEGIN
  IF NOT public.is_teacher() THEN RAISE EXCEPTION 'Teacher access required' USING ERRCODE = '42501'; END IF;
  SELECT e.id, e.subject_id, e.max_marks INTO v_exam, v_subject, v_max FROM public.answer_scripts s JOIN public.exams e ON e.id = s.exam_id WHERE s.id = _script_id;
  IF v_exam IS NULL OR NOT EXISTS (SELECT 1 FROM public.teacher_subjects ts WHERE ts.subject_id = v_subject AND ts.teacher_id = auth.uid()) THEN
    RAISE EXCEPTION 'This script is not in a subject assigned to you' USING ERRCODE = '42501';
  END IF;
  IF _marks IS NULL OR _marks < 0 OR _marks > v_max THEN RAISE EXCEPTION 'Marks must be between 0 and %', v_max; END IF;
  IF _marks * 2 <> trunc(_marks * 2) THEN RAISE EXCEPTION 'Marks must be in steps of 0.5'; END IF;
  INSERT INTO public.result_batches(exam_id, status) VALUES (v_exam, 'draft') ON CONFLICT (exam_id) DO NOTHING;
  IF FOUND THEN PERFORM public.log_action(auth.uid(), 'result_batch_started', 'result_batches', v_exam::text, '{}'::jsonb); END IF;
  SELECT b.status INTO v_status FROM public.result_batches b WHERE b.exam_id = v_exam FOR UPDATE;
  IF v_status NOT IN ('draft', 'returned') THEN RAISE EXCEPTION 'Marks are locked: this result batch is %', replace(v_status, '_', ' '); END IF;
  INSERT INTO public.script_marks(script_id, marks, entered_by, updated_at) VALUES (_script_id, _marks, auth.uid(), now())
    ON CONFLICT (script_id) DO UPDATE SET marks = EXCLUDED.marks, entered_by = EXCLUDED.entered_by, updated_at = EXCLUDED.updated_at;
  UPDATE public.answer_scripts SET status = 'in_evaluation' WHERE id = _script_id AND status <> 'in_evaluation';
  RETURN jsonb_build_object('script_id', _script_id, 'marks', _marks, 'status', 'in_evaluation', 'batch_status', v_status);
END $$;

CREATE FUNCTION public.submit_result_batch(_exam_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_subject uuid; v_program uuid; v_semester int; v_status text; v_scripts int; v_missing int; v_summary jsonb; v_expected int;
BEGIN
  IF NOT public.is_teacher() THEN RAISE EXCEPTION 'Teacher access required' USING ERRCODE = '42501'; END IF;
  SELECT sub.id, sub.program_id, sub.semester INTO v_subject, v_program, v_semester FROM public.exams e JOIN public.subjects sub ON sub.id = e.subject_id WHERE e.id = _exam_id;
  IF v_subject IS NULL OR NOT EXISTS (SELECT 1 FROM public.teacher_subjects ts WHERE ts.subject_id = v_subject AND ts.teacher_id = auth.uid()) THEN
    RAISE EXCEPTION 'This subject is not assigned to you' USING ERRCODE = '42501';
  END IF;
  SELECT b.status INTO v_status FROM public.result_batches b WHERE b.exam_id = _exam_id FOR UPDATE;
  IF v_status IS NULL THEN RAISE EXCEPTION 'No marks have been entered for this exam yet'; END IF;
  IF v_status NOT IN ('draft', 'returned') THEN RAISE EXCEPTION 'This result batch is already % and cannot be submitted again', replace(v_status, '_', ' '); END IF;
  SELECT count(*), count(*) FILTER (WHERE m.script_id IS NULL) INTO v_scripts, v_missing
    FROM public.answer_scripts s LEFT JOIN public.script_marks m ON m.script_id = s.id WHERE s.exam_id = _exam_id;
  IF v_scripts = 0 THEN RAISE EXCEPTION 'No scripts have been uploaded for this exam'; END IF;
  IF v_missing > 0 THEN RAISE EXCEPTION '% % still need marks', v_missing, CASE WHEN v_missing = 1 THEN 'script' ELSE 'scripts' END; END IF;
  SELECT count(*)::int INTO v_expected FROM public.students st WHERE st.program_id = v_program AND st.semester = v_semester AND st.is_active;
  UPDATE public.result_batches SET status = 'pending_approval', submitted_by = auth.uid(), submitted_at = now(), return_remark = NULL WHERE exam_id = _exam_id;
  UPDATE public.answer_scripts SET status = 'submitted' WHERE exam_id = _exam_id;
  SELECT jsonb_build_object('scripts', count(*), 'average', round(avg(m.marks), 2), 'highest', max(m.marks), 'lowest', min(m.marks), 'expected_students', v_expected, 'uploaded_scripts', v_scripts) INTO v_summary
    FROM public.answer_scripts s JOIN public.script_marks m ON m.script_id = s.id WHERE s.exam_id = _exam_id;
  PERFORM public.log_action(auth.uid(), 'result_batch_submitted', 'result_batches', _exam_id::text, v_summary || jsonb_build_object('previous_status', v_status));
  RETURN v_summary;
END $$;

DROP FUNCTION public.list_my_scripts(uuid);
CREATE FUNCTION public.list_my_scripts(_exam_id uuid DEFAULT NULL)
RETURNS TABLE(script_id uuid, exam_id uuid, roll_no text, status text, uploaded_at timestamptz, marks numeric, max_marks integer, batch_status text, return_remark text, batch_submitted_at timestamptz, batch_published_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  IF NOT public.is_teacher() THEN RAISE EXCEPTION 'Teacher access required' USING ERRCODE = '42501'; END IF;
  IF _exam_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.exams e JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id WHERE e.id = _exam_id AND ts.teacher_id = auth.uid()) THEN
    RAISE EXCEPTION 'This subject is not assigned to you' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT a.id, e.id, st.roll_no, a.status, a.uploaded_at, m.marks, e.max_marks, coalesce(b.status, 'draft'), b.return_remark, b.submitted_at, b.published_at
    FROM public.answer_scripts a
    JOIN public.exams e ON e.id = a.exam_id
    JOIN public.teacher_subjects ts ON ts.subject_id = e.subject_id AND ts.teacher_id = auth.uid()
    JOIN public.students st ON st.id = a.student_id
    LEFT JOIN public.script_marks m ON m.script_id = a.id
    LEFT JOIN public.result_batches b ON b.exam_id = e.id
    WHERE _exam_id IS NULL OR e.id = _exam_id
    ORDER BY e.exam_date, e.id, st.roll_no;
END $$;

REVOKE ALL ON FUNCTION public.save_marks(uuid, numeric), public.submit_result_batch(uuid), public.list_my_scripts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_marks(uuid, numeric), public.submit_result_batch(uuid), public.list_my_scripts(uuid) TO authenticated, service_role;