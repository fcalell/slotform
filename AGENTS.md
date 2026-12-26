# Slotform

## Rules

- The gate is `pnpm check`: typecheck, lint and the comment check. `pnpm lint` applies fixes and strips comments.
- A new consumer-facing option or public surface is the last resort (`docs/product.md`).
- The owner publishes; never run `publish` without `--dry-run`. `pnpm release:check` proves the tarballs (`README.md#publishing`).
- The UI prototype the owner approved, kept in the Stead repository, is the only specification of how a component looks. Any difference from it is a defect, and only the owner changes it. A missing component or state is shown to the owner as options, never filled in. No guide, lint rule, type hint or existing component outranks it.
- Commit scope is the package name without its scope, like `auth` or `ui-core`.
- Guide pages: this repo is no consumer, so open them by repo path (`packages/*/guide/`, `plugins/*/guide/`).
- The viewer: `pnpm stories` serves the component pages on :6006, one file for each component (`apps/showcase/src/components/<component>.stories.tsx`), drawn through react-ui's public exports only. One story as a PNG, from `apps/showcase` while it runs: `pnpm exec slotform screens shoot --url http://localhost:6006 --route "/iframe.html?viewMode=story&id=components-<component>--<story>&globals=mode:<light|dark>" --width <320,1920> --shots .slotform/shots`.

## Docs

- [Product](docs/product.md), [glossary](docs/glossary.md), [current architecture](docs/architecture.md) and [roadmap](docs/roadmap.md).
- Intended [operations](docs/design/operations.md) and [interaction design](docs/design/actions.md). [Accessibility](packages/ui-core/guide/accessibility.md) is required of every component.
- [Publishing](README.md#publishing) and [moving a consumer](README.md#moving-a-consumer).
