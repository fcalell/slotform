# A destructive change

Dropping or renaming a table, a column or a view. A rename is a drop too: the old name is gone.

During a deploy the old and the new code run together, and a rollback brings the old code back. So the change
takes four releases, each deployed before the next is written.

1. **Expand.** Add the new shape beside the old one, nullable. Write both, and keep reading the old. Do not copy
   the data yet: the code still live writes only the old shape, and a copy would miss those rows.
2. **Copy and switch.** Wait until release 1 is the only code running and no rollback goes behind it. Copy the
   data in a custom migration (`slotform db generate --custom --name backfill_title`), read the new shape, and keep
   writing both.

   ```sql
   UPDATE projects SET title = name WHERE title IS NOT name;
   ```

   After the deploy, check that no row still differs.
3. **Stop writing the old shape.** It stays in the schema, so first make it nullable or give it a default: a
   new row no longer fills it.
4. **Drop it.** Remove it from the schema, run `slotform db generate`, and approve the drop.

## One server that can stop

A Node app with one server and a SQLite file can do it in one release: stop the server, copy the database file,
ship one migration that adds, copies and drops, then start. The copy is the only way back, since the old code
cannot read the new shape.
