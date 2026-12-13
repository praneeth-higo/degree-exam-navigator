# Phase 1 security verification

## Architecture and deliberate safe substitutions

- Cloud owns email/password authentication. Public signup and anonymous accounts are disabled; no signup screen is shipped.
- `profiles` contains email, full name, active status and the required password-change flag. Roles reside exclusively in protected `user_roles`, not in editable profiles or user metadata. The account model joins them for display and redirects.
- Portal URLs are unchanged but sit under the client-only `_authenticated` boundary. Its shared role layout checks verified identity, status, required password change and role before rendering. This is the TanStack equivalent of a ProtectedRoute; there is no component-based access guard that flashes private content.
- App-internal admin actions are authenticated TanStack server functions, not Edge Functions. Each revalidates the user and checks the active administrator role before dynamically loading the privileged client.
- The password server function updates the authenticated Auth endpoint with the caller's verified bearer (the server client has no refresh session), then clears only that caller's flag through a service-only function. Signed-in changes send `current_password`; recovery updates omit it. The flag cannot be cleared directly by browser RPC.
- Administrative account creation confirms the owner-provisioned email on that account only, allowing temporary-password sign-in. Global signup auto-confirm remains unchanged. All created accounts must change their password.
- Account setup/status updates and audit records are atomic database functions. Failed setup attempts delete the incomplete Auth account. Direct client audit inserts and all audit updates/deletes are denied.
- A second migration removes inherited table privileges before granting only the permissions needed. All three tables use RLS with no anonymous access.

## Automated checks

Run `bunx vitest run --maxWorkers=2`. Live integration checks require the managed runtime environment and create/delete temporary fake student/teacher accounts; they skip when Cloud credentials are unavailable. No credentials are printed or saved.

Verified 2026-12-08: 27 tests passed, including live RLS checks and existing navigation/sidebar regressions.

## Manual access tests

Use separate browser sessions for an administrator, teacher and student. Create the two non-admin accounts from Users & roles; change their temporary passwords first.

1. **Student cannot read another profile:** query profiles using the student session and another account's ID. Expect no rows; reading the student's own profile succeeds.
2. **Role cannot be escalated:** attempt to update the student's user_roles row to admin from the browser. Expect permission denied; refresh and confirm role remains student. An attempted role field on profiles is invalid because that column does not exist.
3. **Only full name is editable:** change the student's full name and reload. Expect the saved name. Attempt changes to email, is_active and must_change_password; expect permission denied and unchanged values.
4. **Admin functions are restricted:** as teacher/student, directly invoke listUsers, createUser and setUserStatus using their generated server-function endpoints. Expect administrator-access errors regardless of hidden UI. Service-only setup/status/password-completion database RPCs must also reject both accounts.
5. **Anonymous access:** with no session, query profiles, user_roles and audit_log. Expect permission errors. Open any portal URL; expect the sign-in page. Attempt public signup; expect signup disabled.
6. **Wrong-role navigation:** as a student open /admin/users; expect /student/dashboard and no admin account list. Teachers opening a student URL return to their teacher dashboard.
7. **Temporary passwords:** sign in to a new account; expect /change-password before any portal. A successful current-password/new-password submission opens its assigned dashboard and clears only its own flag.
8. **Inactive accounts:** deactivate a student from the admin list. A fresh sign-in or subsequent navigation signs the student out with an inactive-account message. Inactive admins cannot invoke admin functions. Self-deactivation is rejected.
9. **Audit safety:** only active admins who completed password setup can read audit_log. Students/teachers see no rows. Attempt direct inserts, updates or deletes; expect denial. Even privileged updates/deletes are rejected by the immutable trigger.
10. **Logout:** log out, press Back and reload a protected URL. Expect sign-in rather than cached protected content.
11. **Recovery:** request a link using Forgot password, open it in the same browser, confirm the reset form, choose a new password and sign in again. Recovery must not ask for the current password. Invalid/expired links must offer a new link.

## Browser results

Verified against the real running app with temporary accounts: admin login; account creation and read-back; deactivate/reactivate and read-back; student wrong-role redirect; own-name update surviving reload; mandatory teacher password change; logout; inactive sign-in refusal; desktop and 390px login rendering; no runtime errors. Temporary accounts were removed.

A password setup email for the owner-requested first administrator was accepted by the email service. Delivery and clicking the actual recovery email are not verified. A synthetic recovery-link test was blocked by the platform's consent safeguard, so it was not used. Publish before expecting emailed links to reach the deployed password page; use Forgot password for a fresh link afterward.

