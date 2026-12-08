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
