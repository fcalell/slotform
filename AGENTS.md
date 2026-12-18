# Slotform

## Rules

- The gate is `pnpm check`: typecheck, lint and the comment check. `pnpm lint` applies fixes and strips comments.
- A new consumer-facing option or public surface is the last resort (`docs/product.md`).
- The owner publishes; never run `publish` without `--dry-run`. `pnpm release:check` proves the tarballs (`README.md#publishing`).
- Commit scope is the package name without its scope, like `auth` or `ui-core`.
- Guide pages: this repo is no consumer, so open them by repo path (`packages/*/guide/`, `plugins/*/guide/`).
- The look is decided in `packages/ui-core/guide/voice.md`; the design rules are `plugins/react-ui/guide/rules.md`.
- The viewer: `pnpm stories` serves one story per roster example and state on :6006. One component in one state, as PNGs: `pnpm --filter showcase test-stories --component <a,b> --example <a,b> --state <a,b> --mode <light,dark> --width <320,1920> --shots shots/<dir>`. A component's examples are `apps/showcase/src/roster/examples/<component>.tsx`, drawn through react-ui's public exports only. A state only a press reaches is `{ render, play }`, and its shot is the page.

## Docs

- [Product](docs/product.md), [glossary](docs/glossary.md), [current architecture](docs/architecture.md) and [roadmap](docs/roadmap.md).
- Intended [operations](docs/design/operations.md) and [interaction design](docs/design/actions.md). The installed API is in package guides.
- [Delivery scope](docs/roadmaps/redesign.md), [component review](docs/discovery/redesign/components.md), [integration](docs/discovery/redesign/integration.md) and [engineering investigation](docs/discovery/redesign/engineering.md).
- [Publishing](README.md#publishing), [consumer version move](README.md#consumer-version-move) and [active migration](docs/roadmaps/consumer-migration.md).
