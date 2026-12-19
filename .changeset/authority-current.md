---
"@slotform/api": minor
"@slotform/auth": minor
"@slotform/node": minor
---

Breaking: The caller's credential kind (`browser`, `device`, `delegated`, `public`, `development`) is `context.credential`, established once per listener and request; `auth: true` reads identity from it alone and `_caller` is gone. Lost authority is one `AuthorityLoss` event on `AUTHORITY_LOST_CHANNEL` (replacing `session-ended`), and the Node hub's `ws.retire(loss)` replaces `ws.closeSession(id)`; the hub re-reads authority before each join and sends nothing past expiry. Device and connected-app management needs a browser credential. An auth refusal carries its field errors as issues.