## Intentional linter warnings

The four fixed-search-path SECURITY DEFINER role helpers are intentionally executable by authenticated users because RLS and server authorization call them. They take no user-ID parameters, read only the caller's own role/status and return a role or boolean. Their anonymous/public execution grants are revoked. No other linter finding was reported.

## Environment and secrets inventory

| Variable | Location | Exposure/use |
| --- | --- | --- |
| VITE_SUPABASE_URL | Generated committed .env; browser build | Public Cloud endpoint for sign-in and profile reads |
| VITE_SUPABASE_PUBLISHABLE_KEY | Generated committed .env; browser build | Public key; all data access remains RLS restricted |
| VITE_SUPABASE_PROJECT_ID | Generated committed .env | Public integration identifier |
| SUPABASE_URL | Managed server runtime | Server Auth/API requests; never returned to the browser |
| SUPABASE_PUBLISHABLE_KEY | Managed server runtime | Bearer-validated server requests; not privileged |
| SUPABASE_SERVICE_ROLE_KEY | Managed server secret | Privileged account creation and service-only RPC calls, loaded after authorization; never in frontend source |

No external provider keys, Razorpay keys or manually supplied secrets are used in Phase 1. Generated scheduling helpers are unused. Session tokens and temporary passwords are never included in audit details, logs or source. The first administrator's temporary password is random and not disclosed; access is established through the password setup email.

## Phase 2 access checks

Automated in `src/test/phase2-security.integration.test.ts` with temporary fake accounts and records: anonymous reads denied on all seven Phase 2 tables; teachers and students cannot write master data or run imports; re-importing updates instead of duplicating; more than 1000 rows refused; a student sees only their own student record and teachers see none; students see only exams of their own programme and semester while teachers see all and cannot delete; only admins upload past papers; a past-paper file opens by signed link only once it is linked to a past-paper record, and never for anonymous callers or accounts that still hold a temporary password; draft cycles and their assessments are hidden from teachers and students until the cycle is active. Table and file rules are described in `docs/data-model.md`.


## Phase 3 access checks

Automated in `src/test/phase3-security.integration.test.ts` with temporary fake accounts, records and files:

- Only an admin can assign evaluators; only teacher accounts can be assigned; a duplicate is refused; a teacher sees only their own assignments and cannot remove one; students see none; anonymous callers are refused; each add and remove is in the audit log with the admin as actor.
- Only an admin can upload a script file or call `register_script`. The routine refuses a file that is not in the store, an unknown roll number, a student outside the subject's programme and semester, and a path that does not match the roll number and subject code. A second registration replaces the first; both are in the audit log. Admins cannot insert or delete script rows directly, and cannot remove a recorded file.
- Once a script is `in_evaluation`, overwriting the file and re-registering are both refused.
- A teacher reads only script rows and files of assigned subjects; another teacher, a student and an anonymous caller get no rows and no signed link; a teacher cannot overwrite a file; a deactivated teacher gets no link.
- `list_my_scripts` returns `script_id`, `exam_id`, `roll_no`, `status`, `uploaded_at`, marks, the exam's maximum and the batch status, remark and dates (never a name or email), refuses unassigned exams and non-teachers. `my_assigned_exams` returns only assigned exams with counts and refuses students and anonymous callers. Teachers still read no `students` rows.

Unit tests in `src/features/admin/api/script-match.test.ts` cover the file statuses shown before upload (ready, student not found, wrong subject, not in the programme and semester, already uploaded, not a PDF, over 15 MB, duplicate in the batch).

### Manual self-check (development preview only)

Open `/dev/security-check` while signed in. It shows your role and prints PASS or FAIL for the fixed checks of that role. Paste a stored script path (`{exam_id}/{ROLLNO}_{SUBJECTCODE}.pdf`) to include the signed-link check: a student pastes any path, a teacher pastes a path from a subject not assigned to them, an admin pastes any path. The page is marked `TODO remove before launch` and answers "not found" in a published build.

## Phase 4.5 access checks

`src/test/phase4-5-marks.integration.test.ts` (live, temporary data): only the assigned teacher saves marks (range and 0.5 steps enforced, every version kept); other teachers and students read nothing from `script_marks`, `script_marks_history` or `result_batches`; nobody, admin included, writes those tables directly; history rows cannot be rewritten; submitting needs marks on every script, locks marks afterwards, and a returned batch reopens them.
