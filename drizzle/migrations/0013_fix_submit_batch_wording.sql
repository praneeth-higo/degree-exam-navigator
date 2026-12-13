CREATE OR REPLACE FUNCTION public.submit_result_batch(_exam_id uuid)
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
  IF v_missing > 0 THEN RAISE EXCEPTION '% still % marks', v_missing || CASE WHEN v_missing = 1 THEN ' script' ELSE ' scripts' END, CASE WHEN v_missing = 1 THEN 'needs' ELSE 'need' END; END IF;
  SELECT count(*)::int INTO v_expected FROM public.students st WHERE st.program_id = v_program AND st.semester = v_semester AND st.is_active;
  UPDATE public.result_batches SET status = 'pending_approval', submitted_by = auth.uid(), submitted_at = now(), return_remark = NULL WHERE exam_id = _exam_id;
  UPDATE public.answer_scripts SET status = 'submitted' WHERE exam_id = _exam_id;
  SELECT jsonb_build_object('scripts', count(*), 'average', round(avg(m.marks), 2), 'highest', max(m.marks), 'lowest', min(m.marks), 'expected_students', v_expected, 'uploaded_scripts', v_scripts) INTO v_summary
    FROM public.answer_scripts s JOIN public.script_marks m ON m.script_id = s.id WHERE s.exam_id = _exam_id;
  PERFORM public.log_action(auth.uid(), 'result_batch_submitted', 'result_batches', _exam_id::text, v_summary || jsonb_build_object('previous_status', v_status));
  RETURN v_summary;
END $$;
REVOKE ALL ON FUNCTION public.submit_result_batch(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_result_batch(uuid) TO authenticated, service_role;