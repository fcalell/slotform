---
"@slotform/auth": minor
---

With `devices: true`, the auth instance's `api.createApiKey({ body: { name, userId } })` is typed, so a server's own bootstrap (a host's local command line, say) issues a member a device key without a browser. Revoking it through `auth.devices.revoke`, or deleting its row, ends it.
