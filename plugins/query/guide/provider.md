# The query provider

`QueryProvider` from `@slotform/query/tanstack-query` holds the app's query client and the port the read
hooks of `@slotform/ui-core/react/*` observe through (its hooks run TanStack Query; UI core never
imports it), with the plain functions (retry, an act's wording, a procedure's schema, abilities)
the UI components call. With
`query()` in the config, the generated web app is already wrapped in it. For Expo, mount `QueryProvider` once in the app layout above all reads. A tree drawn outside the provider (a portal of its own) takes the port's
`carry(children)` inside a `PortProvider` from `@slotform/ui-core/react/port`. With no provider
above, a read hook over plain values draws them, an act runs as it is, and a hook or function
that needs a read throws naming `QueryProvider`.

## The caller

The provider holds answers for one caller. When the session (`api.auth.session`) answers another
session id than it last did, or a signed-in caller's query or mutation refuses `unauthenticated`,
every other query is cancelled and reset, every waiting write dropped, every write in flight abandoned,
every confirmation withdrawn and every typed secret and unfinished edit cleared, so the next account
never sees the previous one's work; a live socket reopens under the new caller. A scoped query refused because
its scope is gone (a membership removed: `missing` with the issue on the scope key) resets every
answer of that scope, and a protected query that refuses keeps no answer. A live socket closed with
`authority lost` reads the session again and refreshes every observed query.

An app that switches servers sets `DestinationContext` (`@slotform/ui-core/react/task`, `{ installation,
origin }`) above the provider, as `@slotform/expo`'s generated entry does; another destination is another
caller.

## status: what became of a write

`QueryProvider` takes `status`, `(submission) => Selection<Outcome | undefined>`: the read of the app's
own record of a submission, `undefined` where it has none. It is asked afresh every time. With it, an act whose outcome is unknown offers
Check, which asks it and sends nothing, and the writes [held](./acts.md) behind it are let go by its
answer. Without it the act offers nothing, and only a read or Discard lets them go.

On the web, export it as the default of `src/app/submission-status.ts`: `slotform generate` hands it to
the provider it writes when the file is there. On Expo, pass it to `QueryProvider` yourself. A record
that answers another shape is mapped with `.select`.

```ts
// src/app/submission-status.ts
import type { SubmissionStatus } from "@slotform/query/send";
import { api } from "./lib/api";

const submissionStatus: SubmissionStatus = (submission) =>
	api.submissions.status.query({ submission });

export default submissionStatus;
```

## listen: the phone's network and focus

`QueryProvider` takes `listen`, `{ online?, focus? }` (`QueryListeners` from
`@slotform/ui-core/listen`), each given the manager's setter and returning its cleanup, for a
platform with no window events. To pause reads offline and refresh on return, install `expo-network` and pass `listen` from `@slotform/query/net` to the phone provider. The web needs no listener.

A screen that shows the connection (an offline banner) reads `useOnline()` from
`@slotform/query/tanstack-query`: whether the network is reachable now, as these listeners report it,
which is also what holds a send as unreached.

**Check:** `pnpm check` passes.
