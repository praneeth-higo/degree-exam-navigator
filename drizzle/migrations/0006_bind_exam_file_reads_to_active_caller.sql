ALTER POLICY exam_files_read ON storage.objects TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.profiles AS caller
    WHERE caller.id = (SELECT auth.uid())
      AND caller.is_active
      AND NOT caller.must_change_password
  )
  AND (
    (bucket_id IN ('schedule-pdfs', 'question-papers') AND public.is_admin())
    OR (bucket_id = 'question-papers' AND EXISTS (
      SELECT 1 FROM public.question_papers AS qp WHERE qp.file_path = objects.name
    ))
    OR (bucket_id = 'schedule-pdfs' AND EXISTS (
      SELECT 1 FROM public.assessments AS a WHERE a.schedule_pdf_path = objects.name
    ))
  )
);