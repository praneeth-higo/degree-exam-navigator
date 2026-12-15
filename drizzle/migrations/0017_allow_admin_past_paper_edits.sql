CREATE POLICY papers_admin_edit ON public.question_papers FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
REVOKE UPDATE ON public.question_papers FROM authenticated;
GRANT UPDATE (subject_id, year, assessment_label, title, file_path) ON public.question_papers TO authenticated;