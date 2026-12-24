# @slotform/db

The database of a Slotform app, on Drizzle: Cloudflare D1, a SQLite file or PostgreSQL. It gives each operation a client, and adds the `slotform db` commands for migrations and seeds.

## Install

```bash
slotform add db
```

It needs `api()` beside it. The subpaths are the `exports` of `package.json`, each documented in its types.

## Guide

- [The database](./guide/database.md): the traps of each database.
- [A destructive change](./guide/destructive-change.md): the order in which to drop or rename.

## License

MIT
