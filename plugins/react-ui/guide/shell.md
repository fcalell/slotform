# Shell

The container of the app: a sidebar of places beside the column where the frame reaches the split floor (`tablet`, 768 px), the column alone with the places in a drawer where it is narrower; the pointer never chooses. The sidebar is one tree: the plain places, then each group as a section, then the footer places. How it draws, hides and peeks is [sidebar](./sidebar.md); the `Panes` it holds are below.

## Props

- `places`: the plain places in order, each a `PlaceSpec` (`node_modules/@slotform/ui-core/guide/places.md#placespec`), and the footer places (`end`); the current route's is selected. An app whose places all stand in groups gives none. The first page among the plain places, then the groups', then the footer's is the way home of the not-found page. The sidebar's places scroll between the switcher bar and the footer, which stay fixed.
- `groups`: the sections after the plain places, in order, each in one of two forms:
  - a group, `{ label, places }`: the `label` is the section's caption, which folds it; a group the viewer never folded or opened stands open while the current place is in it, folded otherwise, and a folded group names its top-level places under its caption, each a link ([sidebar](./sidebar.md#order-and-sections)). The `places` are a constant or a selection that returns the whole tree. While it waits an open group's caption stands over painted place rows, all inert, and once it failed or is missing the group draws the compact failed or missing shape with Retry in the rows' place.
  - a **switched group**, `{ label, options, value, placeholder, act, places }`: the `label` is its caption, which folds it as any group's; its switcher, an `OptionPick` without `onChange` whose `options` and `value` are constants or selections, stands under the caption over its places, and `places(option)` returns an option's places by its `value`, every option's from the same template. The section shows the places of the option `value` names, and none while `value` is `undefined` or its selection lands on `undefined`. Picking another option goes to the same place under it: the Shell finds the top-level place whose subtree holds the current route and goes to the place at the same index among the new option's places, else to the new option's first place that is a page. The app derives `value` from the route, so the switcher follows the navigation.
- `switcher`: what the app is looking at and what it can switch to, an `OptionPick` (`label`, `options`, `value`, `onChange`, `placeholder`) whose `options` and `value` are constants or selections, and whose `act` ("New organization") ends its list under a hairline: an act that runs, a sheet it opens, or a link. It leads the sidebar. While a selection waits the switcher paints its avatar and name and keeps its chevron, inert; `undefined`, a value no option matches, or a read that ended draws the switcher with no name, never its own label as one.
- `banner`: a `Banner` over the column.
- `foot`: a part under the place across the column, whatever the route (a `Dock`, [dock](./dock.md)); without one the Shell draws nothing there.
- `children`: the route's `Pane`s: the place's own, then a record's.

## Kiosk

`Kiosk` (`components/shell`) is the frame of a display that offers no places (a TV, a wall screen): the route's `Panes` alone over the whole viewport, as the page's `main`. A route that a viewer signs in from stands in `Panes` with a `Gate`.

## Panes

`Panes` (`components/shell`) holds a place's Panes. The `Shell` draws it and gives it the current place's name, so a route inside a `Shell` writes none.

| Prop | Is |
| --- | --- |
| `title` | the page's `h1`, drawn apart from sight; a page with no `Shell` states it once |
| `children` | the place's Pane, then a record's |

The place holds two Panes at most, the place's own, then a record's, and throws on a second of a kind. The place's Pane alone fills the place; with a record open it holds `list` (520 px at the default theme `size`) and the record takes the rest. A place's Pane that fills with a `Canvas` is the place's main object: it takes the spare space and the record holds `list`. Below `tablet` of the place only the last Pane stands.

The page's one `h1` is the Panes's, the label of the place the sidebar marks current (the app's name where none is). Every `Pane`'s title is an `h2` and its `Section`s start at `h3`, whether the `Pane` stands alone or beside others, so a route passes no level.
