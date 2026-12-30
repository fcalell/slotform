# Shared forms: integration evidence

The [inventory](findings.md#tanstack-form-centralize-the-editing-contract-in-slotform) compares the libraries. See the [editing guide](../../../packages/ui-core/guide/behavior.md#editing-a-draft) for use.

## Behavior

| Comparison | Observation |
| --- | --- |
| Slipped, local browser fixture | The connection editor switched its required reason when changing from an address to a command. Repeated keys could be added and removed. |
| Chrome, mounted Slipped `AddConnection`, `useForm` and controls with host and proof stand-ins, no live writes | With `setValues` patches, invalid names, command arguments, hosts, key formats, duplicates, counts and value lengths blocked submission, valid active drafts unblocked it and key edits never reached the ordinary validator. |
| Slipped, mail setup | A valid address produced server guesses. IMAP to POP changed the incoming host and port. After manual edits, switching back kept the custom host but replaced the port with the protocol default. |
| Shared hook, real controls with simulated outcomes | A refused field inside a never-opened row was revealed and focused. Closing kept the error in the summary. Resubmitting reopened and focused the field. |
| Delayed and queued work | Two rapid presses sent once. Editing only the password invalidated a pending send and prevented a late refusal from overwriting the new draft. Switching destination away and back invalidated a deferred callback. |
| Shared hook, simulated recovery | A single unreachable send kept the held-write listener and allowed Retry. Failure after a successful send propagated without a second send. |

**Closed socket.** The real [client](../../../plugins/api/src/client.ts#L217) and [Query queue](../../../plugins/query/src/send.ts#L270) called a loopback endpoint, not Slipped. Offline sent nothing and allowed Retry. Invalid input was refused without Retry. Storing an unversioned submission in memory then closing the socket produced `unknown`, never a retry. Each run recorded one original POST. Unrelated writes passed.

- With a status callback, Check proved the change applied. The same proof when another write waited or on reconnect released that write once.
- Without one, Check was absent. The overlapping write stayed held across reconnect. Discard withdrew it without sending.

**Standalone commands and drafts, Chrome.** A typed Button, a Button returning a mutation promise and a shared form used the same Query mutation with a simulated transport. All showed a refusal. After a lost reply, repeating the [command](../../../packages/ui-core/src/react/acts.ts#L556) or choosing Check left one POST, even with a delayed or inconclusive answer. Dismissing the notice, reconnecting or omitting the status reader never queued a duplicate. A new press after proof sent a fresh command. An unchanged form instead reused the proof on Submit and stayed blocked if applied. Changed inputs, callback subjects, edited drafts and separate Menu keys were distinct.

**Slipped, Chrome and local Lights.** In Add a connection, Chrome withheld successful replies from the [form](../../../packages/ui-core/src/react/form.ts#L232) after the real fixture server answered. The socket stayed open. The [generated provider](../../../plugins/query/src/index.ts#L32) used Slipped’s receipt reader (`packages/server/src/app/submission-status.ts:7`).

- After a lost confirmation question, pressing Connect on the unchanged draft checked the original submission in its space. Nothing had applied. Only the next press requested a new question.
- After a lost save reply, Check reported the change applied. Pressing Connect again reused that proof without another save or follow-up probe. The server listed one connection.
- Editing the name started a new draft. After another lost question, an overlapping submission checked that nothing had applied before showing the new name’s question.

**Slipped Chat, two Chrome tabs and a private fixture.** A blank message uploaded nothing. Refusing the second upload left the draft editable and sent no message. After a deliberate retry with the reply withheld, the fixture recorded one applied submission and one targeted run with the text and both filenames. The earlier staged file remained unclaimed (`packages/server/src/app/talk/message.ts:197`, `packages/server/src/conversations.ts:2433`).

Both tabs kept an unresolved draft locked, even after reload. Check could clear it across tabs without resending. If the result stayed unknown, confirmed discard removed only the local draft. It did not cancel delivery or release the [write queue](../../../plugins/query/src/send.ts#L360). An overlapping send was withdrawn before dispatch and stayed editable. A receipt proves acceptance, not delivery to a provider.

**Reopening a domain request.** Text and staged file IDs now travel in one submission (`packages/server/src/conversations.ts:2309`). Pairing a valid file with a missing ID started no run and left the valid file unclaimed. Replaying a successful submission after losing the reply produced one run and one opening note pinned to its step (`packages/server/src/requests.ts:601`, `packages/server/src/workflows/steps/notes.ts:63`). Pinning does not prove the step read it.

## Sharing validation

In Chrome, mounted UI Core controls with controlled responses blocked submission before touch. Editing a dependent field updated the visible issue. String validators still blocked, private edits stayed outside ordinary validation, and server refusals focused the field. Clearing a refusal revealed the remaining local issue. No live server was involved.

Slipped shares browser-safe rules where the draft and the [server](../../../plugins/api/src/execute.ts#L462) check the same value. Paths below are relative to `packages/server/src`.

- **Names.** In memory, 21 copies of `İ` passed the server's length check but became 42 code units after lowercasing in the UI. Both now check the trimmed name (`model/names.ts:4`). Case folding belongs to duplicate detection, not length.
- **Credentials.** The provider editor used to miss the server's upper bound. Both now use the same trimmed limits (`model/credentials.ts:5`). A blank domain replacement keeps the existing key. Whitespace alone is not a replacement.
- **Connections.** The editor checks the slug, active keys and projected command values (`app/settings/add-connection.tsx:59`, `model/capability.ts:7`). Argument names and hosts are lists on the wire, not draft strings. Confirmation and secret writes come later. A mutation input cannot stand in for the draft.

**Open:** Should the webhook editor offer HTTP on loopback? Its HTTPS regex requires a dot and misses inline credentials (`app/settings/channels.ts:86`). The server parses the URL, rejects credentials and permits HTTP on loopback (`webhooks.ts:13`). Sharing that policy would change which addresses the UI accepts.

**In-memory comparison:** TanStack Form Core 1.33.6 with Zod 4.6.7, not a browser or server request.

| Case | Observation and consequence |
| --- | --- |
| Never mounted | The default remained in `getFieldValue`. A valid field had no metadata. An invalid one had the form schema's mount issue in both `getFieldMeta().errorMap` and `getAllErrors().fields`. |
| Mounted then removed | The value survived. Field errors disappeared from both views, but `getAllErrors().form.errorMap` retained them. Revalidation repopulated them. Use form-level issues for active, collapsed controls. |
| [Standard Schema](https://tanstack.com/form/latest/docs/framework/react/guides/validation) | Errors were grouped by path, including `tags[0].id` and the empty root path. These records do not specify which visible field should explain a refusal or which issue should block first. |
| [Parsed values](https://tanstack.com/form/latest/docs/framework/react/guides/submission-handling) | TanStack retained spaces that Zod trimmed. A [JSON Schema](https://zod.dev/json-schema) input round trip accepted both whitespace and a value denied by a custom refinement. It cannot reproduce the original validator. |
| Async refinement | The synchronous validator threw. During a delayed change check, `isFormValidating` was true while `isValidating` was false and `canSubmit` true. An error arrived later. Do not use that flag as permission to send. |

## Rendering a form

Slipped's five built domains contain one form (Media) and five settings (House and Mail). None renders a numeric field. The compiler projects only text lengths (`packages/domain/src/build/fields.ts:57`). For example, Media subtitles are optional but must be 1–40 characters when supplied. Regex flags and custom refinements did not survive the JSON Schema round trip. Server checks remain authoritative.

In memory, compiled form and setting fields passed through the real reader (`packages/server/src/app/domain/field.ts:75`). Checks covered defaults, trimmed form text, raw settings text, omitted optional blanks and the tighter of field limits and the existing scalar envelope (2,000 characters or finite numbers). The catalog rejected invalid length metadata (`packages/catalog/src/view.ts:188`). Older strict readers reject the new properties, so rebuild the kit, domains, server and clients together.

[JSON Forms](https://jsonforms.io/docs/uischema/) separates layout from data but needs [registered renderers](https://jsonforms.io/docs/tutorial/custom-renderers/). [RJSF](https://rjsf-team.github.io/react-jsonschema-form/docs/api-reference/uiSchema/) uses its own form, validator and widgets. [AutoForm](https://github.com/vantezzen/autoform/blob/main/apps/docs/content/docs/tanstack/customization.mdx) supports TanStack, but its custom fields use its form and field contexts. None simply renders the existing `getFieldProps` bindings. Keep explicit controls for workflows. Leave the runtime renderer in Slipped until a second consumer needs it.

## Distribution

[Generated clients](../../../plugins/api/guide/operations.md#generated-clients) keep query input schemas because [Query](../../../plugins/query/src/api.ts#L85) needs them before sending a request. With a synthetic worker, the compiled generator and Query preserved sortable columns and rejected a write-only cache key. All ten Showcase entries matched the projection of the original full descriptors. The preview transport returned a revision for project save, not creation.

Of Slipped’s 236 mutations, 56 had a union at the root or below, 5 a reference, 35 defaults, 232 a scope and 73 a top-level `expected`, `confirm`, `revision` or `proof`. None marked `writeOnly`, even secret setters. Absence of that annotation does not identify a safe field.

All 387 generated entries matched the projection of the current worker’s client descriptors, including every revision and all 151 query inputs. Compared with the previous full descriptors, only six outputs changed: they gained the domain text bounds and their contract revisions changed accordingly.

Compact JSON compressed in memory, **not production bundle sizes**: full descriptors cost 69,717 gzip bytes and generated metadata 11,817. Mutation inputs alone cost 10,680 together, 17,060 in 25 groups by first path segment or 57,303 as 236 separately compressed one-operation maps. These exclude imports and manifests.

**Slipped production JavaScript** before and after the metadata and validation changes, in bytes. Both initial graphs contained 36 files by the [same graph method](migration.md#slipped-production-routes). The shared servers chunk is included in the first row. This comparison measures assets, not transfer time or an isolated compiler change.

| Initial graph | Raw before | Raw after | Gzip before | Gzip after |
| --- | ---: | ---: | ---: | ---: |
| Entry and module preloads | 2,329,472 | 1,522,403 | 535,421 | 478,991 |
| Shared servers chunk | 1,433,201 | 626,132 | 224,996 | 168,579 |

## Cost

Minified ESM with React and React DOM external, measured after gzip. The sealed settings controls alone were 89,073 bytes and omitted TanStack Form. Importing the shared hook with them raised that to 106,417 bytes (+16.9 KiB). The isolated hook under the React Native condition measured 18,530 bytes. That output contained no React DOM import or browser global access through `window.` or `document.`. This is not a native device interaction check.

Slipped production JavaScript, summing the gzip sizes of an entry and its static imports once per entry:

| Entry | Before (bytes) | With shared forms (bytes) | Difference |
| --- | ---: | ---: | ---: |
| Add a connection | 605,842 | 618,855 | +12.7 KiB |
| Mail server editor | 598,890 | 612,818 | +13.6 KiB |
| Mail sign-in | 614,446 | 628,404 | +13.6 KiB |

The editors share a form chunk. These totals overlap and include code the browser may already have cached. They are not additional bytes transferred on every navigation. The cost argues against using the hook for an independent toggle or a blur commit.
