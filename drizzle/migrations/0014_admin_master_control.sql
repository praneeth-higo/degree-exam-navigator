CREATE FUNCTION public.guard_admin_record_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  CASE TG_TABLE_NAME
  WHEN 'programs' THEN
    IF EXISTS (SELECT 1 FROM public.subjects WHERE program_id=OLD.id) OR EXISTS (SELECT 1 FROM public.students WHERE program_id=OLD.id) THEN RAISE EXCEPTION 'Remove the linked subjects and students before deleting this programme.'; END IF;
  WHEN 'subjects' THEN
    IF EXISTS (SELECT 1 FROM public.exams WHERE subject_id=OLD.id) OR EXISTS (SELECT 1 FROM public.question_papers WHERE subject_id=OLD.id) OR EXISTS (SELECT 1 FROM public.teacher_subjects WHERE subject_id=OLD.id) THEN RAISE EXCEPTION 'Remove the linked exams, past papers and teacher assignments before deleting this subject.'; END IF;
  WHEN 'students' THEN
    IF EXISTS (SELECT 1 FROM public.answer_scripts WHERE student_id=OLD.id) OR EXISTS (SELECT 1 FROM public.exam_registrations WHERE student_id=OLD.id) OR EXISTS (SELECT 1 FROM public.payments WHERE student_id=OLD.id) THEN RAISE EXCEPTION 'This student has answer scripts, registrations or payments. Remove eligible linked records first; payment history is protected.'; END IF;
  WHEN 'exam_cycles' THEN
    IF EXISTS (SELECT 1 FROM public.assessments WHERE cycle_id=OLD.id) THEN RAISE EXCEPTION 'Remove the linked assessments before deleting this cycle.'; END IF;
  WHEN 'assessments' THEN
    IF EXISTS (SELECT 1 FROM public.exams WHERE assessment_id=OLD.id) THEN RAISE EXCEPTION 'Remove the linked exams before deleting this assessment.'; END IF;
  WHEN 'exams' THEN
    IF EXISTS (SELECT 1 FROM public.answer_scripts WHERE exam_id=OLD.id) OR EXISTS (SELECT 1 FROM public.exam_registrations WHERE exam_id=OLD.id) OR EXISTS (SELECT 1 FROM public.result_batches WHERE exam_id=OLD.id) THEN RAISE EXCEPTION 'This exam has answer scripts, registrations or a result batch. Remove eligible linked records first; payment and marks history are protected.'; END IF;
  WHEN 'answer_scripts' THEN
    IF OLD.status <> 'uploaded' OR EXISTS (SELECT 1 FROM public.script_marks WHERE script_id=OLD.id) OR EXISTS (SELECT 1 FROM public.script_marks_history WHERE script_id=OLD.id) THEN RAISE EXCEPTION 'This script is in evaluation or has marks. It cannot be deleted; marks history is protected.'; END IF;
  END CASE;
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.guard_admin_record_delete() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_delete BEFORE DELETE ON public.programs FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();
CREATE TRIGGER guard_delete BEFORE DELETE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();
CREATE TRIGGER guard_delete BEFORE DELETE ON public.students FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();
CREATE TRIGGER guard_delete BEFORE DELETE ON public.exam_cycles FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();
CREATE TRIGGER guard_delete BEFORE DELETE ON public.assessments FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();
CREATE TRIGGER guard_delete BEFORE DELETE ON public.exams FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();
CREATE TRIGGER guard_delete BEFORE DELETE ON public.answer_scripts FOR EACH ROW EXECUTE FUNCTION public.guard_admin_record_delete();

