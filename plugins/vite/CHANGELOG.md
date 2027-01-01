# @slotform/vite

## 0.5.0

### Patch Changes

- Updated dependencies [c24520b]
- Updated dependencies [94147cb]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
- Updated dependencies [c24520b]
  - @slotform/api@0.5.0
  - @slotform/cli@0.5.0

## 0.4.0

### Minor Changes

- edbfe5a: `.slotform/outputs.json` names one completed generation. `slotform generate` stages its files, marks the set incomplete before it replaces the first one, and publishes the generation once every file, the route tree and the operation schema included, matches its digest. A generation that fails puts the last completed one back; one that is killed leaves a set that `slotform inspect` and a Vite build refuse and the dev server does not serve, and `slotform build` stops when the files change while it reads them. `@slotform/cli/outputs` exports `completedGeneration()` and `generationSettled()` for a tool that reads generated files, and a `GeneratedFile` another tool writes too says `rewritten: true`. The `@slotform/cli/write-artifact` export is gone.
- 9bc9aae: `init` writes the plugin-dependent parts of `package.json` once the plugins resolve: React declares `react`, `react-dom` and their types, Vite the `#/*` imports, and the CLI `@types/node` for a project that runs under Node, so a React UI site type-checks as scaffolded. Whether an app is a project of an enclosing pnpm workspace is pnpm's own listing rather than a glob the CLI matches; `init` and `slotform plugin init` write the manifest first, so pnpm can answer.
- b3f33e8: A plugin contributes to another plugin's slots through `slotsOf<typeof owner>("owner")` without loading the owner's package, so React UI's tie to Screens, Vite's to API and the database's to Cloudflare, Node and Screens are optional peers: a React UI site installs no API, oRPC, Hono, Drizzle or CASL. The CLI reads the Slotform package closure from the manifests, `slotform link` maps the checkout's packages from its workspace and refuses a build older than its sources, and a scaffolded `check-types` is `tsc -b` for every layout. Cloudflare's local state directory is its `localState` slot.
- edbfe5a: `slotform build` fails when the built web client holds the value of a binding the server declares, its dev default included, or a dev-only part, and names the file and the binding without printing the value.
- 0ab5fba: Expose client routing to deployment plugins. Cloudflare serves prerendered React routes as directory indexes instead of falling back to the homepage. Opt into the app's custom domain with `cloudflare({ customDomain: true })`.

### Patch Changes

- de1ec28: The Vite and Expo dev servers' origins stay trusted in dev when `app.origins` is set, so the configured port and the trusted origin always agree; `slotform dev` refuses before starting anything when two dev processes claim one port.
- 248824f: `slotform dev` launches a process that forwards requests only once the dev processes it forwards to are ready. `ProcessSpec.proxiesTo` names the origins a process forwards to; Vite declares its proxy targets, so its "Local:" line and every request after it reach a backend that accepts connections instead of answering 502.
- 0fce386: `add` splices a configured plugin's new options into the source of its options object, so Biome leaves no blank line between a multi-line property and the next. db's D1 question joins `cloudflare`, so adding Cloudflare to a SQLite app asks for the D1 id. Vite writes `.slotform/vite-env.d.ts` (Vite's client types), which the web app project includes, so an app with `vite` alone type-checks. Node dev also restarts on edits to the workspace packages the app depends on, outside their `node_modules`.
- 84b891e: A deduplicated package that an unbundled Slotform module imports is prebundled once, at the app's root, so a screen review and the dev server hold one copy of it: a query given `skipToken` stays idle there too.
- Updated dependencies [b2f1618]
- Updated dependencies [69b973f]
- Updated dependencies [cb9e289]
- Updated dependencies [2cdeada]
- Updated dependencies [6bdf021]
- Updated dependencies [1518066]
- Updated dependencies [59b3a32]
- Updated dependencies [be0da0b]
- Updated dependencies [e908963]
- Updated dependencies [15c87cf]
- Updated dependencies [39fdd72]
- Updated dependencies [0959b91]
- Updated dependencies [ee8a297]
- Updated dependencies [38095d5]
- Updated dependencies [dd2fe18]
- Updated dependencies [69f3abe]
- Updated dependencies [93f123d]
- Updated dependencies [edbfe5a]
- Updated dependencies [183e9d8]
- Updated dependencies [b5ca1c8]
- Updated dependencies [2cdeada]
- Updated dependencies [5ca4bf0]
- Updated dependencies [e8dbdf6]
- Updated dependencies [fdc6c26]
- Updated dependencies [de1ec28]
- Updated dependencies [248824f]
- Updated dependencies [5710a2e]
- Updated dependencies [14b1e70]
- Updated dependencies [c44be9b]
- Updated dependencies [909560c]
- Updated dependencies [e221afb]
- Updated dependencies [6b06a7b]
- Updated dependencies [0fce386]
- Updated dependencies [3c2df99]
- Updated dependencies [ffd8de0]
- Updated dependencies [926b09d]
- Updated dependencies [74a89cd]
- Updated dependencies [3480868]
- Updated dependencies [9bc9aae]
- Updated dependencies [ce7b137]
- Updated dependencies [edbfe5a]
- Updated dependencies [4c84265]
- Updated dependencies [7b547a3]
- Updated dependencies [c9b1cf3]
- Updated dependencies [8ed1667]
- Updated dependencies [82eb91d]
- Updated dependencies [f34ef25]
- Updated dependencies [bfffcc2]
- Updated dependencies [d1aaa38]
- Updated dependencies [a09ad99]
- Updated dependencies [38fa36a]
- Updated dependencies [b5ff39d]
- Updated dependencies [b417231]
- Updated dependencies [edbfe5a]
- Updated dependencies [7079a70]
- Updated dependencies [b3f33e8]
- Updated dependencies [0e05371]
- Updated dependencies [39728f2]
- Updated dependencies [c427935]
- Updated dependencies [e08f672]
- Updated dependencies [5040bdf]
- Updated dependencies [0e05371]
- Updated dependencies [e9a25ec]
- Updated dependencies [d0a2ccb]
- Updated dependencies [bca8995]
- Updated dependencies [74f63dc]
- Updated dependencies [08bd5b7]
- Updated dependencies [c427935]
- Updated dependencies [26ca865]
- Updated dependencies [cfa0527]
- Updated dependencies [927ab9b]
- Updated dependencies [c427935]
- Updated dependencies [edbfe5a]
- Updated dependencies [b478245]
- Updated dependencies [2ee3c47]
- Updated dependencies [cf7975e]
- Updated dependencies [e539d35]
  - @slotform/api@0.4.0
  - @slotform/cli@0.4.0

## 0.3.0

### Patch Changes

- @slotform/cli@0.3.0
  - @slotform/api@0.3.0

## 0.2.0

### Patch Changes

- e0e62c3: `.slotform/schema.ts` is written in every app but a client-only one, an empty record where the app has no worker, so a phone app with no routes bundles; Vite's schema stub goes. Vite plugins are named `slotform:`. The optimizer follows a workspace-linked package instead of including it, so its React context is one copy.
- Updated dependencies [e0e62c3]
- Updated dependencies [e0e62c3]
  - @slotform/api@0.2.0
  - @slotform/cli@0.2.0

## 0.1.1

### Patch Changes

- @slotform/cli@0.1.1
  - @slotform/api@0.1.1
