# Seed data

`src/schema/seed.ts` holds the rows every database starts with: reference data, a demo
organization, a dev user. Rows are typed against each table's insert model, with no SQL and no
column-name mapping.

```ts
// src/schema/seed.ts
import { defineSeed, seedTable } from "@slotform/db/orm";
import { projects } from "./index.ts";

export default defineSeed([
  seedTable(projects, [
    { id: "demo", organizationId: "org_demo", name: "Demo project", createdAt: new Date() },
  ]),
]);
```

## When it runs

- `slotform dev`, after the schema push at start, and again on every save under `src/schema/`:
  schema and seed apply as one refresh, and a failed schema change skips the seed.
- `slotform db seed`, against the local database; `slotform db seed --remote`, against the deployed D1.
- `slotform deploy` on d1, after the migrations.
- `slotform screens serve` and `test`, into the scratch database they build for one run.

The seed is data, never permission to delete. Each run upserts its rows by primary key and keeps
every other row. A table seeded with `[]` is left alone, everywhere. A table without a primary key
can be seeded only into a scratch database the run created empty; anywhere else the seed is
refused, since inserting again would duplicate its rows.

To make a database converge on the seed, export `prune`:

```ts
// src/schema/seed.ts
export const prune = true; // delete the rows of a seeded table that left the seed
```

`prune` applies by itself only to a scratch database. On the local and the deployed database it
applies only through `slotform db seed [--remote]`: the command counts the rows each table would
lose and what their foreign keys do to other tables (rows deleted by a cascade, set to null or
to their default, or rows that block the delete and fail the seed), prints the plan and a digest,
and deletes nothing until you confirm in a terminal or rerun with `--approve <digest>`. On
sqlite the seed counts again under the database's write lock, and on the local D1 (reached through wrangler's `getPlatformProxy`, the state `slotform dev` keeps) it counts again before its one batch; either refuses, seeding nothing, when
the database changed since the review. `slotform dev` and `slotform deploy` never prune. A table seeded with `[]`
loses nothing even with `prune`.

## Rules

- Keep the file erasable TypeScript: `slotform` loads it with a plain `import()` under Node's type
  stripping, so no enums, no parameter properties, no `namespace`, and every relative import
  names its file's extension (`./index.ts`, never `./index`).
- `export default defineSeed([...])`; any other default export is refused.
- Every row carries its primary key; a row without it is refused, and so is a key twice or a
  table seeded twice. Omit any other column to let its SQL default apply.
- A row a user's data points at keeps that link only while its key stays in the seed; give the
  foreign key `onDelete: "set null"` when the row may leave it.

**Check:** `slotform db seed` prints `Seeded`.
