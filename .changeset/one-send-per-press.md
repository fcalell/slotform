---
"@slotform/ui-core": minor
"@slotform/query": minor
"@slotform/react-ui": minor
---

Breaking: A press is one submission. A write goes once under an id of its own, equal requests included, and nothing but a Retry the viewer presses, where it is known not to have run, sends that one again: a lost reply says it may have gone through and offers Check where `QueryProvider` has a `status`, and a frame's Retry asks only the reads that failed. `useMutation`'s `once` is gone: a code minted as a sheet opens is an act's `{ send, sheet: (sent) => … }`. A caller's writes leave one at a time in order, an `urgent` one at once; one whose caller changed never leaves, and in flight it answers `CallerGone`. After one whose outcome is unknown, the writes that may write the same record are held, saying why with Discard (`words.actHeld`), until its status or a read settles it; unrelated and `urgent` ones leave. A confirmation is withdrawn when the caller, scope, subject, input, permission or availability changes, and an act with a `confirm` sends through `send`. The mutation cache keeps no input. `useAttempt`, `Acting.attempt`, `createLanes` and `retireOnCallerChange` are gone (`useAct`, `useActs` and `acting.press(key)`), `Reason` takes `recover`, and every entry of a `more` menu carries a `key`: an act without one, or two sharing one, throws.
