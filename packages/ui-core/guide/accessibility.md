# Accessibility

What every component and screen must meet, in light and dark, whatever it looks like. A failure is a
defect, not polish.

- **Text contrast** is 4.5:1 or more on every ground the text can stand on, selected and tinted ones
  included. Only a disabled control's text is exempt.
- **Non-text contrast** is 3:1 or more for a glyph that carries meaning, a control that nothing else
  tells apart, and the focus ring.
- **State never rests on color alone.** A word, a shape or a mark says it too.
- **Targets.** No target is under 24 px (WCAG 2.5.8); on touch the target is the larger `TARGET_PX`
  (`@slotform/ui-core/tokens`). A small glyph keeps the whole target around it.
- **Text fields on touch** are 16 px or more: under that, iOS Safari zooms the page when the field takes
  focus. No theme setting may lower it.
- **Forced colors.** The browser drops every fill, gradient and shadow and draws every border. A state
  told by a fill needs a system color, one told by a shadow needs an outline, and a transparent border
  that only holds space needs the page's own color, or it appears.
- **Keyboard.** Tab reaches every control with a visible focus ring. Whatever a drag or a hover does has
  a way by keyboard. Escape closes the top layer.
- **Focus.** An open modal layer holds focus and returns it, on closing, to what opened it. A refused
  submit moves focus to the first refused field.
- **Names.** An icon-only control has an accessible name, and a control's name contains the words it
  shows (WCAG 2.5.3). Text cut to fit keeps its whole value in the name.
- **Reduced motion.** Under `prefers-reduced-motion` a change lands at once. A part that
  animates out writes its hidden state in its style and animates `from` the visible one. With only a `to`
  keyframe, the old part stays on screen when animations are off.
- **Overflow.** The page never scrolls sideways, from 320 px up. Wide content scrolls inside its own box.
- **QR codes** stay dark on light in both modes, since cameras read them that way, and the address stands
  beside the code as text for a device with no camera.
