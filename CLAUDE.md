# Slotform

## Rules

- A slot added, renamed, removed or reshaped updates `docs/architecture/slot-catalog.md` in the same commit.
- A new consumer-facing option or public surface is the last resort (`docs/product.md`).
- A manifest's `files`, `exports`, dependencies or peers: read `docs/architecture/releasing.md`
  (one copy of each Slotform package, the version rule); `pnpm release:check` proves the tarballs. The
  owner publishes; never run `publish` without `--dry-run`.
- Editing a ui component: read `packages/ui-core/guide/structure.md` first. A roster fix carries
  the scene that draws the edge it fixes (a long word, 320 px, empty and full) in the showcase app,
  `apps/showcase/src/roster/scenes/`, which `pnpm stories` draws (the roster's stories are
  generated from the scenes into the gitignored `apps/showcase/stories/`); a scene draws through
  react-ui's public exports only, as a consumer does, so a part stands inside the composition that
  hosts it; some scenes judge their own edge and log an error where it breaks,
  the others are looked at there. `test-screens` runs only
  the screens (`slotform-screens/**`), so it holds a fix only through a showcase screen that draws the
  component: add the edge to one when a screen can draw it. What gets checked depends on what changed:

| | Slotform component | Consumer screen |
| --- | --- | --- |
| The question | Is this part right wherever it is used? | Is this the right screen for the job? |
| Automated | `pnpm check`, unit tests for logic and tokens, the test run on showcase screens that draw the part | `pnpm check`, the test run on changed routes |
| Look at | the part in each form it has at 320 and 1920 dark: alignment, rhythm, overlap, wrapping | the whole screen at both widths: hierarchy, grouping, one primary act, words, empty states |
| Do not check | any app's use case | component internals |
| If it looks wrong | fix the part; add a walk rule if a machine could catch it | fix the composition; if every use would look wrong it is a Slotform shortfall, filed and not patched in the app |
| Also | native by reading source, said so; light mode once per component in Storybook | a seeded server once per phase for server behaviour |

  The shoot command is `pnpm --filter showcase test-screens --screen <a,b> --mode dark --width 320,1920 --state data,empty --shots shots/<round>`;
  `--open <control text>` draws an open layer. Every roster story, each form of a part in light and
  dark, is shot by `SHOTS=shots/<round> pnpm --filter showcase test-stories [stories/<Name>]`
  (each scene by its own box, at 320 touch and 1920 desktop; `docs/architecture/ui-core/showcase.md`). A critic that did not build the part reads the shots
  (`packages/ui-core/guide/critique.md`).
- Commit scope is the package name without its scope, like `auth` or `ui-core`.
- Guide pages: this repo is no consumer, so open them by repo path (`packages/*/guide/`,
  `plugins/*/guide/`).

## Design system

- The contract is `packages/ui-core/DESIGN.md`, emitted from `@slotform/ui-core`
  (`pnpm --filter @slotform/ui-core design-md`) and shipped in the package; never edit it by hand.
- The look is decided in `packages/ui-core/guide/voice.md`: one anchor (Linear), its pinned
  screens, the decisions and the floors. The design rules are `plugins/react-ui/guide/rules.md`
  (web) and `plugins/native-ui/guide/rules.md` (phone). A screen is judged by standing its render
  beside the anchor screen and asking which looks better (`packages/ui-core/guide/screen.md`).

@docs/index.md
