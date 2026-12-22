# The test run

`slotform screens test` opens each screen in a headless browser, in five states and two modes (light
and dark), at 320 and 1920 px (320 draws the touch density, 1920 the desktop one, as a phone and a
monitor do), and fails it on what this page lists. A failure names the screen, the state and the
mode. The shots a run saves are [shots](shots.md#screenshots).

The run fails a screen on

- an error the story throws, or a console error or warning it logs;
- a call the fixtures could not answer (no fixture, or a fixture that threw);
- reads that do not land within 5 seconds;
- an `--open` control that is not found or whose press does not land.

The run judges nothing it draws: how a screen looks is read from its [shots](shots.md).

A story that holds no calls (data, error, empty, not found) is shot once its reads have answered, so
an error story shows the failed shape: a failed query stays fetching through the client's one retry.
A loading story is shot in the shape its held reads leave waiting.

A part that lays itself out after its first paint (the Canvas) marks itself `aria-busy` until it
is drawn, and the run waits for it. The run plays the paused finite animations to their end before each shot: a part that
fades in late is shot shown, never hidden.

## Narrowing a run

With no flag the run covers the screens a file with uncommitted changes reaches, in every state, mode
and width. It reads the changes from Git, so the app must be in a Git repository (`git init` on a fresh app); without one the run stops with a message saying so, and `--all` or `--screen` runs without Git. Flags narrow it on each axis and combine freely; the run prints what it covers first.

| Flag | Narrows to |
| --- | --- |
| `--screen <list>` | the screens named, instead of those a changed file reaches: a route id (`/_app/deploys`) or a screen's title (`deploys`, `Screens/deploys`), comma separated |
| `--state <list>` | some of `data`, `loading`, `error`, `empty`, `notFound` |
| `--width <list>` | `320`, `390`, `768` (the tablet breakpoint) or `1920`; the default is `320,1920` |
| `--mode <list>` | some of the app's modes (`light`, `dark`) |
| `--changed <ref>` | the screens a file changed since the git ref reaches (a batch committed in a worktree runs `--changed master`); beside `--screen` it keeps only the named screens that file reaches |
| `--all` | every screen |

A change under the `src/` of a workspace package the app links, outside the directories its source
exports serve, reruns every screen: it reaches no screen's module graph.

**A run counts what ran.** It ends by printing the story files, the cases executed (passed and failed) and the cases skipped, from the runner's report in `.slotform/screens-review.json`. A run that passes then names what it did not cover: the default widths, the modes, the states and the screens the flags or the changed files left out. It fails when no case ran (a `--changed` run that reaches no screen proves nothing: name the screens or pass `--all`), when a screen named with `--screen` ran no case, and when a selected case was skipped.

**The narrowed run is the check.** Choose the narrowest run the diff allows:

| The diff | Run |
| --- | --- |
| Nothing but a screen's own file (a route, its components, its fixtures) | the default: the screens it reaches; `--screen <it>` names them |
| A component or a screen's markup | the screens that use it (grep the app's routes for the component), `--screen a,b` |
| A loading form only | `--state loading` |
| An error, empty or not found form only | `--state error`, `--state empty`, `--state notFound` |
| A colour, an ink or a surface; no token, theme or layout change | `--mode light` (or the app's default mode) |
| Something behind one width variant (`touch:`, `page-tablet:`, a breakpoint) | that width: `--width 320` for `touch:`, `--width 1920` for a `desktop:` or `wide:` |
| A new screen | all its states, the default look: `--screen <it> --mode dark --width 320,1920` |
| ui-core's tokens or theme, the app's CSS, a layout component (Shell, Panes, Pane, Section) or a dependency bump | the screens you are working on, `--screen a,b`; never every screen as a gate |

## Plays that read the accessibility tree

A story's play receives `loaded.host` (`StoryHost` from `@slotform/screens/host`) when the story runner runs it. `host.ax()` returns Chromium's accessibility tree as assistive technology reads it: role, name, description, value and states such as `disabled`, `focused`, `busy` and `invalid`. `host.key("Tab")` presses a real key, so focus moves as it would for a person. `host.width(px)` resizes the viewport during the interaction, which a play uses to cross a fit boundary in both directions; `host.size(width, height)` sets both, for a short landscape or a turn of the device. The runner shoots and leaves each story at the width it was asked for. Storybook's viewer has no `host`, so a play that needs one fails in the viewer and passes in the runner.

## A screen's plays

A screen story draws the app's own route tree, so a play there walks the app as a person would: it types, opens a row, resizes and goes Back through the app's router, which a roster example cannot (TanStack registers one router per TypeScript program, so a second route tree in the app's program types its `useMatch` against the registered tree and fails the typecheck). The app declares them in `src/app/plays.ts`, by route id, then by state:

```ts
// src/app/plays.ts
import { definePlays } from "@slotform/screens/plays";

export default definePlays({
  "/_app/deploys/": {
    data: async ({ canvasElement, host }) => {
      await host.width(390);
    },
  },
});
```

A play is handed the story's `canvasElement` and the runner's `host`, and runs before the screen's checks and shots, which then visit every width from where the play left the screen. A screen with no play is checked as before. The file joins every screen story's import graph, so `--changed` reruns the screens when it changes.
