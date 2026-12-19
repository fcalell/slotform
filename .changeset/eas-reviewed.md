---
"@slotform/expo": minor
"@slotform/cli": minor
"@slotform/db": patch
---

Breaking: EAS builds and updates read their profiles from `eas.json`, `extends` included, every time they run, and always name the one they act on: `slotform expo build --profile <name>` and `slotform expo update --profile <name>` (the update goes to that profile's `channel` and `environment`). `expo({ easProfiles, updateChannel })` are removed, and the scaffolded profiles declare their channel and environment.

`slotform expo update` and `slotform expo prebuild --clean` (when a native directory exists) print their plan and run once it is approved: in a terminal by answering, without one with `--approve <digest>` of that exact plan. The update's plan names the project, profile, channel, environment, platform, runtime version and message from `eas.json` and `expo config`.

`@slotform/cli` exports `approvePlan` and `APPROVE_FLAG`, the reviewed-plan approval `@slotform/db`'s destructive commands use; their refusals' codes are now `PLAN_CHANGED` and `PLAN_UNATTENDED`.
