# Rows and bands

What a row holds and in what order, and the band over a group of rows. Part of the face [voice](./voice.md) decides.

## Rows

One line on hairlines: its first-line box and the gap above and below it, at least `row` (32 px, 44 px on touch, at the default `size`), never a set height. The leading part is the type mark on its hue (`T`, `#`,
`[]`, `{}`, `?`; or a status dot, an avatar), sized to itself in the row's gap rhythm; the
name (in the mono where it is a machine name, the sans where it is a human one, [type](./face-type.md#type)),
its description in the meta ink on the same line; the end group holds, in one
order, an age or a count, a switch or a pick, the act (one icon, the rest in the more menu: the
first act stands, wherever acts stand side by side), and a branch's fold chevron. The facts
(a state's dot and word, the lock, the warning, a chip, the required ring, a flag, plain words)
are [badges](./face-badges.md#badges), in the order given, under the name, so a row with a mark is two lines;
a row with only words puts them after the name where it is wide enough for one line. A quiet fact (where the content came from, a kind) is no badge:
its glyph stands alone in the end group, named by its label, so it takes no line and a row with
only such facts is as tall as one with none. In a record's head that gives a heading of its own it stands at the end of the heading's
first line, so the facts line holds the badges and wraps by them alone, the same
waiting and loaded; a head with no heading keeps it in the facts line.
A fact and a thing are one row: a row with a label puts it in a column ahead of the text, in the
body role in the meta ink, as wide as the widest label of the Pane up to one short measure, a longer one wrapping at its words; its title truncates,
its meta stands after it or under it, and its end group stands, as any row's, on the row's centre. A row that
opens draws no chevron. A tree's children indent behind a 1 px rail (on touch no wider than the row inset), the hairline above a child, its wash and its current bar starting at its rail, so the indent before it stays the parent's; no row reserves space for
a part it does not have.

## Bands

A list's group is a band at the row height: the name at 500, the count in the
meta ink, the add act at the end, on the hairline at the top of the sheet. A Section's
heading is uppercase as [type](./face-type.md#type) sets it, on the table over its sheet; an act beside a heading or a
title is an icon act, its words in its tooltip and accessible name, never drawn beside the
title, but for a Pane bar's first act, which stands as the bar's filled act with its label where
the bar is wide enough ([links](./links.md#acts-fold-by-one-rule)). An act with words stands in the body: an empty state's button, a form's bar.
