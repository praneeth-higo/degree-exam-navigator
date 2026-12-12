# Student portal

- Built screens register in `pages.tsx`, like the admin and teacher registries; why: the `$role/$page` route reads it, so routing never changes.
- Registration and payment write only through the `register_for_exams` / `mock_pay` RPCs, sending ids and never amounts; why: client totals are display only, the database recomputes them.
- Show money with `src/lib/money.ts` (Indian format); why: one format everywhere.
- Optional CSV columns go through ImportWizard `optionalColumns`; why: absent columns must not overwrite stored values.
