# Framework integration

Follow a scoped operation from a generated consumer through execution, presentation and recovery. The [framework review](../../roadmaps/redesign.md) distinguishes requirements from proposals.

| Coverage at the integrated checkpoint | Detailed findings and disposition |
| --- | --- |
| Root, CLI, guides, generation, lint and type presets, scaffolding, development, Node and Workers, authentication, databases, release, Expo and visual infrastructure | [Platform and tooling](platform-review.md) |
| API, query, UI core, scopes, forms, live delivery, service calls, application policy boundary, generated clients and consumers | [Operations and data](data-review.md) |
| Control design, shared atoms, real showcase routes, consumer observations and remaining interaction evidence | [Family review](components.md) |

## Where the source was checked

The counts partition the working tree before these chapters, including local and untracked files that exist. Generated outputs, installed dependencies and ignored files are outside the count. Judge generated behavior through producers, templates and consumers. Use the actual packaged artifacts for acceptance. Each path counts once even when several reviews trace the same operation. The scope is a source and design disposition, not a claim that every line was inspected.

| Area | Paths | TS or TSX | Primary scope |
| --- | ---: | ---: | --- |
| [Framework](framework.md) | 151 | 133 | UI core and web infrastructure outside the roster directory, components and atoms. Includes host libraries, package contracts, token and generation paths. |
| [CLI and generation](generation.md) | 66 | 61 | CLI, commands, graph and project management. |
| [API and data](api.md) | 67 | 57 | API, query and showcase worker. |
| [Identity](auth.md) | 42 | 37 | Authentication, authorization and session lifecycle. |
| [Database](database.md) | 28 | 23 | Database plugin, adapters, search and deployment data. |
| [Targets](targets.md) | 79 | 49 | Node, Cloudflare, Vite, React and Expo. |
| [Developer experience](developer.md) | 255 | 121 | All guide directories and README files take precedence over other groups. Also screens, showcase app and roster examples. |
| [Distribution](distribution.md) | 74 | 16 | Remaining root files, shared lint and compiler presets, remaining showcase tooling, configuration, screen fixtures and assets. |
| [Visual coverage](visual-coverage.md) | 189 | 189 | Previously audited web components, atoms and core roster directory. Treat internal parts in context. A state label is not an exercise. |
| [Review context](../../roadmaps/redesign.md) | 23 | 0 | Existing pages under `docs/`. Keep [active migration](../../roadmaps/consumer-migration.md) separate from the proposed changes. |
| **Total** | **974** | **686** | |

## Which promises to preserve

- The [product](../../product.md) and [vocabulary](../../glossary.md) allow an application to compose just what it needs. Keep shared identity independent of organization membership. Keep the web roster separate from an Expo app's own controls. A target that generates an entry is not necessarily ready to run.
- Read the [architecture](../../architecture.md) as the current implementation. In particular, query observation in UI core and route-controlled scope today are not the proposed [consumer contract](../../design/operations.md). The [current migration](../../roadmaps/consumer-migration.md) cannot substitute for proving the new one. Check the provider instruction against the [packaging review](distribution.md).
- Treat [engineering candidates](engineering.md) as problems to solve, not required new exports. Reconcile them through [framework ownership](framework.md), [operation contracts](api.md) and the [target review](targets.md). Keep [agreed interaction rules](../../design/actions.md) separate from the [visual proposals](visual-direction.md) and from the [open exercises](components.md).
- Preserve the [roadmap](../../roadmap.md) goals of native quality and on-demand design critique without requiring web components on a phone or a second authoring tool. Follow the [agent-to-reviewer path](developer.md) with an independent project. Unavailable platforms and unexecuted cases must stay visible.

## Review before reuse

- **Preserve the app.** Do not remove consumer source by plugin membership or replace stored data by name. Inspect the resolved project and target before making changes. Never ask an agent to erase a working database to demonstrate an empty view.
- **Preserve the intended action.** A pending confirmation cannot survive a change of account, audience, destination or reviewed selection. Use current authorization and the agreed input. A safe refusal is better than dispatch to a different target.
- **Preserve the audience.** The same restrictions apply to row fields, continuation data, secondary reads, live delivery, local state and generated clients. A type that omits a field does not remove a runtime value.
- **Preserve the evidence.** A project that generates, an example label, a passing command without cases and a matching release number cannot establish working behavior. Require the exact target and artifact, actual executed cases and the observed consequence.

## Framework coverage

