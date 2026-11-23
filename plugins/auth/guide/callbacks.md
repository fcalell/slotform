# Auth callbacks

`src/worker/plugins/auth.ts` holds the code auth runs for you: sending a code, an invitation, a
deletion link. `slotform init` and `slotform add auth` scaffold it; the generated worker imports it.

```ts
// src/worker/plugins/auth.ts
import type { AuthCallbacks } from "@slotform/auth/runtime";

const callbacks: AuthCallbacks<Env> = {
  async sendOTP({ email, code, type, env }) {
    // send code to email through a binding or a secret on env; type says why
  },
  async sendInvitation({ invitationId, email, organization, inviter, env }) {
    const url = `${env.APP_URL}/invitations/${invitationId}`;
    // send url to email, naming inviter.name and organization.name
  },
};

export default callbacks;
```

Every payload carries `env`, the request's env, so a callback reaches a binding or a secret
through it. `AuthCallbacks<Env>` types it with the worker's `Env`; bare `AuthCallbacks` leaves it
`unknown`.

| Callback | Runs when |
| --- | --- |
| `sendOTP` | A one-time code is issued. `type` is `sign-in`, `email-verification`, `forget-password` or `change-email` (`OtpType`). Required while `emailOtp` is on |
| `sendMagicLink` | A magic link is requested. It carries `email`, the `url` to send and its `token`. Required while `magicLink` is on |
| `sendInvitation` | An organization invitation is sent. It carries `invitationId` (what the accept link names), `role`, `organization` (`id`, `name`, `slug`) and `inviter` (`id`, `name`, `email`). An invitation expires after 48 hours. Required while `organization` is on |
| `generateOTP` | A code is about to be generated. Return a string to fix it (a review account's code), `undefined` for a random one. Synchronous |
| `beforeDelete` | `user.deleteUser` is on and an account is about to go. Throw to refuse; clean up storage and personal data here |
| `sendDeleteVerification` | `user.deleteUser` is on: `deleteUser()` emails `url` instead of deleting, and the account goes when the link opens, with no fresh session needed. Implement it in a passwordless app |

## Rules

- The scaffold is a stub: each callback logs its code or link in dev and throws
  (`sendOTP is not implemented: edit src/worker/plugins/auth.ts`) when `SLOTFORM_DEV` is not `1`, so a
  deployed stub never writes a sign-in code to the logs. `slotform deploy` refuses while the stub's
  `// TODO` marker line stays for a callback the options require (`sendOTP` with `emailOtp`,
  `sendMagicLink` with `magicLink`, `sendInvitation` with `organization`): implement the send, then
  delete the marker.
- Import only `@slotform/auth/runtime` here, never the package root: the file is bundled
  into the worker, and the root drags in the plugin's Node-only codegen.
- While a callback is required (`sendOTP` with `emailOtp`, `sendMagicLink` with `magicLink`,
  `sendInvitation` with `organization`), a missing file fails `slotform generate`, and a file
  without it makes the worker refuse to start auth. With none of the three on the file is optional.
- Key a `generateOTP` override on `type` as well as `email`: it runs for every code type.
- Without `sendDeleteVerification`, deletion needs a session younger than `session.freshAge`;
  never set `freshAge: 0` to get around it.

## A sign-in flow of your own

A flow auth does not ship (a one-time link, an enrolment token) is a Better Auth plugin you write
and list on `plugins`. It registers after auth's own, under `/api/auth`. A table it declares lives
in `src/schema/index.ts`, exported under the plugin's model name.

```ts
const callbacks = {
  sendOTP({ email, code }) { /* ... */ },
  plugins: [enrolmentLink()],
} satisfies AuthCallbacks<Env>;
```

Check the callbacks and each plugin with `satisfies` (`AuthCallbacks<Env>`, `BetterAuthPlugin`)
rather than annotating them: an annotation erases the plugin's endpoints, which the screens
workbench types their fixtures from ([fixtures](../../screens/guide/fixtures.md#an-auth-plugin-of-your-own)).

A plugin needs Better Auth's own helpers, and the app holds no `better-auth` dependency of its
own: pinning a second copy beside Slotform's would split `APIError` in two, and the router would no
longer read a refusal as its own. Import them from `@slotform/auth/runtime`, never from
`better-auth`: `createAuthEndpoint` (an endpoint), `setSessionCookie` (the cookie of a session
it mints), `customSession` (fields the session read carries), `createAuthMiddleware`,
`getSessionFromCtx`, `APIError`, `isAPIError` and the `BetterAuthPlugin` type.

```ts
import {
  type BetterAuthPlugin, APIError, createAuthMiddleware, getSessionFromCtx,
} from "@slotform/auth/runtime";

export const gate = () => ({
  id: "gate",
  hooks: {
    before: [{
      matcher: (ctx) => ctx.path === "/organization/accept-invitation",
      handler: createAuthMiddleware(async (ctx) => {
        const session = await getSessionFromCtx(ctx); // the endpoint has not resolved it yet
        if (session && !allowed(session.user.email))
          throw new APIError("BAD_REQUEST", { code: "NOT_ALLOWED", message: "Not allowed" });
      }),
    }],
  },
}) satisfies BetterAuthPlugin;
```

Before writing one, check [sign-in](./sign-in.md): a flow every app needs is a shortfall in Slotform
(`node_modules/@slotform/cli/guide/shortfall.md`).

**Check:** `slotform generate`, then `pnpm check` passes, and under `pnpm dev` a sign-in code
reaches `sendOTP`; `slotform deploy` stops at the `// TODO` marker until the stub is replaced.
