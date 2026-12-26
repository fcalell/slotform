# Operations and data access

The intended experience of defining and calling operations. The boundaries as built are in [architecture](../architecture.md#operations).

## One definition

A query or a mutation is defined once: its input, its result and its execution. The client, forms, the CLI, MCP and any adapter a plugin adds derive from it, and exposure is explicit. A developer never writes a second procedure or schema beside it.

Slotform owns validation, transport, structured outcomes, fetching and caching. The application decides who may discover and run each operation, and the same rule covers direct and remote calls. The libraries underneath stay inside framework code, and their capabilities are offered through Slotform instead of around it.

The words are Query, Mutation, Selection and Client.

## Answers a client can trust

- **An answer says only what is known.** A mutation that fails after it started is unknown. One that committed and cannot show its result is applied. Only a refusal, or a failure before the start, promises that nothing changed.
- **Two writes from one reading never both win.** A write to a record that several people edit names the revision it read, and applies only while the record still has it.
- **Selecting everything is a review.** The server counts the rows one named operation may act on, and the act is refused when that set has changed. Evidence of a review is never permission.
- **A contract is everything a call depends on.** A call made against an old one is refused.

## Reading

- The query's own contract says how it pages, never the shape of what came back. A consumer never handles cursors or gathers pages by hand.
- A page the viewer may share is an address, so page selection belongs to navigation.
- A failed first load and a failed refresh are different states, and a component given the query draws both.

## Changing

Reversible controls show the new value at once, and Slotform reconciles or rolls back. Consequential work shows as pending until its outcome is confirmed.

## Forms

The application supplies the controls, with their labels, choices and grouping. The contract decides what is taken. Changing a choice clears or rechecks the choices that depend on it before anything is sent.
