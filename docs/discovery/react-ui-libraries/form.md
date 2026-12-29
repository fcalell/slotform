# Shared forms: integration evidence

The [inventory](findings.md#tanstack-form-centralize-the-editing-contract-in-slotform) compares the libraries. The [consumer guide](../../../packages/ui-core/guide/behavior.md#editing-a-draft) covers use. These results concern multi-field drafts, not persisted edits, conflicts or single-value settings.

## Behavior

| Comparison | Observation |
| --- | --- |
| Slipped, local browser fixture | The connection editor switched its required reason when changing from an address to a command. Repeated keys could be added and removed. |
| Slipped, mail setup | A valid address produced server guesses. IMAP to POP changed the incoming host and port. After manual edits, switching back kept the custom host but replaced the port with the protocol default. |
| Shared hook, real controls with simulated outcomes | A refused field inside a never-opened row was revealed and focused. Closing kept the error in the summary. Resubmitting reopened and focused the field. |
| Delayed and queued work | Two rapid presses sent once. Editing only the password invalidated a pending send and prevented a late refusal from overwriting the new draft. Switching destination away and back invalidated a deferred callback. |
| Recovery | A single immediate unreachable send kept the held-write listener and was eligible for Retry. A lost response was not. A failure after a successful send propagated without a second send. These were synthetic outcomes, not a dropped response from a live server. |

## Cost

Minified ESM with React and React DOM external, measured after gzip. The sealed settings controls alone were 89,073 bytes and omitted TanStack Form. Importing the shared hook with them raised that to 106,417 bytes (+16.9 KiB). The isolated hook under the React Native condition measured 18,530 bytes. That output contained no React DOM import or browser global access through `window.` or `document.`. This is not a native device interaction check.

Slipped production JavaScript, summing the gzip sizes of an entry and its static imports once per entry:

| Entry | Before (bytes) | With shared forms (bytes) | Difference |
| --- | ---: | ---: | ---: |
| Add a connection | 605,842 | 618,855 | +12.7 KiB |
| Mail server editor | 598,890 | 612,818 | +13.6 KiB |
| Mail sign-in | 614,446 | 628,404 | +13.6 KiB |

The editors share a form chunk. These totals overlap and include code the browser may already have cached. They are not additional bytes transferred on every navigation. The cost argues against using the hook for an independent toggle or a blur commit.
