# Slotform framework review

**Scope.** Make the supported path the easiest one for an agent to discover, implement and verify. Keep the product decisions visible to a human. The review covers the framework, generated clients, showcase and integration with real consumers. It does not specify Stead's authorization model or ship a new API.

**Integrated review. Implementation paused.** Judge the framework independently of any one application. The [component checklist](../discovery/redesign/components.md), [integration inventory](../discovery/redesign/integration.md) and [engineering investigation](../discovery/redesign/engineering.md) distinguish source evidence from open verification. Partial local action changes are neither migration nor release.

## Intended experience

[Operations and data access](../design/operations.md) · [Visual foundations and actions](../design/actions.md) · [Adaptive presentation](../design/actions.md#adaptive-presentation). These are the approved requirements for this review. Select implementation boundaries only after comparing real consumers.

## Candidate for integrated review

**A consumer describes what the app means. Slotform handles the mechanics.** Apply these checks before accepting a new option or dependency:

| Consumer | What it supplies | What Slotform must take care of |
| --- | --- | --- |
| Static site | Plain labels, local filters, links and interactions | Render, size, focus, block and confirm without an API, query provider, authentication or database. [Controls](../discovery/redesign/controls-review.md#actions) |
| Organization app | Its own membership rules, quote and purchase preconditions | Validate and bind the same operation across a form and a command. Recover if the price changes or delivery fails. Do not introduce a framework approval service. [Plan example](../discovery/redesign/controls-review.md#follow-the-same-mutation-through-different-controls) |
| Personal assistant | Authorized projections, agent permissions and durable evidence of effects | Preserve typed answers and restricted lifetimes. No product-specific workflow vocabulary or mandatory organization. [Data boundary](../discovery/redesign/data-review.md#define-once-call-through-one-boundary) |
| Independent plugin or native app | Required features and chosen server | Resolve only the needed graph. Changing visual components cannot change routing policy. Changing server isolates credentials, queries and updates together. [Platform](../discovery/redesign/platform-review.md#resolve-once-publish-complete-outputs) |

**Identify records for refresh, not storage.** Keep authorized query answers separate. Declare dependencies by resource family and optionally by record. A changed deployment can enter a filtered list that did not contain it. A private detail cannot safely replace a summary. Neither a normalized record store nor path-only invalidation solves both cases. See [data, submissions and migration](../discovery/redesign/data-review.md).

- Keep the transport-independent executor and generated schema together. Let consumers bind once to the current scope. No direct cache or transport escape hatch. Carry repeatability through generated clients. Resolve live access before joining and again before delivery.
- Derive prerequisites, generated outputs and diagnostics from one resolved plugin graph. Prove targets by booting them. Do not treat successful scaffolding or compilation as evidence of working deployment. See [platform review](../discovery/redesign/platform-review.md).
- Compare the proposed [visual treatments](../discovery/redesign/visual-direction.md) against independent apps and Stead. Use the [per-control checks](../discovery/redesign/components.md#per-control-verification) for the approved adaptive behavior.

This is a proposal, not a second API to maintain. The joint draft PRDs live in Stead’s checkout at `docs/roadmaps/redesign/README.md`. The framework and migration chapters cover Slotform. Confirm the direction and the relevant change maps before implementation.

## Verification and migration

Replace the old contracts across Slotform, its showcase and Stead together. Do not retain compatibility props. This is a breaking change, not shipped behaviour.

- [x] Inventory direct hooks, raw client calls, query options, preloading and cache access in Stead.
- [x] Propose typed results, conditional reads, session state, polling and preloading.
- [x] Trace commands outside components, targeted refresh, live invalidation and recovery. Verify those paths after migration.
- [x] Compare proposed ownership across static, organization, personal and native consumers. Verify those combinations separately after implementation.
- [x] Audit the [web inventory and individual treatments](../discovery/redesign/visual-coverage.md) against the mockup choices. Keep missing example labels and unverified interactions distinct from missing designs.
- [x] Review the [working tree by area](../discovery/redesign/integration.md#where-the-source-was-checked). Keep structural coverage distinct from runtime proof.
- [ ] Verify actual redesigned controls in the [complete host scenarios](../discovery/redesign/visual-direction.md#review-in-context), including independent consumers, before closing the [checklist](../discovery/redesign/components.md).
- [ ] Migrate both consumers and verify the data boundary before resuming implementation of Actions and then Inputs.
- [ ] Compare a form and a standalone command against the same mutation, including a refusal and a response lost after submission.
- [ ] Verify a generated Expo client as well as linked and packaged apps. Generating code is not device proof.
- [ ] Verify an agent can discover the intended path locally, see a useful diagnostic on misuse and hand a human a reviewable result. Check unchanged packages in the final audit.

## Review method

For each family compare the inherited behaviour with alternatives using the agreed foundations. Separate confirmed defects from risks and preferences. Check consumer ergonomics, accessibility and cleaner implementation options as part of the same review.
