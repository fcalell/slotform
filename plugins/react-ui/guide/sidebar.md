# The sidebar

How the `Shell`'s sidebar draws: one tree of places, its sections, how it hides and peeks on the desktop, the drawer where the frame is narrow. What the `Shell` takes is [shell](./shell.md).

## Order and sections

The sidebar leads with the app's switcher (or its mark) at a Pane bar's height. Under it stand the plain places, then each group as a section in `groups`' order, then the footer places (`end`) with the act that hides the sidebar. The plain places and the sections scroll; the lead and the footer stay fixed.

Every group's section, switched or not, is a labelled region headed by its caption, its `label`. Pressing the caption folds the section and pressing it again opens it; the browser keeps the choice from one visit to the next. A section the viewer never folded or opened stands open while the current place is in it (its places' subtree holds the current route) and folded otherwise, so navigation that lands in such a group opens it, and only the group in use unfolds. A folded section shows, under its caption, the names of its top-level places (not their children) on one line in the meta type and ink, a dot between each two, wrapping and truncating none; each name is a link to its place, or, for a branch whose route is a spot, opens the section and that branch. The line is a list inside the section's region, after the caption in tab order; the current place's name, or one on its path, carries `aria-current` as its row does. Opening the section hides the line and stands its places as rows. A group whose places are still being read stands folded with no line until they land, unless the viewer opened it. A group whose places land empty keeps its caption and draws no line.

A switched group's switcher stands under its caption, inside the section, over its places, so a folded switched group shows its caption and the line of the places of the option its switcher shows. The section shows the places of the option the switcher shows. Picking another option goes to the same place under it, or to the option's first page when the viewer stands on none of the group's places. A switched group whose places landed empty keeps its switcher, so its act can make the first, and the switcher draws its `placeholder` while it has nothing to switch to.

## Hidden and the peek

On the desktop the sidebar stands beside the column until the viewer hides it with the act at its foot; the choice holds from one visit to the next. Showing or hiding it lands at once: the column takes its new width with no slide.

While it is hidden, a thin strip at the window's start edge stands over the page. Hovering it floats the sidebar over the page at full height (the **peek**), and leaving the sidebar closes it after a short delay. The peek slides in from the start edge and out again, snapping under reduced motion. Its foot carries the act that shows the sidebar. The strip is for the pointer alone: the keyboard reaches the sidebar through the place's Pane bar, whose first act shows the sidebar while it is hidden.

## Touch

Where the Shell's frame is narrower than the split floor (`tablet`, 768 px) no sidebar stands, whatever the pointer. The menu act in the place's Pane bar opens the places in a drawer from the start edge, at the sidebar's width over the scrim; a swipe toward the start edge, a press on the scrim, Escape, the close act or a press on a place closes it, and a change of route closes it too.

## The tree

A place with `children` is a branch (`node_modules/@slotform/ui-core/guide/places.md#placespec`). A branch has a fold act at the end of its row; its children stand one `stack` space in per level. The browser keeps the viewer's open and folded branches per branch route; a branch they never chose is open when the current place is at or under it, else folded. The places on the path to the current one (its folded ancestors too) take the selected ink, while only the current one takes the wash and the bar.

Every run of places, flat or nested, the footer group included, is a WAI-ARIA tree with one tab stop (the current place's row, else the first):

| Key | Does |
| --- | --- |
| Up, Down | moves between the visible rows |
| Right | opens a folded branch, steps into an open one |
| Left | folds a branch, steps out to the parent |
| Home, End | the first and the last visible row |
| Enter | opens the place |
| Space | nothing |

A branch whose route is a spot (`#folder-7`) is no page: pressing it, or Enter on it, only opens and folds it. Only open branches mount their children, so a place inside a folded branch takes no pointer drop until the branch opens; how a drag reaches it is [drag](./drag.md).
