# Auth

What the types, the hover hints and the errors do not say.

## Selecting methods

- **Configure methods once in `auth({...})`.** With `react()`, import `createAuthClient` and the `AuthClient` type from the generated `.slotform/auth.ts`. Call `createAuthClient()` when the browser needs a client, or pass `{ baseURL }` to reach a different server. The phone client still comes from `@slotform/auth/expo`.
- **After editing methods by hand, run `slotform inspect`.** Install the missing dependencies it lists at the exact versions shown, including `better-auth` and `@better-auth/core` when listed. Setup selects these for you during `init` and `add`. Remove unused peers and schema re-exports when turning a method off.
- **Run `slotform generate` after a change.** Keep the schema re-exports for the selected methods and dialect in `src/schema/index.ts`, then use `slotform db` for table changes.

## Accounts and sign-in

- **`auth.session` always checks the session store.** A cookie can outlive a revoked session. Even an explicit
  `disableCookieCache: false` does not let the cookie answer this operation.
- **Never set `session.freshAge: 0`.** Any stolen cookie could then delete its account. When people without a
  password must be able to delete theirs, write `sendDeleteVerification`.
- **Close sign-up with `signUp: "closed"`**, never with an early return in `sendOTP`, which leaves Google and
  Apple open. A closed app does tell a stranger whether an address has an account.
- **A fixed code from `generateOTP` checks `type` as well as `email`.** The callback also runs for email changes
  and account recovery.
- **A passkey belongs to one domain.** One made under `slotform dev` works only on `localhost`.
- **Node has no rate limiter.** Sign-in limits run on Cloudflare only. On Node, limit `/api/auth` and the
  `auth.signIn` operations in the proxy.
- **`auth({ expo })` makes the session cookie `sameSite: none`,** so browsers send it with requests from other sites.
  Every raw route that changes state then depends on [its origin check](../../api/guide/operations.md#raw-routes).
- **Apple requires account deletion** in an App Store app that creates accounts: `user: { deleteUser: true }`.

## The callbacks file and your own auth plugins

`src/worker/plugins/auth.ts` holds the callbacks, and `plugins` in it takes Better Auth plugins of your own.

- **Import Better Auth's helpers from `@slotform/auth/runtime`**, never from `better-auth`. A second copy has its
  own `APIError`, and a refusal then reads as a crash. The package root is Node code: never import it here.
- **Check the callbacks and each plugin with `satisfies`.** A type annotation erases the plugin's endpoints.

## Tables

- **Never add a column to an auth table.** Keep your data in a table of your own that references `user.id` or
  `organization.id` with `onDelete: "cascade"`.
- **Migrate them with `slotform db`**, never with Better Auth's own CLI, which knows nothing of the committed
  migrations.

## Organizations and scopes

- **Keep an `owner` role, and the `organization`, `member` and `invitation` statements,** when you define your
  own. Better Auth makes the creator an `owner` and checks those statements itself.
- **Take the organization from the operation's scope,** never from the session's active one: two tabs share a
  session.
- **Delete an organization through `api.auth.organization.delete`.** Members and invitations do not cascade, so
  a plain `DELETE` fails.
- **Give each scope's table a unique index on its parent and its slug, and `onDelete: "cascade"` on the
  parent.** Export the table under its SQL name, or a change to it does not refresh the slug lookup.
- **Never name an action `"manage"` or a subject `"all"` in `defineAbility`.** Both are wildcards that grant
  everything.
- **A condition from `defineMembership` is not read by open WebSockets.** A channel that depends on it checks it
  for each message.

## Device keys

- **Use `hashDeviceKey` from `@slotform/auth/runtime/devices`** to look up a key by its stored hash. This is not a substitute for verifying the key.
- **A key can do everything its member can** through the app's operations. Give a machine a member of its own
  with a narrow role.
- **Make one key per machine,** so revoking a lost one ends only it. The machine stores it like a password and
  sends it over HTTPS only.
- **With `mcp()` and `src/worker/mcp.ts`, a key also opens `/mcp`,** so an MCP client that takes a fixed key needs no page and no `mcp: true`. One call
  over MCP spends two lookups.
- **A key allows 600 lookups a minute.** A busy daemon batches its calls.

## MCP clients

Use `mcp()` and `src/worker/mcp.ts` for the MCP server. For browser authorization, enable `auth({ mcp: true })`. The app builds these pages, and the browser reaches each with a signed query string:

1. `/sign-in` calls `api.auth.signIn.verifyOtp` or `api.auth.signIn.magicLink`, or signs in with a passkey.
2. `/connect/organization` calls `api.auth.organization.setActive`. Only a member of several organizations, or of
   none, sees it. An app without organizations has no such page: a grant there acts for the person who gave it.
3. `/connect/consent` shows the client and the organization, then calls `api.auth.oauth.consent`.

- **Pass `oauthQuery` in each of those calls:** the `sig` parameter of `location.search` and every parameter that
  `ba_param` names. Then leave with `window.location.assign(url)`, since the next address may be another site.
- **Only a client with a metadata document can connect.** One that needs dynamic registration cannot.
- **A client keeps one token per server address.** Connecting it to a second organization replaces the first.
- **A refresh token used again after 30 seconds** ends every refresh token that client holds for the member.
