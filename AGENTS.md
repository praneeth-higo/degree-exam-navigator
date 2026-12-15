<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Portal architecture

- Keep portal types in `src/lib/portal-types.ts`, navigation in one typed `src/config/nav.ts`, and demo data in `src/mocks/`; separating these lets all portals share the same structure without server dependencies.
- Map design variables through `src/styles.css` using Tailwind v4 and load external fonts through the root route head; legacy Tailwind config and HTML entry edits are not the framework's configuration points.
- Phase 1 uses app-owned Cloud email/password sessions; all portal routes live beneath the client-only _authenticated gate to prevent SSR session redirect loops.
- Preserve /$role URLs under _authenticated; the shared role layout enforces active status, mandatory password change and role matching before rendering.
- Use the supported TanStack Start runtime and server functions for future server work rather than replacing the framework or adding Supabase Edge Functions; the deployed environment must remain compatible with the project's hosting.
- Keep role dashboard wrappers under `src/features/<role>/components` and reusable dashboard sections under shared components; presentation stays modular and mock data remains separate.
- Keep remembered desktop collapse state in AppShell and switch to a route-closing drawer below 1024px; this preserves desktop preferences while navigating on smaller screens.
- Reuse the global stylesheet's root token definitions in standalone fallback HTML; this prevents a separate error-page palette from drifting.

- Store roles only in protected user_roles, joining them into the account model; editable profile fields must not confer privileges.
- Admin and password operations use authenticated server functions with verified users; privileged clients are dynamically loaded after authorization and sensitive writes plus audit records use atomic RPCs.
- The root AuthProvider owns the single session listener and account query; logout cancels and clears protected queries before clearing the session and replacing navigation.
- Reuse PasswordField for password inputs so local visibility controls preserve form registration and never submit the form.
- Sign-in entries live in `src/features/auth/api/login-doors.ts`; the landing cards, `/login?role=` and the role-match check all read it so the entries cannot drift apart.
- Accounts are created only by an admin through `createUser` and the `configure_created_account` RPC, with public signup disabled and no self-registration endpoint; every new account must change its temporary password at first sign-in.

## Admin data (Phase 2)

- Built admin screens are registered in `src/features/admin/pages.tsx` (component + query preload); the `$role/$page` route reads it so adding a screen never touches routing.
- Admin reads and simple writes use the browser client under RLS; bulk imports go through admin-only `import_*` RPCs that re-validate and upsert, so the database stays the authority on every row.
- CSV imports reuse `components/data/ImportWizard` with a Zod row schema and an RPC runner; add a new import by adding a schema, a template in `public/templates/` and an RPC, not a new wizard.
- Simple add/edit dialogs reuse `components/data/RecordFormDialog` with a field list and a Zod schema; this keeps forms consistent and files small.
- All uploads go through `features/admin/api/files.ts` (PDF-only, 10 MB, header check) and private buckets opened by one-minute signed URLs; no public file URLs.
- Student login creation is a server function plus the service-role-only `link_student_login` RPC, replacing the Edge Function named in the brief because this stack does not use Edge Functions.
- Per-student login provisioning lives in `features/admin/api/student-logins.server.ts` and asks the service-role-only `link_existing_student_login` RPC before creating a user; the database decides whether an existing account may be linked, so roles are never judged in app code.

- Summary counts above tables come from head-count queries in `features/admin/api/counts.ts`, keyed under the list's query key so list invalidations refresh them; never count loaded rows, which are capped.
- Admin list tables use `CappedTable` (numbered, footer, 200-row cap applied after sorting); mark action, chip and file columns `sortable: false`.

## Evaluation (Phase 3)

- Built teacher screens register in `src/features/teacher/pages.tsx` like the admin registry; the `$role/$page` route reads both.
- `answer_scripts` rows are written only by the `register_script` RPC; client file matching (`script-match.ts`) is a preview, the RPC and storage policies are the authority.
- Teacher code reads scripts through `list_my_scripts` / `my_assigned_exams` (roll numbers only) and never joins `students`: teachers must not see names or emails.
- Open private files through `src/lib/signed-file.ts`, which opens the tab before awaiting so it is not blocked as a pop-up.
- Teacher import lives in `features/admin/api/teacher-import.server.ts`; the `check_teacher_import_row` and `assign_imported_teacher` RPCs decide codes, roles and assignments, so app code never judges them. Wizard extras go through its `fields`/`ready`/`counts` props, not a new wizard.
- `/dev/security-check` and `src/features/dev/` are dev-only (`TODO remove before launch`); the route is not-found outside the dev server.


## Student portal (Phase 4.2–4.3)

- Role-shared screens live in `src/features/shared`; role folders pass the default scope (`shared/api/my-scope.ts`), RLS decides what is readable.
- Student rules (registry, registration and payment writes, money): `src/features/student/AGENTS.md`.

## Demo-flow presentation

- Navigation stores enabled flags on every entry; getNav filters and flattens single-child groups, while getPage retains disabled direct URLs to preserve existing links.
- Add user shares a Teacher/Admin-only schema with the protected server function; student provisioning stays in Master data so alternate callers cannot bypass the dialog.

- Admin record-control rules live in `src/features/admin/AGENTS.md`; reuse the protected deletion path so linked records and academic history remain safe.
