# Running and shipping the phone app

The phone app runs from Metro and ships through EAS. Each step is a `slotform expo` command: Metro's
port comes from `expo()`, every build and update reads its profile from `eas.json`.

| Command | What it runs |
| --- | --- |
| `slotform expo dev [--clear]` | `expo start` on `expo({ port })`; `--clear` empties Metro's cache first |
| `slotform expo prebuild [--clean] [--platform ios\|android] [--approve <digest>]` | `expo prebuild`, writing the native `ios/` and `android/` projects; `--clean` deletes them first, once the deletion is approved |
| `slotform expo build --profile <name> [--platform ios\|android\|all]` | `eas build` of a profile `eas.json` defines; an unnamed or unknown profile fails before EAS runs |
| `slotform expo update --profile <name> [--platform ios\|android\|all] [--message <text>] [--approve <digest>]` | `eas update` to the builds of that profile, on its `channel` and `environment`, once the publication is approved |

No command picks a profile for you: a build and an update always name the one they act on, so
reordering or renaming `eas.json`'s profiles never moves a build or an update somewhere else.

## Approval

`prebuild --clean` (when a native directory exists) and `update` change what cannot be restored from
the repository, so each first prints its plan: the directories it deletes with the app's package and
bundle identifier, or the update's project, profile, channel, environment, platform, runtime version
and message, read from `eas.json` and `expo config`. In a terminal it asks before running. Without
one it runs only with `--approve <digest>`, the digest printed under that plan; a plan that changed
since it was reviewed refuses.

`slotform expo dev` runs Metro alone: the API the app calls runs under `slotform dev`, so run both while
working on a phone screen. Embedded fonts and config plugins live in the native build, so run
the app in a development build (`slotform expo build --profile development`) against
`slotform expo dev`; Expo Go has neither. The emulator the design critique judges on runs a local
debug build instead ([render page](./phone-render.md)).

## `eas.json`

`slotform init` writes `eas.json` with three build profiles: `development` (a development client,
internal distribution), `preview` (internal distribution) and `production` (auto-incremented
build numbers), plus a `production` submit profile. The app version source is EAS's own
(`appVersionSource: "remote"`), so EAS counts the build numbers the
[version gate](./version-gate.md) reads.

Each profile names its update `channel` and its EAS `environment`, which `slotform expo update`
requires (Expo SDK 55 and later require the environment). The file is yours to edit: the commands
read its profiles, `extends` included, every time they run.

## Native projects

`ios/` and `android/` are generated from the app config and gitignored. Change native behaviour
through `expo()` options and `configPlugins`, then regenerate with `slotform expo prebuild --clean`
or let EAS build them; an edit inside them is lost on the next prebuild.

