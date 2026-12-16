# Data model

Plain-language description of what the system stores and who may see or change it. Every table has row-level security; the database, not the screen, decides access. "Signed-in" means any active account. Roles come from the protected `user_roles` table.

## Phase 1: accounts

| Table | What it holds | Who can read | Who can write |
| --- | --- | --- | --- |
| `profiles` | email, full name, active flag, "must change password" flag | own row; admin all | own full name only; everything else through admin server functions |
| `user_roles` | one role per account: admin, teacher or student | own row; admin all | nobody directly; admin server functions only |
| `audit_log` | who did what, to which record, when | admin only | written by the server; rows can never be edited or deleted |

## Phase 2: master data, schedule, past papers

| Table | Columns | Rules in the database |
| --- | --- | --- |
| `programs` | `code` (unique), `name` | code is 1–20 capital letters, digits, `-` or `_` |
| `subjects` | `code` (unique), `name`, `program_id`, `semester` | semester 1–12; a programme with subjects cannot be deleted |
| `students` | `roll_no` (unique), `full_name`, `email` (unique, lower case), `program_id`, `semester`, `is_active`, `user_id` (unique, empty until a login is created) | semester 1–12; `user_id` links to the student's account |
| `exam_cycles` | `name` (unique), `status` | status is `draft`, `active` or `closed`; default `draft` |
| `assessments` | `cycle_id`, `name`, `kind`, `max_marks`, `sort_order`, `schedule_pdf_path` | kind is `mid`, `final` or `other`; one name per cycle; marks 1–1000 |
| `exams` | `assessment_id`, `subject_id`, `exam_date`, `start_time`, `end_time`, `venue`, `max_marks`, `type` | one exam per assessment and subject; end time after start time; type `theory` (default), `lab` or `online` |
| `question_papers` | `subject_id`, `year`, `assessment_label`, `title`, `file_path`, `uploaded_by`, `created_at` | past papers only; `uploaded_by` is filled from the signed-in session, never from the browser |

### Who can do what

| Table | Admin | Teacher | Student | Not signed in |
| --- | --- | --- | --- | --- |
| `programs`, `subjects`, `exam_cycles`, `assessments` | read and write | read | read | nothing |
| `students` | read and write | **no access** | only their own row | nothing |
| `exams` | read and write | read all | only exams whose subject is in their own programme and semester | nothing |
| `question_papers` | read and write | read | read | nothing |

### Files

