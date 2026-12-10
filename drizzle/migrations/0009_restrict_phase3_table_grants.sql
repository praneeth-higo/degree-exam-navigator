REVOKE ALL ON public.teacher_subjects, public.answer_scripts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.teacher_subjects TO authenticated;
GRANT SELECT ON public.answer_scripts TO authenticated;