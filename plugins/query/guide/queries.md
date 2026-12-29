# Queries and writes

What the types and the hover hints do not say. How screens draw them is in
`node_modules/@slotform/ui-core/guide/behavior.md`.

- **`useAbility` denies everything while its rules load.** A sentence such as "you may not do this" would flash.
  To tell the two apart, use the `ability(…)` selection in the act's `blocked`.
- **An ability only hides controls.** The operation's own `can` is what refuses.
- **Keep the record revision with the draft.** The queue orders this caller's writes, not another tab's.
  A refresh cannot authorize a replacement. Advance the base only from the editor's own acknowledged write,
  retaining any edits made while it was waiting.
- **Create `src/app/submission-status.ts` to let people check a write whose outcome is unknown.** Its default
  export is a `SubmissionStatus` that reads the app's own record of the submission where it was sent, and `slotform generate` passes
  it to the provider. On a phone, pass it as `status`. Refreshing a list or record does not prove what happened
  to a submission. A refusal, failure or decision releases the writes waiting on it. Success does too, but a
  versioned write needs the revision it produced. Without that proof the caller can discard waiting writes,
  not send them. Unrelated writes continue.
- **An app that speaks to several installations of its server names each one.** Give the same `installation` to its
  `createApi`, its `createWsClient` and its `invalidateForWrites`. One left out reads and refreshes the page's own.
- **A stream read keeps the latest whole chunks that fit both 10,000 chunks and 4 MiB.** Strings count as
  UTF-8 bytes and other values as the UTF-8 bytes of their JSON. A chunk larger than the limit leaves no
  history. Read a long transcript from where the app stores it.
- **Build a read in one function** that both the route's `loader` and the component call. A `preload` with a
  slightly different input fetches twice and warms nothing.
