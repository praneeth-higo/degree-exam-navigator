# Phase 0

- [x] Save standing rules and review the uploaded brief.
- [x] Prepare typed navigation and role dashboard mock data.
- [x] Verify navigation configuration tests.
- [x] Apply the supplied Project Knowledge tokens and college rules; retain the project's supported framework and Phase 0-only scope.
- [x] App shell: sidebar, accordions/flyouts, topbar, user menu, page headers.
- [x] Shared data components and token-restricted charts.
- [x] Student, teacher and admin dashboards with development role switching.
- [x] Static login and menu placeholder pages with phase labels.
- [x] Verify desktop/mobile appearance and navigation end-to-end; check role switching, all menu destinations, chart tabs, saved collapse state, table sorting, notifications, profile and static login.

Not in this phase: database tables, authentication or real account actions.

Future-page delivery phases were not provided; placeholders say "Phase 1 or later" rather than inventing a feature schedule.
## Reference palette and Roboto

- [x] Apply the sampled orange, white and light gray palette without changing features.
- [x] Replace Satoshi with Roboto and update saved design knowledge.
- [x] Check desktop and phone appearance; font loaded, no horizontal overflow, nine existing tests passed.

## Phase 0.1: Sidebar controls and token audit

- [x] Move desktop collapse control into the stable-height sidebar header and preserve remembered state and flyouts.
- [x] Use a drawer below 1024px with a topbar menu opener and close it on route changes.
- [x] Replace color bypasses and confirm only Roboto 400/500/700 is loaded.
- [x] Run regression tests and verify desktop, tablet and phone interactions.

Audit changes: dialog, alert-dialog, drawer and sheet overlays now use `bg-ink/80` instead of `bg-black/80`; standalone error-page background, text, buttons and borders reuse global tokens instead of eight hex literals, and its font is Roboto. Existing chart hex strings are attribute selectors matching library defaults, not color assignments; their output already uses tokens and is unchanged. No other color bypasses were found in app source.

Skipped: database, authentication, later-phase features and unrelated layout/copy/palette changes.

## Phase 1: Accounts and base security

- [x] Confirm profiles, connect Cloud and disable public signup.
- [x] Apply profiles, separate roles and immutable audit-log migration with restrictive grants/RLS.
- [x] Implement real login, password recovery, forced password change and portal guards.
- [x] Replace development switcher and mock account menu with real profile/logout.
- [x] Add admin account listing, filters, creation and active-status controls.
- [x] Write security report; 27 tests pass and real signed-in browser flows verified.
- [x] Provision first administrator for emsadminmvp@gmail.com and send password setup link.

Pending external verification: owner clicks the delivered recovery email after publishing; inbox delivery and recovery-link end-to-end are not verified. No other exam features were added.

## Portal chooser and role sign-ins

- [x] First screen with Student, Employee and Admin sign-in entries and a spotlight list (sample notices).
- [x] Each sign-in entry only admits accounts of its own role.
- [x] Student and employee self-registration with college email and own password, no OTP for now (owner changed this; ID + OTP registration is postponed; for it, the admin will add allowed IDs one by one or by uploading a list). Only @college.in emails; students get in immediately, employees wait for an admin to activate them. Sign-in then opens the person's own portal.
- [ ] Administrator password — the owner sets it from the Admin sign-in using "Forgot password"; passwords typed in chat are not applied.

## Admin-only account creation

- [x] Self-registration removed for students and employees (supersedes the college-email registration above); `/register` now leads to sign in.
- [x] Admin creates student and employee accounts in Users with a temporary password; first sign-in forces a password change.

## Phase 2: Master data, cycles and schedule, past papers (admin only)

- [x] Tables with access rules: programmes, subjects, students, exam cycles, assessments, exams, past papers; two private PDF stores.
- [x] Reusable import wizard (template, preview with row errors, confirm, summary) and admin-only import procedures for subjects, students and schedule; re-import updates instead of duplicating; 1000-row limit; audit entry per import.
- [x] Master data screen (Programs, Subjects, Students tabs) with search, add/edit forms, imports and "Create logins".
- [x] Cycles & schedule screen at `/admin/cycles`: cycles with status, assessments, schedule import, official PDF upload and link, schedule table with edit and delete.
- [x] Past papers screen: single upload, bulk upload matched by file name with unmatched items listed, subject and year filters, open by signed link.
- [x] `docs/data-model.md`, unit tests for the import and file rules, live access tests, browser check of all three screens.

Substitution: "Create logins" is a protected server function, not an Edge Function (same behaviour; this stack has no Edge Functions).
Not built (not in this phase): student and teacher screens, deleting cycles, assessments, subjects, students or past papers, deactivating a student from the screen.


## Phase 2.1: Link existing logins

- [x] "Create logins" links a student to an existing student account with the same email (case ignored) without creating a user or changing the password; teacher and admin emails are skipped; otherwise a login is created as before.
- [x] Per-student result list (created, linked, skipped with reason); links are written to the audit log; admin check and 200 cap kept.
- [x] Students table shows "Has login" for students with a login.

Substitution: the change is in the protected server function and a database routine, not an Edge Function (this stack has none).

