# Demo flows contract (source of truth for all demo-flow work)

## Roles
- admin: sets up everything, uploads scripts, monitors registrations and payments, releases hall tickets, approves or returns result batches. READ-ONLY on marks. Never edits marks.
- teacher: assigned subjects only. Enters marks and submits result batches. Never sees student names.
- student: own data only. Registers, pays (mock), sees hall ticket and published results.

## Tables added or changed (all foreign keys to students, exams, subjects and programmes use ON DELETE CASCADE unless stated)
- exams: add fee_amount numeric(10,2) not null default 500, check >= 0
- assessments: add pass_percentage numeric(5,2) not null default 40; hall_tickets_released boolean not null default false; hall_tickets_released_at timestamptz
- exam_registrations: id, student_id, exam_id, status ('pending_payment','paid'), fee_amount (snapshot of the exam fee), payment_id (nullable, set null), created_at, paid_at. Unique (student_id, exam_id).
- payments: id, student_id, amount, status ('success'), method ('mock'), reference (unique), paid_at
- script_marks: script_id (primary key, references answer_scripts), marks numeric(5,1) check >= 0, entered_by (references profiles, set null), updated_at
- script_marks_history: id, script_id, marks, changed_by, changed_at. Insert-only, filled by a trigger on script_marks.
- result_batches: exam_id (primary key, references exams), status ('draft','pending_approval','returned','published'), submitted_by, submitted_at, reviewed_by, reviewed_at, return_remark, published_at

## State machines
- registration: pending_payment -> paid
- hall ticket (computed per student and assessment, never stored): not_registered -> awaiting_payment -> awaiting_release -> ready
- script: uploaded -> in_evaluation (marks saved) -> submitted (batch pending) -> published. A returned batch moves its scripts back to in_evaluation.
- result batch: draft -> pending_approval -> published, or pending_approval -> returned -> pending_approval

## Write paths. Clients never insert or update these tables directly: no client write policies exist.
- student: register_for_exams(exam_ids), mock_pay(registration_ids)
- teacher: save_marks(script_id, marks), submit_result_batch(exam_id)
- admin: set_hall_tickets_released(assessment_id, released), approve_result_batch(exam_id), return_result_batch(exam_id, remark), Edge Function admin-delete-entity
- student reads: list_registerable_exams(), my_hall_tickets(), my_results()
- admin reads: list_result_batches(), get_result_batch(exam_id)
- Every RPC is security definer with a fixed search_path, checks the caller's role and ownership first, validates all input, and writes audit_log for state changes.

## Rules
- A student can register for an exam when the exam's cycle is active and the subject's programme and semester equal the student's.
- Amounts are always computed on the server from the fee_amount snapshot. Never trust an amount from the client.
- Marks are between 0 and exams.max_marks in steps of 0.5. Editable only while the batch is draft or returned.
- Result is Pass when marks >= max_marks * pass_percentage / 100.
- Students see results only from published batches and only their own.
- A hall ticket is ready when the assessment is released AND the student has at least one paid registration in it. It lists only the paid exams.
- Mock payment is demo only. Later, replace the body of mock_pay with a real gateway flow without changing its contract.