CREATE FUNCTION public.admin_delete_record(_entity text, _id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_table text; v_row jsonb; v_files jsonb := '[]'::jsonb;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required.' USING ERRCODE='42501'; END IF;
  v_table := CASE _entity WHEN 'programme' THEN 'programs' WHEN 'subject' THEN 'subjects' WHEN 'student' THEN 'students' WHEN 'cycle' THEN 'exam_cycles' WHEN 'assessment' THEN 'assessments' WHEN 'exam' THEN 'exams' WHEN 'script' THEN 'answer_scripts' WHEN 'paper' THEN 'question_papers' END;
  IF v_table IS NULL THEN RAISE EXCEPTION 'Unsupported record type.'; END IF;
  EXECUTE format('SELECT to_jsonb(t) FROM public.%I t WHERE id=$1 FOR UPDATE',v_table) INTO v_row USING _id;
  IF v_row IS NULL THEN RAISE EXCEPTION 'This record no longer exists. Refresh the list.'; END IF;
  IF _entity IN ('script','paper') THEN v_files := jsonb_build_array(jsonb_build_object('bucket',CASE _entity WHEN 'script' THEN 'answer-scripts' ELSE 'question-papers' END,'path',v_row->>'file_path')); END IF;
  IF _entity='assessment' AND v_row->>'schedule_pdf_path' IS NOT NULL THEN v_files := jsonb_build_array(jsonb_build_object('bucket','schedule-pdfs','path',v_row->>'schedule_pdf_path')); END IF;
  EXECUTE format('DELETE FROM public.%I WHERE id=$1',v_table) USING _id;
  PERFORM public.log_action(auth.uid(),'record_deleted',v_table,_id::text,v_row);
  RETURN jsonb_build_object('files',v_files);
END $$;
REVOKE ALL ON FUNCTION public.admin_delete_record(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_record(text,uuid) TO authenticated;

CREATE FUNCTION public.admin_remove_schedule_pdf(_assessment_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_path text;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required.' USING ERRCODE='42501'; END IF;
 SELECT schedule_pdf_path INTO v_path FROM public.assessments WHERE id=_assessment_id FOR UPDATE;
 IF NOT FOUND OR v_path IS NULL THEN RAISE EXCEPTION 'No official PDF is attached.'; END IF;
 UPDATE public.assessments SET schedule_pdf_path=NULL WHERE id=_assessment_id;
 PERFORM public.log_action(auth.uid(),'schedule_pdf_removed','assessments',_assessment_id::text,jsonb_build_object('path',v_path));
 RETURN v_path;
END $$;
REVOKE ALL ON FUNCTION public.admin_remove_schedule_pdf(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_remove_schedule_pdf(uuid) TO authenticated;

CREATE FUNCTION public.admin_edit_account(_actor_id uuid,_target_id uuid,_full_name text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id WHERE p.id=_actor_id AND p.is_active AND NOT p.must_change_password AND r.role='admin') THEN RAISE EXCEPTION 'Administrator access required.'; END IF;
 IF length(trim(_full_name)) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Full name must contain 1 to 120 characters.'; END IF;
 UPDATE public.profiles SET full_name=trim(_full_name) WHERE id=_target_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Account not found.'; END IF;
 UPDATE public.students SET full_name=trim(_full_name) WHERE user_id=_target_id;
 PERFORM public.log_action(_actor_id,'account_updated','profiles',_target_id::text,jsonb_build_object('full_name',trim(_full_name)));
END $$;
REVOKE ALL ON FUNCTION public.admin_edit_account(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_edit_account(uuid,uuid,text) TO service_role;

CREATE FUNCTION public.admin_check_delete_account(_actor_id uuid,_target_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row jsonb;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id WHERE p.id=_actor_id AND p.is_active AND NOT p.must_change_password AND r.role='admin') THEN RAISE EXCEPTION 'Administrator access required.'; END IF;
 IF _actor_id=_target_id THEN RAISE EXCEPTION 'You cannot delete your own login.'; END IF;
 SELECT to_jsonb(p) INTO v_row FROM public.profiles p WHERE p.id=_target_id;
 IF v_row IS NULL THEN RAISE EXCEPTION 'Account not found.'; END IF;
 IF EXISTS (SELECT 1 FROM public.teacher_subjects WHERE teacher_id=_target_id) THEN RAISE EXCEPTION 'Remove this teacher''s subject assignments before deleting the login.'; END IF;
 RETURN v_row;
END $$;
REVOKE ALL ON FUNCTION public.admin_check_delete_account(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_check_delete_account(uuid,uuid) TO service_role;

CREATE FUNCTION public.guard_profile_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(610204);
 IF EXISTS (SELECT 1 FROM public.teacher_subjects WHERE teacher_id=OLD.id) THEN RAISE EXCEPTION 'Remove this teacher''s subject assignments before deleting the login.'; END IF;
 IF OLD.is_active AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=OLD.id AND role='admin') AND NOT EXISTS(SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id WHERE p.id<>OLD.id AND p.is_active AND NOT p.must_change_password AND r.role='admin') THEN RAISE EXCEPTION 'The last active administrator login cannot be deleted.'; END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.guard_profile_delete() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_profile_delete BEFORE DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_delete();