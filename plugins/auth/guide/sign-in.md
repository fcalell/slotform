# Sign-in

Email one-time codes are on by default; magic links, OAuth and passkeys are options of `auth()`. A web
app reads the session and signs in and out through the `api.auth.*` operations
([the web app's calls](#the-web-apps-calls)); Better Auth serves the emailed link's verification,
OAuth and passkeys under `/api/auth` on the worker.

## Magic links

`magicLink: true` adds sign-in by emailed link and requires `sendMagicLink({ email, url, token, env })`
in the callbacks file ([callbacks](./callbacks.md)). The token expires in 5 minutes and is spent on
its first verification. An address with no user signs up when its link is first opened.

```ts
auth({ magicLink: true }),
// a web app
const send = useMutation(api.auth.signIn.magicLink.mutation());
await send({ email, callbackURL: "/home" });
```

`callbackURL` is relative or on a trusted origin; the verify redirect refuses any other. A
spent, unknown or expired link redirects to `callbackURL` with `error=INVALID_TOKEN`.

## OAuth

`socialProviders.google` and `.apple` take `true` for the conventional var names
(`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID` / `APPLE_CLIENT_SECRET`) or
`{ clientIdVar, clientSecretVar }` to rename them. Apple takes `appBundleIdentifier` for native
ID-token sign-in.

```ts
auth({ emailOtp: false, socialProviders: { google: true, apple: true } }),
```

`emailOtp: false` makes an OAuth-only app: no code sign-in and no required `sendOTP`.

## Passkeys

`passkey: {}` turns them on with every setting derived: `rpID` from `app.domain`, `rpName` from
`app.name`, the accepted origins from the production CORS list. Set any of them, or
`authenticatorSelection`, on the same object. Re-export the `passkey` table
([config](./config.md)). Under `slotform dev` the ceremony runs on `localhost`, so a passkey enrolled
in dev works only in dev. On a Node listener that serves an origin of its own, the ceremony runs at
that origin. Enrolling needs a session younger than `session.freshAge`: the user
signs in another way first, calls `passkey.addPasskey()`, and signs in with `signIn.passkey()`
after.

## Who may sign up

Every way in makes an account for an address it has not seen: a code or link verified, an OAuth
callback. `signUp` closes that, with one rule for all of them.

| `signUp` | An address with no account may sign up when |
| --- | --- |
| `"open"` (default) | always |
| `"closed"` | it is the owner address, or holds a pending, unexpired organization invitation |

The owner address is the env var `ownerVar` names (`AUTH_OWNER_EMAIL`); the worker refuses to
serve without it. It is the only way into an empty app, so no organization is needed, and the
first visitor of an empty or emptied app never becomes its owner. Two sign-ups for the owner
address meet the account table's unique email: one account results. An address that already has
an account always signs in.

```ts
auth({ signUp: "closed" }),
```

Deleting an account is refused with code `SOLE_OWNER` while it is the only owner of an
organization.

A refused sign-up answers `FORBIDDEN` with code `SIGN_UP_CLOSED` (the `ORPCError`'s `data.code`)
and the sentence "Sign-up is closed. Ask for an invitation to join." in `message`, which a screen
shows. The code and link sends refuse it before an email goes out, so a closed app tells a stranger
whether an address has an account; an OAuth callback redirects with it as `error`.

## The web app's calls

A web app never imports Better Auth's client for what the worker serves as procedures. Each is a
typed operation under `api.auth`, present while its option is on and a type error to name
otherwise.

```ts
const session = useQuery(api.auth.session.query()).data; // { user, session, ...custom } | null
const sendOtp = useMutation(api.auth.signIn.sendOtp.mutation());
const verifyOtp = useMutation(api.auth.signIn.verifyOtp.mutation());
const signOut = useMutation(api.auth.signOut.mutation());
await sendOtp({ email });
await verifyOtp({ email, otp });
await signOut();
```

| Procedure | Option | Input | Answers |
| --- | --- | --- | --- |
| `auth.session` (query) | always | `{ disableCookieCache? }`, optional | `{ user, session } \| null`, the session without its token, beside any field a `customSession` adds; reads `session` |
| `auth.signOut` | always | none | nothing; writes `session` |
| `auth.user.update` | always, session | `{ name?, image? }` | nothing; writes `session`, `member` |
| `auth.signIn.sendOtp` | `emailOtp` | `{ email }` | nothing |
| `auth.signIn.verifyOtp` | `emailOtp` | `{ email, otp (six digits), name?, image?, oauthQuery? }` | `{ user }` (the session is the cookie), or `{ redirect, url }` inside an MCP authorization; writes `session` |
| `auth.signIn.magicLink` | `magicLink` | `{ email, name?, callbackURL?, newUserCallbackURL?, errorCallbackURL?, metadata?, oauthQuery? }` | nothing, or `{ redirect, url }` (else `null`) when `mcp` is on |

Both sends are limited per email (`TOO_MANY_REQUESTS`). A refusal's `code` is the endpoint's
(`BAD_REQUEST` for a wrong code) and its `data.code` Better Auth's (`INVALID_OTP`). The
organization calls are in [organizations](./organizations.md); `oauthQuery` is
[mcp-oauth](./mcp-oauth.md)'s.

Social sign-in and passkeys have no procedure and stay on `createAuthClient` from
`@slotform/auth/client`, Better Auth's React client, given the flags the config sets:

```ts
// src/app/lib/auth.ts
import { createAuthClient } from "@slotform/auth/client";

export const authClient = createAuthClient({ passkey: true });

await authClient.signIn.social({ provider: "google" });
```

`baseURL` defaults to the page's origin.

## The native client

The phone signs in through `@slotform/auth/expo`, set up by `auth({ expo: true })`: its
server option, scaffolded client and sign-in helpers are
`node_modules/@slotform/expo/guide/native-auth.md`.

## Rules

- The server decides which providers exist: a call to a provider the config leaves off fails, and
  its procedure is absent from `AppRouter`.
- Close sign-up with `signUp`, never a `sendOTP` that returns early or a hand-written hook: it
  would leave OAuth open.
- Read the session through `api.auth.session.query()`, never `authClient.useSession()`, in a web app.

**Check:** `pnpm check` passes, and under `pnpm dev` a sign-in sets the session cookie.