| Area | Scope | I | R | F | A | B | V | Final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `root` | Workspace, changesets, release checks, automation, contributor and support files | ✓ | ✓ | ✓ | · | · | · | · |
| `docs` | Product, terminology, design, architecture, discovery and delivery plans | ✓ | ✓ | ✓ | · | · | · | · |
| `packages/biome-config` | Formatting, lint and shared boundaries | ✓ | ✓ | ✓ | · | · | · | · |
| `packages/typescript-config` | Project targets, strict types, build and package resolution | ✓ | ✓ | ✓ | · | · | · | · |
| `packages/cli` | Plugin graph, generation, commands, scaffolding, installation and linking | ✓ | ✓ | ✓ | · | · | · | · |
| `packages/ui-core` | Tokens, semantics, query and form contracts, state, motion and roster | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/api` | Procedures, schemas, generation, transport, errors and invalidation | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/auth` | Identity, session and organization lifecycle, permissions and device flows | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/db` | Storage contracts, SQLite, D1, search and migration tooling | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/query` | Execution, scope, caching, streaming, preloads and recovery | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/node` | Services, jobs, lifecycle, channels and deployment | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/cloudflare` | Worker target, bindings, deployment and parity | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/react` | Routing, entry points, providers and document generation | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/react-ui` | Web controls, composite hosts, accessibility and responsive behaviour | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/expo` | Mobile scaffolding, client generation, version gating and supported targets | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/vite` | Build graph, module resolution, client output and development server | ✓ | ✓ | ✓ | · | · | · | · |
| `plugins/screens` | Scenario generation, fixtures, viewport coverage and capture infrastructure | ✓ | ✓ | ✓ | · | · | · | · |
| `apps/showcase` | Real integration journeys, roster examples, worker and visual coverage | ✓ | ✓ | ✓ | · | · | · | · |

I: inventoried. R: source reviewed in depth by behavior. F: findings and proposed treatment recorded. A: agreed. B: built. V: verified. Final: independently audited. Guide coverage compares developer tasks against source. Documentation is reviewed by the promises it makes, not as evidence of running software. Lock data and assets are checked structurally. Reconcile additions and any partially reviewed paths again before final acceptance.

### Slotform and Stead integration review

