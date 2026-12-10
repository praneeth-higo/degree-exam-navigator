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
