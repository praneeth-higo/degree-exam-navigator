ALTER TABLE public.exams ADD COLUMN fee_amount numeric(10,2) NOT NULL DEFAULT 500 CONSTRAINT exams_fee_amount_check CHECK (fee_amount >= 0);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'success' CHECK (status IN ('success')),
  method text NOT NULL DEFAULT 'mock' CHECK (method IN ('mock')),
  reference text NOT NULL UNIQUE,
  paid_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_student_paid_idx ON public.payments (student_id, paid_at DESC);
REVOKE ALL ON public.payments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY payments_read ON public.payments FOR SELECT TO authenticated USING (
  (SELECT public.is_admin()) OR ((SELECT public.is_student()) AND student_id IN (SELECT s.id FROM public.students s WHERE s.user_id = (SELECT auth.uid()))));

CREATE TABLE public.exam_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'paid')),
  fee_amount numeric(10,2) NOT NULL CHECK (fee_amount >= 0),
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  CONSTRAINT exam_registrations_student_exam_key UNIQUE (student_id, exam_id),
  CONSTRAINT exam_registrations_paid_has_time CHECK (status <> 'paid' OR paid_at IS NOT NULL)
);
CREATE INDEX exam_registrations_exam_idx ON public.exam_registrations (exam_id);
CREATE INDEX exam_registrations_payment_idx ON public.exam_registrations (payment_id);
REVOKE ALL ON public.exam_registrations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.exam_registrations TO authenticated;
GRANT ALL ON public.exam_registrations TO service_role;
ALTER TABLE public.exam_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY exam_registrations_read ON public.exam_registrations FOR SELECT TO authenticated USING (
  (SELECT public.is_admin()) OR ((SELECT public.is_student()) AND student_id IN (SELECT s.id FROM public.students s WHERE s.user_id = (SELECT auth.uid()))));

