DROP POLICY papers_admin_write ON public.question_papers;
DROP POLICY papers_admin_edit ON public.question_papers;
DROP POLICY papers_read ON public.question_papers;
CREATE POLICY papers_read ON public.question_papers FOR SELECT TO authenticated USING ((SELECT public.is_admin()) OR (SELECT public.is_teacher()) OR (SELECT public.is_student()));
CREATE POLICY papers_admin_insert ON public.question_papers FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()) AND uploaded_by=(SELECT auth.uid()));
CREATE POLICY papers_admin_edit ON public.question_papers FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY papers_admin_delete ON public.question_papers FOR DELETE TO authenticated USING ((SELECT public.is_admin()));