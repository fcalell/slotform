# Migration safety

`slotform db check` refuses five things, and `slotform deploy` on d1 refuses the same five before it
touches the cloud:

- **An incomplete set**: the journal, its `.sql` files and drizzle's snapshots disagree: a file or
  snapshot is missing or empty, a `.sql` is not in the journal, or entries are out of order.
  Restore the files from version control.

- **Drift**: `src/schema/index.ts` differs from what the committed migrations build. The fix is
  `slotform db generate`, then commit the migration.
- **An unacknowledged drop**: a migration drops a table, a column or a view. A rename counts: the
  old name is gone. The check reads every migration, so a later addition cannot hide an earlier
  drop.
- **A full-text index left without its triggers**: a migration rebuilds an indexed table and no
  later statement creates the index's triggers again. The page is [full-text search](./fts.md).
- **A migration that does not apply**: the check builds an empty in-memory database from every
  committed migration with the runner a deploy and the node server use, and refuses the first
  statement SQLite rejects or a foreign key left pointing at nothing. Fix the schema
  and generate again; a migration not yet applied anywhere may be corrected in its file.

A drop is refused because a deploy is not atomic. The migrations apply before the new worker goes
live, so for a while the old worker runs against the new database and still reads and writes the
dropped shape; its requests fail until the rollout finishes.

## Expand and contract

A rolling deploy expands first (the new shape beside the old, written both ways while the old
stays authoritative), backfills only once no code writes the old shape alone, switches reads,
stops writing the old shape, and contracts last, when no running or rollback code reads it. A
node app whose one server stops for the change can do it offline in one release. The steps are
[make a destructive change](./destructive-change.md).

## The marker

A migration whose drop is intentional and safe carries this line, alone on its line, in its `.sql`:

```sql
-- slotform:allow-destructive
```

Add it only when no running code reads the dropped shape: the contract step, or a table no
release ever used. Never add it to make the check pass on a drop the expand step has not made
safe.

**Check:** `slotform db check` passes.