## Phase 3: Evaluator assignment, answer scripts, secure teacher access

- [x] Tables, access rules, private `answer-scripts` store and the `register_script`, `list_my_scripts`, `my_assigned_exams` procedures.
- [x] Admin: Evaluator assignment at `/admin/assignments` with audit-logged changes and a warning for subjects without a teacher.
- [x] Admin: Answer scripts at `/admin/scripts` with matching, per-file progress, retry, coverage with CSV and the scripts table.
- [x] Teacher: Scripts at `/teacher/scripts` (temporary; Phase 4 adds the viewer and marks panel).
- [x] Menus updated; development-only `/dev/security-check`; docs updated.
- [x] Checked in the running app with temporary accounts: assign and remove, match, upload, replace, coverage CSV, open, teacher list, teacher self-check.

Not in this phase: marks entry, publishing, revaluation, deleting scripts.

## Phase 2.3: Table polish and count summaries

- [x] Shared table: optional "#" column (on for admin list tables), "Showing X of Y records" footer with the unfiltered total when filtered, sort arrows only on sortable columns.
- [x] Count cards above Students, Subjects, Users & roles, Evaluator assignment and Answer scripts, counted by the database.
- [x] Evaluator assignment rows share one height.
- [x] Checked all five screens in the running app against the database totals.

No database changes. Tables still show at most 200 rows at a time (no page buttons were asked for).

## Phase 3.1: Import teachers with subject assignments

- [x] "Import teachers" in Users & roles, reusing the import wizard, with a required temporary password (10+ characters, never read from the file) and `public/templates/teachers.csv` (the owner's four sample rows).
- [x] Server re-checks every row (100 max): new email creates a teacher who must change the password; an existing teacher is kept (name filled only if empty); a non-teacher email or any unknown subject code rejects the whole row. Assignments are only added, never removed or duplicated.
- [x] Per-row results and counts (accounts created, existing teachers matched, assignments added, rows rejected); audit entry per import, per created account and per added assignment.
- [x] Evaluator assignment shows the new assignments right after the import. Checked in the running app with a throwaway teacher (removed) and by live tests.

Substitution: a protected server function plus two service-role-only database routines, not an Edge Function (this stack has none).

## Phase 4.1: Teacher labels and navigation

- [x] Replace Employee labels with Teacher.
- [x] Restrict Add user to Teacher/Admin, keeping student filters and summaries.
- [x] Filter disabled navigation, flatten single-child groups, and update dashboard links and placeholders.
- [x] Run focused tests and check the running app.

No database changes or later-step functionality.

Verification: focused account/navigation/dashboard tests passed; public Teacher entry and login checked in the running app. Signed-in dialogs and menus were not browser-checked because the requester has no matching preview account; no stored accounts were changed for this phase.

## Phase 4.2: Schedule and past papers for students and teachers (read-only)

- [x] Student Schedule at `/student/schedule`: active-cycle exams for the student's programme and semester, grouped by assessment, with the official PDF link and three empty states.
- [x] Teacher Schedule & duties at `/teacher/schedule`: assigned subjects by default, "Show all exams" toggle, programme and semester columns.
- [x] One shared `PastPapersBrowser` for `/student/past-papers` and `/teacher/past-papers` with subject, year, assessment and search filters; files open through 5-minute links.
- [x] Checked in the running app with temporary student and teacher accounts (removed) and by live access tests.

No database changes: the existing access rules already allowed every read. No write access added for students or teachers.

## Phase 4.3: Student exam registration and mock payment

- [x] Database: exam fee, `exam_registrations`, `payments`, and the student-only `list_registerable_exams`, `register_for_exams`, `mock_pay` routines (no direct writes).
- [x] Admin: Fee (rupees) column and field in Cycles & schedule; schedule CSV accepts an optional `fee` column.
- [x] Student Register at `/student/register` with select all, sticky summary and success dialog.
- [x] Student Payments at `/student/payments` with Pending and History tabs, demo checkout and success dialog.
- [x] Checked in the running app with a temporary student (removed) and by live rule tests.

Not in this phase: admin monitoring of registrations and payments, hall tickets.

## Phase 4.5: Marks entry and submit for approval

- [x] Database: `script_marks`, insert-only `script_marks_history`, `result_batches`, the lock while a batch is pending approval or published, and the teacher-only `save_marks` / `submit_result_batch` routines.
- [x] Teacher Scripts: Marks column (saves on Enter or on leaving the box), "N of M scripts marked", "Publish results" with reason text and confirmation summary, batch banners.
- [x] Checked in the running app with a temporary teacher and temporary exam (removed) and by live rule tests.

Not in this phase: the admin approval screen (approve, return, publish) and student results.

## Admin master control
- [x] Add protected record deletion, account editing/deletion, and file removal.
- [x] Add missing controls across built admin screens, preserving linked data and marks.
- [x] Verify access rules and actions in tests and the running app: all eight temporary-record flows passed; private PDFs were removed; no fixture records remained. Final script/past-paper screens have no console or page errors. Full suite: 118 tests; final focused checks: 27 tests passed.
- [x] Owner confirmed: block deletion until linked records are removed deliberately.