CREATE FUNCTION public.list_registerable_exams()
RETURNS TABLE(exam_id uuid, assessment_id uuid, assessment_name text, subject_code text, subject_name text, exam_date date, start_time time, end_time time, venue text, fee_amount numeric, registration_id uuid, registration_status text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE v_student public.students%ROWTYPE;
BEGIN
  IF NOT public.is_student() THEN RAISE EXCEPTION 'Student access required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_student FROM public.students s WHERE s.user_id = auth.uid() AND s.is_active;
  IF NOT FOUND THEN RETURN; END IF;
  RETURN QUERY
    SELECT e.id, a.id, a.name, sub.code, sub.name, e.exam_date, e.start_time, e.end_time, e.venue, e.fee_amount, r.id, r.status
    FROM public.exams e
    JOIN public.assessments a ON a.id = e.assessment_id
    JOIN public.exam_cycles c ON c.id = a.cycle_id AND c.status = 'active'
    JOIN public.subjects sub ON sub.id = e.subject_id
    LEFT JOIN public.exam_registrations r ON r.exam_id = e.id AND r.student_id = v_student.id
    WHERE sub.program_id = v_student.program_id AND sub.semester = v_student.semester
    ORDER BY a.sort_order, a.name, e.exam_date, e.start_time, sub.code;
END $$;

CREATE FUNCTION public.register_for_exams(_exam_ids uuid[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_student public.students%ROWTYPE; v_ids uuid[]; v_eligible int; v_rows jsonb; v_total numeric(12,2);
BEGIN
  IF NOT public.is_student() THEN RAISE EXCEPTION 'Student access required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_student FROM public.students s WHERE s.user_id = auth.uid() AND s.is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'No student record is linked to this login' USING ERRCODE = '42501'; END IF;
  SELECT array_agg(DISTINCT x) INTO v_ids FROM unnest(_exam_ids) x WHERE x IS NOT NULL;
  IF v_ids IS NULL THEN RAISE EXCEPTION 'Select at least one exam'; END IF;
  IF cardinality(v_ids) > 50 THEN RAISE EXCEPTION 'Select at most 50 exams at a time'; END IF;
  SELECT count(*) INTO v_eligible
    FROM public.exams e
    JOIN public.assessments a ON a.id = e.assessment_id
    JOIN public.exam_cycles c ON c.id = a.cycle_id AND c.status = 'active'
    JOIN public.subjects sub ON sub.id = e.subject_id
    WHERE e.id = ANY(v_ids) AND sub.program_id = v_student.program_id AND sub.semester = v_student.semester;
  IF v_eligible <> cardinality(v_ids) THEN RAISE EXCEPTION 'One or more selected exams are not open for registration for your programme and semester. Nothing was registered.'; END IF;
  WITH created AS (
    INSERT INTO public.exam_registrations(student_id, exam_id, status, fee_amount)
    SELECT v_student.id, e.id, 'pending_payment', e.fee_amount FROM public.exams e WHERE e.id = ANY(v_ids)
    ON CONFLICT (student_id, exam_id) DO NOTHING
    RETURNING id, exam_id, fee_amount)
  SELECT coalesce(jsonb_agg(jsonb_build_object('registration_id', cr.id, 'exam_id', cr.exam_id, 'subject_code', sub.code, 'subject_name', sub.name, 'assessment_name', a.name, 'fee_amount', cr.fee_amount) ORDER BY a.sort_order, e.exam_date, sub.code), '[]'::jsonb), coalesce(sum(cr.fee_amount), 0)
    INTO v_rows, v_total
    FROM created cr JOIN public.exams e ON e.id = cr.exam_id JOIN public.subjects sub ON sub.id = e.subject_id JOIN public.assessments a ON a.id = e.assessment_id;
  IF jsonb_array_length(v_rows) > 0 THEN
    PERFORM public.log_action(auth.uid(), 'exams_registered', 'exam_registrations', v_student.id::text, jsonb_build_object('registrations', v_rows, 'total', v_total));
  END IF;
  RETURN jsonb_build_object('registrations', v_rows, 'total', v_total);
END $$;

CREATE FUNCTION public.mock_pay(_registration_ids uuid[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_student public.students%ROWTYPE; v_ids uuid[]; v_count int; v_amount numeric(10,2); v_reference text; v_payment public.payments%ROWTYPE; v_exams jsonb;
BEGIN
  IF NOT public.is_student() THEN RAISE EXCEPTION 'Student access required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_student FROM public.students s WHERE s.user_id = auth.uid() AND s.is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'No student record is linked to this login' USING ERRCODE = '42501'; END IF;
  SELECT array_agg(DISTINCT x) INTO v_ids FROM unnest(_registration_ids) x WHERE x IS NOT NULL;
  IF v_ids IS NULL THEN RAISE EXCEPTION 'Select at least one registration to pay'; END IF;
  IF cardinality(v_ids) > 50 THEN RAISE EXCEPTION 'Pay for at most 50 exams at a time'; END IF;
  -- Rows are locked, so a second click waits here and then finds nothing left to pay.
  SELECT count(*), coalesce(sum(locked.fee_amount), 0) INTO v_count, v_amount FROM (
    SELECT r.fee_amount FROM public.exam_registrations r
    WHERE r.id = ANY(v_ids) AND r.student_id = v_student.id AND r.status = 'pending_payment' FOR UPDATE) locked;
  IF v_count <> cardinality(v_ids) THEN RAISE EXCEPTION 'These registrations are not awaiting payment. Nothing was charged.'; END IF;
  LOOP
    v_reference := 'MOCK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.payments p WHERE p.reference = v_reference);
  END LOOP;
  INSERT INTO public.payments(student_id, amount, status, method, reference) VALUES (v_student.id, v_amount, 'success', 'mock', v_reference) RETURNING * INTO v_payment;
  UPDATE public.exam_registrations r SET status = 'paid', payment_id = v_payment.id, paid_at = v_payment.paid_at WHERE r.id = ANY(v_ids);
  SELECT coalesce(jsonb_agg(jsonb_build_object('registration_id', r.id, 'exam_id', r.exam_id, 'subject_code', sub.code, 'subject_name', sub.name, 'assessment_name', a.name, 'fee_amount', r.fee_amount) ORDER BY a.sort_order, e.exam_date, sub.code), '[]'::jsonb) INTO v_exams
    FROM public.exam_registrations r JOIN public.exams e ON e.id = r.exam_id JOIN public.subjects sub ON sub.id = e.subject_id JOIN public.assessments a ON a.id = e.assessment_id
    WHERE r.payment_id = v_payment.id;
  PERFORM public.log_action(auth.uid(), 'mock_payment', 'payments', v_payment.id::text, jsonb_build_object('reference', v_reference, 'amount', v_amount, 'registration_ids', to_jsonb(v_ids)));
  RETURN jsonb_build_object('payment_id', v_payment.id, 'reference', v_payment.reference, 'amount', v_payment.amount, 'paid_at', v_payment.paid_at, 'exams', v_exams);
END $$;
COMMENT ON FUNCTION public.mock_pay(uuid[]) IS 'DEMO ONLY: marks registrations as paid without charging anyone. Replace the body with a real gateway flow later; keep the contract (input registration ids, server-computed amount).';

REVOKE ALL ON FUNCTION public.list_registerable_exams(), public.register_for_exams(uuid[]), public.mock_pay(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_registerable_exams(), public.register_for_exams(uuid[]), public.mock_pay(uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.import_schedule(_assessment_id uuid, _rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r jsonb; i int := 0; n int; ins int := 0; upd int := 0; rej jsonb := '[]'::jsonb;
  v_assessment text; v_subject uuid; v_date date; v_start time; v_end time; v_venue text; v_new boolean; v_fee numeric(10,2);
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF _rows IS NULL OR jsonb_typeof(_rows) <> 'array' THEN RAISE EXCEPTION 'Rows must be a list'; END IF;
  IF jsonb_array_length(_rows) > 1000 THEN RAISE EXCEPTION 'An import can hold at most 1000 rows'; END IF;
  SELECT name INTO v_assessment FROM public.assessments WHERE id = _assessment_id;
  IF v_assessment IS NULL THEN RAISE EXCEPTION 'Assessment not found'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(_rows) LOOP
    i := i + 1; n := CASE WHEN r->>'row' ~ '^\d{1,6}$' THEN (r->>'row')::int ELSE i END;
    IF lower(btrim(coalesce(r->>'assessment',''))) <> lower(v_assessment) THEN rej := rej || jsonb_build_object('row',n,'reason','Assessment does not match ' || v_assessment); CONTINUE; END IF;
    SELECT id INTO v_subject FROM public.subjects WHERE code = upper(btrim(coalesce(r->>'subject_code','')));
    IF v_subject IS NULL THEN rej := rej || jsonb_build_object('row',n,'reason','Unknown subject code'); CONTINUE; END IF;
    IF coalesce(btrim(r->>'exam_date'),'') !~ '^\d{4}-\d{2}-\d{2}$' THEN rej := rej || jsonb_build_object('row',n,'reason','Exam date must be YYYY-MM-DD'); CONTINUE; END IF;
    BEGIN v_date := btrim(r->>'exam_date')::date; EXCEPTION WHEN others THEN rej := rej || jsonb_build_object('row',n,'reason','Exam date is not a real date'); CONTINUE; END;
    IF coalesce(btrim(r->>'start_time'),'') !~ '^([01]\d|2[0-3]):[0-5]\d$' OR coalesce(btrim(r->>'end_time'),'') !~ '^([01]\d|2[0-3]):[0-5]\d$' THEN rej := rej || jsonb_build_object('row',n,'reason','Times must be HH:MM'); CONTINUE; END IF;
    v_start := btrim(r->>'start_time')::time; v_end := btrim(r->>'end_time')::time;
    IF v_end <= v_start THEN rej := rej || jsonb_build_object('row',n,'reason','End time must be after start time'); CONTINUE; END IF;
    IF coalesce(btrim(r->>'max_marks'),'') !~ '^\d{1,4}$' OR btrim(r->>'max_marks')::int NOT BETWEEN 1 AND 1000 THEN rej := rej || jsonb_build_object('row',n,'reason','Max marks must be a number from 1 to 1000'); CONTINUE; END IF;
    v_venue := nullif(btrim(coalesce(r->>'venue','')),'');
    IF length(v_venue) > 120 THEN rej := rej || jsonb_build_object('row',n,'reason','Venue is too long'); CONTINUE; END IF;
    -- Optional fee: when the column is absent or the cell is blank, an existing exam keeps its fee.
    v_fee := NULL;
    IF btrim(coalesce(r->>'fee','')) <> '' THEN
      IF btrim(r->>'fee') !~ '^\d{1,6}(\.\d{1,2})?$' THEN rej := rej || jsonb_build_object('row',n,'reason','Fee must be 0 or more, in rupees'); CONTINUE; END IF;
      v_fee := btrim(r->>'fee')::numeric;
    END IF;
    INSERT INTO public.exams(assessment_id,subject_id,exam_date,start_time,end_time,venue,max_marks,fee_amount) VALUES (_assessment_id,v_subject,v_date,v_start,v_end,v_venue,btrim(r->>'max_marks')::int,coalesce(v_fee,500))
      ON CONFLICT (assessment_id,subject_id) DO UPDATE SET exam_date = EXCLUDED.exam_date, start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time, venue = EXCLUDED.venue, max_marks = EXCLUDED.max_marks, fee_amount = coalesce(v_fee, public.exams.fee_amount)
      RETURNING (xmax = 0) INTO v_new;
    IF v_new THEN ins := ins + 1; ELSE upd := upd + 1; END IF;
  END LOOP;
  PERFORM public.log_action(auth.uid(),'import_schedule','exams',_assessment_id::text,jsonb_build_object('inserted',ins,'updated',upd,'rejected',jsonb_array_length(rej)));
  RETURN jsonb_build_object('inserted',ins,'updated',upd,'rejected',rej);
END $function$;