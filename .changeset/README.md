# Changesets

Every `@slotform/*` package is versioned in lockstep (`fixed` in `config.json`), so one changeset
bumps them all together.

Add a changeset with your change:

```bash
pnpm changeset
```

`pnpm release` applies the pending changesets, proves and publishes
(see [publishing](../README.md#publishing)).

The private app (`showcase`) is never versioned or published: changesets leaves a private package alone.