Two private stores, PDF only, 10 MB per file (enforced by the store and checked again in the browser, including the file's first bytes):

- `schedule-pdfs`: the official schedule PDF of an assessment.
- `question-papers`: past papers only. Current exam papers must never be stored here.

Admins upload and remove files. Signed-in users open a file through a link that expires after one minute. People who are not signed in cannot get a link.

### Imports

The import wizard checks every row in the browser, then sends the valid rows to an admin-only database procedure that checks them again and saves them in one transaction.

| Procedure | CSV columns | Unique key (re-import updates, never duplicates) |
| --- | --- | --- |
| `import_subjects` | `code, name, program_code, semester` | subject code |
| `import_students` | `roll_no, full_name, email, program_code, semester` | roll number |
| `import_schedule` (per assessment) | `assessment, subject_code, exam_date (YYYY-MM-DD), start_time (HH:MM), end_time, venue, max_marks` | assessment + subject |

Each procedure refuses callers who are not admins, accepts at most 1000 rows, rejects bad rows with a reason (unknown programme or subject code, invalid date or time, end before start, an email used by another student, an email change after a login exists), returns how many rows were added, updated and rejected, and writes one audit-log entry. Templates with two fake rows each are in `public/templates/`.

### Student logins

"Create logins" (Master data → Students) runs on the server after confirming the caller is an admin. For up to 200 active students without a login it first looks for an existing account with the same email, ignoring case (`link_existing_student_login`). A student account is linked as it is, with no new user and no password change, and logged as `student_login_linked`. A teacher or admin account is skipped ("Email belongs to a non-student account"). When no account exists it creates a confirmed account with the admin's temporary password, sets the role to student, requires a password change at first sign-in, links it and logs `student_login_created`. The screen lists one result per student: created, linked, or skipped with the reason. The privileged key is used only on the server.

## Phase 3: evaluator assignment and answer scripts

| Table | Columns | Rules in the database |
| --- | --- | --- |
| `teacher_subjects` | `teacher_id` (account), `subject_id`, `created_at` | one row per teacher and subject; the account must hold the teacher role; every add and remove writes an audit-log entry (`evaluator_assigned`, `evaluator_removed`) |
| `answer_scripts` | `exam_id`, `student_id`, `file_path` (unique), `file_size`, `status`, `uploaded_by`, `uploaded_at` | one script per exam and student; status is `uploaded` (default), `in_evaluation`, `submitted` or `published`; size 1 byte to 15 MB; an exam or student with scripts cannot be deleted |

### Who can do what

| Table | Admin | Teacher | Student | Not signed in |
| --- | --- | --- | --- | --- |
| `teacher_subjects` | read, add, remove | only their own rows | nothing | nothing |
| `answer_scripts` | read all; writes only through `register_script` | read only scripts whose exam subject is assigned to them | nothing | nothing |

Nobody, including admins, can insert, update or delete `answer_scripts` rows directly, and there is no delete in the MVP. Teachers still have no access to the `students` table.

### Files

`answer-scripts` is a private store, PDF only, 15 MB per file. Path: `{exam_id}/{ROLLNO}_{SUBJECTCODE}.pdf` (capital letters).

- Admins upload and open any script.
- A file can be overwritten only while its script is still `uploaded`; a file can be removed only when no script row points to it (used to clean up an upload that could not be recorded).
- A teacher can open a file only if an `answer_scripts` row has that path and its exam subject is assigned to that teacher.
- Students and people who are not signed in cannot open, list or upload anything. There are no public links; signed links expire after 5 minutes.

### Procedures

| Procedure | Who | What it does |
| --- | --- | --- |
| `register_script(exam, roll no, file path, file size)` | admin only | checks the exam exists, the student exists, is active and is in the subject's programme and semester, the path is exactly `{exam_id}/{ROLLNO}_{SUBJECTCODE}.pdf`, the size is allowed and the file is in the store; adds the script or, while status is `uploaded`, replaces it; writes `script_registered` or `script_replaced` to the audit log |
| `list_my_scripts(exam)` | teacher only, assigned subjects only | returns script id, roll number, status and upload time; never the student's name or email |
| `my_assigned_exams()` | teacher only | returns assessment name, subject code and name, exam date, scripts uploaded and students expected, for cycles that are not draft |

### Screens

- `/admin/assignments`: subjects with their teachers; add from active teachers, remove, warning for subjects without a teacher.
- `/admin/scripts`: pick cycle, assessment and subject; drop up to 100 PDFs; each file is matched to a student by name before upload and recorded with `register_script` after it; coverage with a CSV of missing scripts; table of uploaded scripts with student names (admins only).
- `/teacher/scripts`: temporary list by roll number with Open; Phase 4 replaces it with a viewer and marks panel.
- `/dev/security-check`: development-only self-check, to be removed before launch.

## Teacher import (Phase 3.1)

No new tables. `importTeachers` (server function, admin session verified first) handles up to 100 rows of `full_name, email, subject_codes` (codes separated by `;`) and one temporary password typed in the dialog.

- `check_teacher_import_row(_actor_id, _email, _subject_codes)` — service role only; requires an active admin; returns `unknown_codes` (with the codes), `not_found`, `non_teacher` or `teacher` (with the user id).
- `assign_imported_teacher(_actor_id, _teacher_id, _full_name, _subject_codes)` — service role only; teacher accounts only; fills an empty name; inserts missing `teacher_subjects` rows (`ON CONFLICT DO NOTHING`) and returns how many were added. Never deletes.
- New accounts go through `configure_created_account` (role `teacher`, `must_change_password = true`, `user_created` audit entry).
- Audit: `teachers_imported` once per import (counts in `details`), `evaluator_assigned` per added assignment with the importing admin as actor.

## Registration and demo payment (Phase 4.3)

- `exams.fee_amount` numeric(10,2), default 500, never negative.
- `exam_registrations(student_id, exam_id, status 'pending_payment'|'paid', fee_amount snapshot, payment_id, created_at, paid_at)`, unique per student and exam; removed with the student or exam.
- `payments(student_id, amount, status 'success', method 'mock', reference unique, paid_at)`.
- Access: a student reads only their own rows, admins read all, nobody inserts, updates or deletes from the app.

| Procedure | Who | What it does |
| --- | --- | --- |
| `list_registerable_exams()` | student only | active-cycle exams of the student's programme and semester, with fee and any registration |
| `register_for_exams(exam_ids)` | student only | refuses the whole call if any exam is not eligible; skips exams already registered; copies the fee; audit `exams_registered` |
| `mock_pay(registration_ids)` | student only | DEMO ONLY. All rows must be the caller's and pending (rows are locked, so a double click cannot pay twice); amount summed in SQL; reference `MOCK-` + 8 characters; audit `mock_payment` |

`import_schedule` accepts an optional `fee`; absent or blank keeps the existing fee (new exams get 500).

## Marks entry and result batches (Phase 4.5)

| Table | Holds | Access |
| --- | --- | --- |
| `script_marks` | current total marks of one script (`script_id` key, `marks` numeric(5,1) >= 0, `entered_by`, `updated_at`) | read: admin, assigned teacher; no direct writes |
| `script_marks_history` | every saved version (`script_id`, `marks`, `changed_by`, `changed_at`), filled by a trigger, insert-only | read: admin, assigned teacher; no direct writes |
| `result_batches` | one row per exam: `status` draft / pending_approval / returned / published, who submitted and reviewed, `return_remark`, `published_at` | read: admin, assigned teacher; no direct writes |

| Routine | Caller | Rule |
| --- | --- | --- |
| `save_marks(script, marks)` | assigned teacher | 0 to the exam's maximum in steps of 0.5; starts the draft batch; refused while the batch is pending approval or published; script becomes `in_evaluation` |
| `submit_result_batch(exam)` | assigned teacher | only from draft or returned, only when every uploaded script has marks; batch becomes `pending_approval`, scripts `submitted`, remark cleared, audit entry with the summary |
| `list_my_scripts(exam)` | assigned teacher | now also returns marks, the exam's maximum and the batch status, remark and dates; still roll number only |

A trigger on `script_marks` blocks any change while the batch is pending approval or published, whoever makes it. Admin approval, return and publishing are a later phase.

## Admin master control

No new tables and no cascading app deletion. `admin_delete_record(entity, id)` is admin-only, locks the target row, deletes it with its audit entry in one transaction, and returns its now-unlinked private PDF paths for Storage API cleanup. Eligible entities are programme, subject, student, cycle, assessment, exam, answer script and past paper.

- Programmes require subjects and students to be removed first; subjects require exams, papers and teacher assignments to be removed first.
- Cycles require assessments to be removed first; assessments require exams to be removed first.
- Students/exams with scripts, registrations, payments or result batches are protected. Scripts in evaluation or with marks/history cannot be deleted.
- `admin_remove_schedule_pdf(assessment)` detaches only the official PDF and writes an audit entry; the assessment and schedule stay intact.
- Login deletion uses a verified admin server function, `admin_check_delete_account`, then the Auth admin API. It preserves student records (`user_id` becomes null), requires teacher assignments to be removed first, blocks marks-history authors, and protects self-deletion and the last active admin.
- `admin_edit_account` is service-only after authorization; it updates the account name and any linked student name together. Email and role are unchanged.
- Past-paper read/insert/update/delete policies are separated: any active admin can edit the metadata, the original uploader is not editable, new uploads still bind to the signed-in uploader, and students/teachers remain read-only.
- Private files are removed only after successful unlinking; cleanup failures are explicitly reported. Internal privileged maintenance can clean test fixtures, but the app exposes no such bypass.
