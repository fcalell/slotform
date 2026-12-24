# Slotform

## Rules

- The gate is `pnpm check`: typecheck, lint and the comment check. `pnpm lint` applies fixes and strips comments.
- A new consumer-facing option or public surface is the last resort (`docs/product.md`).
- The owner publishes; never run `publish` without `--dry-run`. `pnpm release:check` proves the tarballs (`README.md#publishing`).
- The UI prototype the owner approved, kept in the Stead repository, is the only specification of how a component looks. Any difference from it is a defect, and only the owner changes it. A missing component or state is shown to the owner as options, never filled in. No guide, lint rule, type hint or existing component outranks it.
- Commit scope is the package name without its scope, like `auth` or `ui-core`.
- Guide pages: this repo is no consumer, so open them by repo path (`packages/*/guide/`, `plugins/*/guide/`).
- The viewer: `pnpm stories` serves one story per roster example and state on :6006. One component in one state, as PNGs: `pnpm --filter showcase test-stories --component <a,b> --example <a,b> --state <a,b> --mode <light,dark> --width <320,1920> --shots shots/<dir>`. A component's examples are `apps/showcase/src/roster/examples/<component>.tsx`, drawn through react-ui's public exports only. A state only a press reaches is `{ render, play }`, and its shot is the page.

## Docs

- [Product](docs/product.md), [glossary](docs/glossary.md), [current architecture](docs/architecture.md) and [roadmap](docs/roadmap.md).
- Intended [operations](docs/design/operations.md) and [interaction design](docs/design/actions.md). [Accessibility](packages/ui-core/guide/accessibility.md) is required of every component.
- [Publishing](README.md#publishing) and [moving a consumer](README.md#moving-a-consumer).
