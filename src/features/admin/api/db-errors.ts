interface DbError { code?: string }
/** Turns a database refusal into a message the admin can act on; never shows raw errors. */
export function dbMessage(error: DbError, fallback: string, duplicate = 'That value is already in use.') {
  if (error.code === '23505') return duplicate;
  if (error.code === '23503') return 'This record is linked to other records, so it cannot be changed this way.';
  if (error.code === '23514') return 'One of the values is outside the allowed range.';
  if (error.code === '42501') return 'Administrator access required.';
  return fallback;
}
