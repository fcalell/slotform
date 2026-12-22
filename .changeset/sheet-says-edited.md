---
"@slotform/react-ui": minor
"@slotform/ui-core": minor
"@slotform/biome-config": minor
---

Breaking: a `Sheet`, an `ActSheet` or a docked `sheet` completed by an act of its own says whether it stands `edited` (`false` where nothing in it is worth asking about), and takes no `form` beside that act. `useDraft`, from `components/form`, holds fields no procedure's form can draw and says whether they changed, and `Draft` asks before a page holding such fields is left. The shared Biome config refuses `flushSync`.

An act's edit counts as kept when the filled act, or an act with a `to`, succeeds, a `send` as an `onAct`; an `ActSheet` closes once a `submit` that sends resolves. Focus goes back to a docked sheet's opener as it closes, not a frame later.