**Shipped on `rd/f2`.** The contract-generation row below is built on the Slotform side: an operation is defined once with `query(config)` or `mutation(config)`, one executor applies exposure, policy (`discover`, `authorize`, `project`), revisions and result validation on the client, MCP, CLI and direct calls, and answers a typed outcome (see the [architecture](../../architecture.md#operations)). Auth declares every query's output and the outputs its callers read, and the session answers without its token. Observed by script on auth's definitions (24 operations, no problems; the projection drops the token and keeps custom fields; every output describes as JSON Schema) and by the showcase, which generates and builds on the new surface. Since Stead moved to the surface (J2), a harness on the built packages (real auth runtime with organizations and OAuth on SQLite) renamed an organization through the client, the CLI, a direct call, MCP over an OAuth grant and MCP to an app-established member identity, each answering the same outcome; a non-member is `missing` on every adapter, a cookie alone is 401 on `/mcp`, and a revoked grant is 401. The billing proof reran on `query`/`mutation`/`run` with MCP: decision, forbidden, invalid, applied with no second charge, and removing MCP exposure leaves `tools/list` empty and the known name unknown. The issuance flow ran end to end on a Node app on SQLite and on a Worker in local workerd on D1 (`unstable_startWorker` on the `wrangler deploy --dry-run` bundle, its outbound fetches answered by the harness), each with the client and its network faked, no real account: a client known by its metadata document (CIMD, the DNS answer and document served by the harness), discovery through both well-known documents, authorization with PKCE and `resource`, consent for the member's one organization, the code exchanged for an access and refresh token, and `tools/list` and `tools/call` on `/mcp` with that token answering the member and organization; `/mcp` answers 403 to a request whose `Origin` is not one of the app's origins. An app serves its tools to a delegated identity it established (`worker.mcp`, a Node service's `ctx.mcp`): a delegated caller lists only what the policy lets it discover, a hidden tool is unknown, a revoked delegation is refused, and projection applies.

**Shipped on `rd/f3`.** Identity and access stay current (see the [architecture](../../architecture.md#identity-and-access)): one credential kind per listener and request, closed sign-up decided per store, MCP grants bound to the exact consent revision, a sole owner kept, one authority-loss event that retires live sockets and their queued frames, and auth refusals that carry field issues (the reserved slug now lands on `slug`). Login readiness: required delivery callbacks derive from enabled methods, no throwing stub is scaffolded, dev delivers to the console, the server refuses outside dev and `slotform build` (so `deploy`) reads the built worker on Cloudflare and Node. Exercised by script on SQLite (concurrent first registrations, grant replacement, membership removal during a stream), on local D1 in workerd (concurrent first registrations: one owner account, visitors refused, a visitor after the owner's deletion refused) and on a Cloudflare trial app (readiness read from the `wrangler deploy --dry-run` bundle in workerd, the deploy check refusing with each missing callback named). On workerd the client's metadata document could not be fetched at all until the transport stopped building a `Request` from the `redirect: "error"` init the CIMD plugin passes, which workerd rejects; it now fetches with `redirect: "manual"` and a redirect fails as a non-200. The same harness, on both stores, replaced a grant within the same second (consent again with `mcp` only): the old access token is 401 with the resource challenge, the old refresh token is refused, the new token carries only `mcp` and works, the grant list shows only the replacement, revoking the earlier revision answers `missing` and leaves the replacement, and revoking the replacement empties the list and makes its token 401. Open: account switching on the client (F5), and Stead (J2).

Paths in this section are relative to Slotform unless marked Stead. These are source findings, not benchmarks.

| Area | Keep | Change or investigate |
| --- | --- | --- |
| Contract generation | `plugins/api/src/schema.ts:119` emits procedure input, kind and scope. `plugins/api/src/worker/mcp.ts:236` invokes a procedure and returns structured content. | Generate serializable input and result descriptions from the operation contract, including meaningful failures and repeatability. Do not copy handlers, credentials or per-caller grants into client metadata. Check static and dynamically registered operations against the same behavior. |
| Query state | `packages/ui-core/src/read.ts:61` distinguishes ready, missing, failed, waiting and idle, including retained data on failed refresh. `plugins/query/src/tanstack-query.tsx:246` reduces the hook result to value or undefined. | Preserve the state already calculated by the framework. Stead `packages/server/src/app/routes/__root.tsx:72` needs pending, error and retry. Stead `packages/server/src/app/routes/tv/-components/frame.tsx:15` also adjusts polling after failure. The common query must cover both before removing direct hooks. |
| Conditional and preloaded queries | `plugins/query/src/preload.ts:14` deduplicates reads and skips streams and inactive queries. `plugins/query/src/scope.ts:110` supports explicit loader scope. | Keep one scoped query identity across preload, render, subscription and invalidation. An unresolved input is not an empty result. Stead `packages/server/src/app/ui/question-sheet.tsx:10` currently imports a cache-library sentinel. Hide that detail. |
| Mutations and live updates | `plugins/query/src/tanstack-query.tsx:93` already invalidates matching reads. `plugins/api/src/query-invalidation.ts:58` records dependencies per procedure. | Stead `packages/server/src/app/lib/live-changes.ts:26` parses cache keys and `packages/server/src/app/ui/review.tsx:65` manually invalidates after a direct call. Give live updates and mutations the same scoped invalidation path. Prefer specific resource identities for detail views and collection dependencies for membership changes. Fall back to the affected collection when membership is unknown, not every query. |
| Windowed collections | `plugins/query/src/read.ts:40` retains relevant pages. `plugins/react-ui/src/ui/components/table/index.tsx:190` clears query-wide selection when the query changes. | Lines 95 to 110 of the window loader compare size and total before merging. An old answer can fit a refreshed list with the same count but different order. Check the load against the current query generation. Refresh at line 426 also requests all retained pages together. Measure fan-out before choosing concurrency limits. A late-page race is a source risk, not reproduced. |
| Layering | The query adapter and view host each have useful logic. The query plugin depends on UI core, while `packages/ui-core/src/react/read.ts:8` consumes the query library. | Put operation semantics below both. Let the query adapter own fetching, cancellation, cache identity and refresh. UI owns presentation, accessibility and navigation through results. Do not add a new public package just to mirror these responsibilities. |
| Services | `plugins/node/src/server/create-node-server.ts:239` registers successful starts and releases them in reverse, isolating stop failures. | Preserve the framework lifecycle. A partial failure inside Stead's single service cannot return a cleanup callback. Track resource ownership inside Stead instead of introducing a second framework service manager. |
| Dev tooling | `plugins/db/src/index.ts:450` contributes local schema setup. `packages/cli/src/commands/dev.ts:225` waits for process readiness before running setup. Node starts services before reporting readiness at `plugins/node/src/server/create-node-server.ts:336`. | A service needing tables during startup can precede schema setup on a new local database. Separate prerequisites from post-listen work. Verify on an empty development app, not the owner's installation. Do not presume every target uses Node startup ordering. |
| Scaffolding and distribution | `packages/cli/src/lib/slotform-packages.ts:6` tracks package dependencies. `plugins/expo/templates/lib-api.ts:7` embeds a fallback endpoint and the existing client. | Include generated apps in the contract migration. Derive shared package and endpoint facts from authoritative configuration where available. Validate generated clients as well as linked consumers. Keep runtime-specific entry points when their lifecycle differs. |
