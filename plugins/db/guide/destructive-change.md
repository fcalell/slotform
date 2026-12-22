# Make a destructive change

Dropping or renaming a table, a column or a view must never meet code that still reads or writes
the old shape. On a rolling deploy (a Worker, or several servers) the old and new code run
together for a while, and a rollback brings the old code back: that path takes four releases. On
a single server that stops for the change, one offline release does it. Page for the why:
[migration safety](./migration-safety.md).

## Rolling deploy

### 1. Expand

Add the new shape beside the old in `src/schema/index.ts` (for a rename, the new column,
nullable) and run `slotform db generate`. Do not backfill yet: the code still live during this
deploy writes only the old shape, and anything it writes after a backfill would be lost.

Change the code to write both shapes and keep reading the old one, which stays authoritative.
Pages: [schema](./schema.md), [commands](./commands.md).

**Check:** `slotform db check` passes and `pnpm check` passes; commit and deploy.

### 2. Backfill and switch reads

Once the expand release is the only code running, and no rollback would bring back code that
writes only the old shape, run `slotform db generate --custom --name backfill_<field>` and fill it
with the copy:

```sql
UPDATE `projects` SET `title` = `name` WHERE `title` IS NOT `name`;
```

Change the code to read the new shape and keep writing both.

**Check:** `slotform db check` passes; after the deploy,
`SELECT count(*) FROM projects WHERE title IS NOT name` returns 0.

### 3. Stop writing the old shape

Once release 2 is the only code running and no rollback candidate reads the old shape, remove the
old shape from the code (the schema keeps it).

**Check:** `pnpm check` passes; commit and deploy.

### 4. Contract

Remove the old shape from the schema and run `slotform db generate`. It lists what the migration
drops and asks before writing it; approve it only now.

**Check:** `slotform db check` passes; commit and deploy.

A `slotform deploy` on d1 refuses pending migrations that add one shape and drop another together: the worker
now live serves until the new one is up, and no release between them moved it off the old shape.

## Offline on one server

A node app whose only server stops for the change (the boot runner applies migrations before the
server admits work) can do it in one release: stop the server, copy the database file, ship one
migration that adds the new shape, copies the data and drops the old shape (`generate` reviews the
drop),
check the copy, and start the new release. If the migration fails, the runner leaves the database
as it was; if the release itself must be undone, the copy is the recovery, since the old code
cannot read the new shape.
