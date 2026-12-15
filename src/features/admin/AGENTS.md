# Admin record controls

- Use `DeleteRecordButton` and `admin_delete_record` for record deletion; the database blocks parents with linked data and records an audit entry atomically.
- Delete private PDFs through the Storage API only after unlinking their records; show any cleanup failure rather than claiming full success.
- Account editing/deletion uses authenticated server functions and service-only routines after the caller's admin check; never expose the privileged client to components.
- Login deletion preserves student records and academic history, requires teacher assignments to be removed first, blocks marks-history authors, and protects self-deletion and the last active admin.
- Admins remain read-only on marks; answer-script editing replaces only an uploaded PDF and uses the existing storage/RPC guards.
- Internal service maintenance may clean up linked fixtures; the app never exposes that bypass.
