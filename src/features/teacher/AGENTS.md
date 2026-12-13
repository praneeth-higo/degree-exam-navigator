# Teacher feature rules

- Marks and result batches are written only through the `save_marks` and `submit_result_batch` RPCs; `marks-rules.ts` mirrors their checks for instant feedback, and the database stays the authority (including the lock).
- Show the database's own refusal text only for errors it raised on purpose (codes `P0001`, `42501`); anything else gets a generic message, so internals never reach the screen.
- Batch state reaches the screen through `list_my_scripts` rows, not a separate query, so marks and lock can never disagree.
