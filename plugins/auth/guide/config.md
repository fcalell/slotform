# Auth config

`auth()` in `slotform.config.ts` turns on sign-in, sessions and, when asked, organizations. It needs
`api()` and `db()` in the config, and runs on Cloudflare and on Node alike.

```ts
// slotform.config.ts
auth({
  cookies: { prefix: "my-app" },
  organization: true,
  passkey: {},
  socialProviders: { google: true },
}),
```

## In the screens workbench

With `screens()` in the config, auth answers its own calls in every story: `auth.session` and
Better Auth's `get-session` with a signed-in user, the sign-in steps, `signOut`, `user.update`,
and with `organization` the organization list, `create`, `delete`, `setActive` and
`invitations.create`. With `devices: true` it adds `auth.devices.list` (three keys), `create` and
`revoke`; with `mcp: true` the connect pages' `oauth.client`, `oauth.consent` and the grants
(`oauth.grants.list`, `revoke`). The app's own fixture of any of them wins
([fixtures](../../screens/guide/fixtures.md#a-plugins-fixtures)).

## Options

| Option | Default | Effect |
| --- | --- | --- |
| `cookies.prefix` / `cookies.domain` | `better-auth` / unset | The session cookie's name prefix (a cookie-name token, no spaces; init offers the app name as a slug) and domain |
| `session.expiresIn` | 7 days | Session length, in seconds |
| `session.updateAge` | unset | How often, in seconds, a session's expiry is refreshed |
| `session.freshAge` | 1 day | How young a session must be to count as fresh. `0` turns the check off, so any stolen cookie can delete its account |
| `emailOtp` | `true` | Email one-time-code sign-in; `false` for an OAuth-only app |
| `magicLink` | `false` | Magic-link sign-in; on, `sendMagicLink` is required, see [sign-in](./sign-in.md) |
| `signUp` | `"open"` | Who may create an account: `"open"` or `"closed"` (the owner address and invited addresses), see [sign-in](./sign-in.md#who-may-sign-up) |
| `ownerVar` | `"AUTH_OWNER_EMAIL"` | The env var holding the owner address `signUp: "closed"` admits |
| `socialProviders.google` / `.apple` | off | OAuth, see [sign-in](./sign-in.md) |
| `passkey` | `false` | `{}` turns passkeys on, see [sign-in](./sign-in.md) |
| `organization` | off | `true` or `{ ac, roles }`, see [organizations](./organizations.md) |
| `user.deleteUser` | `false` | Account deletion, see [callbacks](./callbacks.md). A native app on the App Store needs it |
| `mcp` | `false` | An authorization server for MCP clients; needs `organization`, see [mcp-oauth](./mcp-oauth.md) |
| `devices` | `false` | Named, revocable bearer keys a member makes for a machine with no browser, see [devices](./devices.md) |
| `expo` | off | A native client: trusts the deep-link scheme `expo()` registers, or on a server that is no Expo app (a web or node hub serving a separate phone app) `expo: { scheme: "vault" }`, the phone's; see `node_modules/@slotform/expo/guide/native-auth.md` |
| `secretVar` / `appUrlVar` | `AUTH_SECRET` / `APP_URL` | The env var names below |
| `rateLimiter.ip` / `.email` / `.agent` | 100, 3 and 120 per 60 s | Cloudflare rate-limiter `binding`, `limit` and `period` (10 or 60). `agent` is one bucket per MCP grant, bound only with `mcp`. Node has no limiter |

## Env vars

Auth declares its env vars, so each reaches `.dev.vars` on Cloudflare, the dev process on Node,
and the worker's check on its first request, which refuses to serve while one is missing.

| Var | Dev value | Production |
| --- | --- | --- |
| `AUTH_SECRET` | a placeholder of 32 characters or more | 32 characters or more |
| `APP_URL` | the first frontend dev origin, else the server's | the app's public URL; a non-local one while `SLOTFORM_DEV` is set refuses to serve. A Node listener with an origin of its own signs in at that origin instead, with `Secure` cookies when it is https |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` | placeholders, per enabled provider | the provider's credentials |

## Schema

The identity tables are auth's. Re-export them from `src/schema/index.ts`, so they are migrated:
the adapter never creates a table.

```ts
// src/schema/index.ts
export * from "@slotform/auth/schema"; // user, session, account, verification: always
export * from "@slotform/auth/schema/organization"; // organization, member, invitation: with `organization`
export * from "@slotform/auth/schema/passkey"; // passkey: with `passkey`
export * from "@slotform/auth/schema/oauth"; // the OAuth grant tables and jwks: with `mcp`
export * from "@slotform/auth/schema/devices"; // apikey: with `devices`
```

On PostgreSQL the same tables come from `@slotform/auth/schema/postgres` and, under it,
`/organization`, `/passkey`, `/oauth` and `/devices`, with native booleans, `timestamptz` and arrays;
`@slotform/auth/runtime/postgres` exports what `/runtime` does.

## Rules

- Migrate the auth tables with the db plugin's commands, never `@better-auth/cli migrate`.
- Never add a column to an auth table. Data kept per user or per organization lives in your own
  table keyed by `user.id` or `organization.id`, its reference `onDelete: "cascade"`.
- The OAuth tables carry no cascade, so a user with grants cannot be deleted, as one with
  memberships cannot.
- The auth tables' names are entities already: `reads: ["member"]` type-checks without your
  schema exporting them under its own names.
- The session's user has `id`, `name`, `email`, `emailVerified`, `image`, `createdAt` and
  `updatedAt`; type it with `SessionUser` from `@slotform/auth/infer`.
- Type the session from the config, never by hand: it carries `activeOrganizationId` exactly when
  `auth({ organization })` is set.

```ts
// src/shared/session.ts
import type { InferSession } from "@slotform/auth/infer";
import type config from "../../slotform.config";

export type Session = InferSession<typeof config>;
```

**Check:** `slotform generate`, then `pnpm check` passes.
