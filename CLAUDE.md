# Slotform

## Rules

- The gate is `pnpm check`: typecheck, lint and the comment check. `pnpm lint` applies fixes and strips comments.
- A new consumer-facing option or public surface is the last resort (`docs/product.md`).
- The owner publishes; never run `publish` without `--dry-run`. `pnpm release:check` proves the tarballs (`docs/procedures/publishing.md`).
- Commit scope is the package name without its scope, like `auth` or `ui-core`.
- Guide pages: this repo is no consumer, so open them by repo path (`packages/*/guide/`, `plugins/*/guide/`).
- `packages/ui-core/DESIGN.md` is emitted from `@slotform/ui-core` (`pnpm --filter @slotform/ui-core design-md`); never edit it by hand.
- The look is decided in `packages/ui-core/guide/voice.md`; the design rules are `plugins/react-ui/guide/rules.md`.
- The viewer: `pnpm stories` serves one story per roster example and state on :6006. One component in one state, as PNGs: `pnpm --filter showcase test-stories --component <a,b> --example <a,b> --state <a,b> --mode <light,dark> --width <320,1920> --shots shots/<dir>`. A component's examples are `apps/showcase/src/roster/examples/<component>.tsx`, drawn through react-ui's public exports only. A state only a press reaches is `{ render, play }`, and its shot is the page.

## Docs

- [Product](docs/product.md): what Slotform is for, the five pillars every decision is judged against.
- [Glossary](docs/glossary.md): one definition per term.
- [Roadmap](docs/roadmap.md): unbuilt work.
- Decisions: [an act carries its wiring](docs/decisions/act-carries-its-wiring.md), [a drag is data](docs/decisions/a-drag-is-data.md), [a form is derived from its procedure](docs/decisions/form-from-a-procedure.md), [moves land at once](docs/decisions/moves-land-at-once.md), [a component is public when a consumer places it](docs/decisions/public-roster.md), [rows are data](docs/decisions/rows-are-data.md), [the route scopes the client](docs/decisions/scoped-client.md), [the player is composed](docs/decisions/the-player-is-composed.md).
- Procedures: [publishing](docs/procedures/publishing.md), [consumer version move](docs/procedures/consumer-version-move.md), [consumer migration](docs/procedures/consumer-migration.md).
- Usage guides ship with their package: `packages/*/guide/`, `plugins/*/guide/`.
