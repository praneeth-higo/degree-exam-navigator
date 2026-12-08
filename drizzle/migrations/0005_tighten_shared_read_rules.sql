DROP POLICY IF EXISTS cycles_read ON public.exam_cycles;
CREATE POLICY cycles_read ON public.exam_cycles FOR SELECT TO authenticated
  USING ((public.is_teacher() OR public.is_student()) AND status <> 'draft');

DROP POLICY IF EXISTS assessments_read ON public.assessments;
CREATE POLICY assessments_read ON public.assessments FOR SELECT TO authenticated
  USING ((public.is_teacher() OR public.is_student())
    AND EXISTS (SELECT 1 FROM public.exam_cycles c WHERE c.id = assessments.cycle_id AND c.status <> 'draft'));

DROP POLICY IF EXISTS papers_read ON public.question_papers;
CREATE POLICY papers_read ON public.question_papers FOR SELECT TO authenticated
  USING (public.is_teacher() OR public.is_student());

DROP POLICY IF EXISTS exam_files_read ON storage.objects;
CREATE POLICY exam_files_read ON storage.objects FOR SELECT TO authenticated
  USING (
    (bucket_id = ANY (ARRAY['schedule-pdfs','question-papers']) AND public.is_admin())
    OR (bucket_id = 'question-papers' AND EXISTS (SELECT 1 FROM public.question_papers qp WHERE qp.file_path = objects.name))
    OR (bucket_id = 'schedule-pdfs' AND EXISTS (SELECT 1 FROM public.assessments a WHERE a.schedule_pdf_path = objects.name))
  );