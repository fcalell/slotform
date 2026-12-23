# Operations and data access

Intended authoring experience. See [current bindings](../architecture.md#scope-and-reads).

## Data access

Queries and mutations are Slotform's transport-independent operations. Define inputs, outputs and execution once. Derive React bindings, forms for mutations and API, CLI and MCP adapters from the same contracts. Exposure is explicit. Internal callers can execute operations directly without a network request. Developers do not define a separate procedure or operation alongside a query or mutation.

Slotform owns generic validation, structured results and errors, and transport adaptation. Applications decide who can discover and execute each operation. Apply the same rules to direct and remote calls. An adapter is not another public abstraction to declare.

An answer says only what is known. A mutation that fails after its handler started is unknown, one that committed and cannot show its result is applied, and only a refusal or a failure before it started promises that nothing changed. Every adapter answers in the same words.

A record edited by more than one person has a revision. The write names the revision that was read, applies only while the record still has it, and answers the revision it made. Two writes from one reading never both win, and an acknowledgement that arrives late still names its own change.

Selecting everything is a review of the rows one named operation may act on. The server counts them, and the act refuses when that set is no longer the one reviewed. The evidence of a review is never permission.

A contract is everything a call depends on. When any of it changes, a call made against the old one refuses instead of guessing. What an operation takes and answers has one JSON form for every adapter, and a shape without one is an error when the app is generated.

API procedures are an adapter detail. Keep TanStack Query and oRPC inside framework and integration code. Enforce the boundary through consumer types, package exports and architecture checks. Preserve the underlying capabilities rather than allowing bypasses.

Use Query, Mutation, Selection and Client throughout Slotform. Name the consumer client `api`. Replace `Read` and `useRead` with `Query` and Slotform's `useQuery`. Bind writes with `mutation()`.

Use `query()` for ordinary, cursor-paginated and windowed queries. Infer capabilities from the query contract, not the shape of returned data. Slotform handles fetching and caching. Collection components manage progressive loading and virtualization. Consumers supply filters and sorting.

Collections choose a default navigation experience. Consumers can request supported infinite scrolling, load more or numbered pagination, and control page and page size for URL navigation. Keep cursors, offsets and prefetch mechanics private.

Use `select()` for derived data. Components consume declarations directly. Slotform's `useQuery` always returns a state object with data, status, error and refreshing. Do not add a separate state hook.

Reversible controls reflect intent immediately. Apply shared optimistic updates automatically only when the transformation is known. Slotform owns reconciliation and rollback. Show consequential work as pending until its outcome is confirmed.

The uniform state makes a failed first load distinguishable from a failed refresh. Pass declarations to components that already handle those states. Page selection belongs to navigation when the URL must be shareable. A continuously scrolling list should not make a consumer manage cursors or gather pages by hand.

## Schema-driven experiences

Derive controls and result displays from the contract. Allow grouping, compatible control choices and dedicated renderers for semantic types without a second schema. The application supplies resource choices and their meaning. Changing a provider must clear or revalidate a dependent choice before submission.
