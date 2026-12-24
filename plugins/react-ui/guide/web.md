# Web traps

What a component's types and hover hints do not say.

- **Density** follows the pointer. To pin it, set `data-density` to `desktop` or `touch` on `<html>`
  before the first render, in the HTML or through `document.documentElement.dataset`.
- **A canvas forgets what you do not store.** Keep each position `onMove` reports and pass it back as the
  node's `position`, for every node or for none: once one has a position, the canvas lays out no other.
- **Linking two canvas nodes by drag has no keyboard way.** An app that gives `onConnect` offers the same
  link in a form of its own.
- **Start sound from a press.** Browsers hold back sound nobody asked for, and the track then waits
  paused. A track whose address is signed anew each time needs a `key`, or the player takes it for
  another track.
- **A loaded track takes Space and the left and right arrows across the page** while the `Dock` stands. A
  handler of your own for those keys calls `preventDefault()`.

## Screenshots with your own browser driver

`slotform screens` already holds motion still. Another driver emulates `prefers-reduced-motion: reduce`
and injects this rule outside any cascade layer:

```css
*, *::before, *::after { transition: none !important; animation: none !important; }
```

An animation that shows a state, such as a scroller's edge fade, is written `!important` inside a layer.
That beats the rule above, which is why the rule stays outside any layer.
