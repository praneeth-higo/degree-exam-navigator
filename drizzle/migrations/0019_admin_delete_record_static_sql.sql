CREATE OR REPLACE FUNCTION public.admin_delete_record(_entity text, _id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_table text; v_row jsonb; v_files jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required.' USING ERRCODE='42501'; END IF;
  -- Every statement is fixed: the record type only chooses a branch, it is never placed into a command.
  CASE _entity
    WHEN 'programme' THEN v_table := 'programs'; DELETE FROM public.programs t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'subject' THEN v_table := 'subjects'; DELETE FROM public.subjects t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'student' THEN v_table := 'students'; DELETE FROM public.students t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'cycle' THEN v_table := 'exam_cycles'; DELETE FROM public.exam_cycles t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'assessment' THEN v_table := 'assessments'; DELETE FROM public.assessments t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'exam' THEN v_table := 'exams'; DELETE FROM public.exams t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'script' THEN v_table := 'answer_scripts'; DELETE FROM public.answer_scripts t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    WHEN 'paper' THEN v_table := 'question_papers'; DELETE FROM public.question_papers t WHERE t.id = _id RETURNING to_jsonb(t) INTO v_row;
    ELSE RAISE EXCEPTION 'Unsupported record type.';
  END CASE;
  IF v_row IS NULL THEN RAISE EXCEPTION 'This record no longer exists. Refresh the list.'; END IF;
  IF _entity IN ('script','paper') THEN v_files := jsonb_build_array(jsonb_build_object('bucket',CASE _entity WHEN 'script' THEN 'answer-scripts' ELSE 'question-papers' END,'path',v_row->>'file_path')); END IF;
  IF _entity='assessment' AND v_row->>'schedule_pdf_path' IS NOT NULL THEN v_files := jsonb_build_array(jsonb_build_object('bucket','schedule-pdfs','path',v_row->>'schedule_pdf_path')); END IF;
  PERFORM public.log_action(auth.uid(),'record_deleted',v_table,_id::text,v_row);
  RETURN jsonb_build_object('files',v_files);
END $function$;