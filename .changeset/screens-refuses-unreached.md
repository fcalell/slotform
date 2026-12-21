---
"@slotform/screens": minor
---

Breaking: `screens shoot` and `screens drive` refuse, before opening a browser, a `--url` or `--sign-in` whose host is not this machine's loopback (`localhost`, `*.localhost`, `127.0.0.0/8`, `[::1]`). An origin elsewhere is named with `--reach <origin>[,<origin>]`.
