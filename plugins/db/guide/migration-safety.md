# Migration safety

`slotform db check` refuses four things, and `slotform deploy` on d1 refuses the same four before it
touches the cloud:

- **An incomplete set**: the journal, its `.sql` files and drizzle's snapshots disagree: a file or
  snapshot is missing or empty, a `.sql` is not in the journal, or entries are out of order.
  Restore the files from version control.

- **Drift**: `src/schema/index.ts` differs from what the committed migrations build. The fix is
  `slotform db generate`, then commit the migration.
- **A full-text index left without its triggers**: a migration rebuilds an indexed table and no
  later statement creates the index's triggers again. The page is [full-text search](./fts.md).
- **A migration that does not apply**: the check builds an empty in-memory database from every
  committed migration with the runner a deploy and the node server use, and refuses the first
  statement SQLite rejects or a foreign key left pointing at nothing. Fix the schema
  and generate again; a migration not yet applied anywhere may be corrected in its file.

## Drops

A drop is reviewed once, when `slotform db generate` writes it: a change that drops a table, a
column or a view (a rename counts: the old name is gone) lists what it drops and asks first, and
without a terminal it needs `--approve` with the digest it printed. Declining writes nothing. A
committed migration is never reviewed again, so a migration a database has already applied is
never edited to satisfy a later rule. A d1 deploy names what each committed migration drops in the
plan it asks to proceed with.

On d1 the same review names a change that replaces a table (SQLite changes most columns by copying the table, dropping the old one and renaming the copy) or drops one while another table references it `ON DELETE CASCADE`, `SET NULL` or `SET DEFAULT`. D1 keeps foreign keys enforced inside a migration, so dropping the old table runs that action on every referencing row: a cascade deletes them. Approve it only while those tables hold no rows, or wrap it in custom migrations that save the referencing rows before it and restore them after. The node server's runner turns foreign keys off for the migration, so a sqlite app is not affected, and `slotform db push` on d1 refuses such a change while the referencing rows exist.

Approve a drop only as the contract step, or for a shape no release ever used. A deploy is not
atomic: the migrations apply before the new worker goes live, so for a while the old worker runs
against the new database and still reads and writes the dropped shape; its requests fail until
the rollout finishes, and a rollback brings that code back.

## Expand and contract

A rolling deploy expands first (the new shape beside the old, written both ways while the old
stays authoritative), backfills only once no code writes the old shape alone, switches reads,
stops writing the old shape, and contracts last, when no running or rollback code reads it. A
node app whose one server stops for the change can do it offline in one release. The steps are
[make a destructive change](./destructive-change.md).

**Check:** `slotform db check` passes.
