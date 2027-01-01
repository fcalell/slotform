# Workspace review

The shared layout is implemented in Slotform, Companion and Slipped. Keep this checklist until the sample-data review is complete. Small changes in proportions are acceptable. The main work and its exit must stay easy to find.

See the [navigation model](../../architecture.md#navigation), [web contract](../../../plugins/react/guide/web-app.md#navigation) and [workspace controls](../../../plugins/react-ui/guide/web.md#workspaces).

## Layout cases

Use the same address chain on a wide workspace. With less space, remove the oldest visible column first. Back must still uncover the immediate parent, including a replaced page.

| Same address chain | Root | Child | Grandchild | Great-grandchild |
| --- | --- | --- | --- | --- |
| Limit 3 | A | A B | A B C | B C D |
| Limit 2 | A | A B | B C | C D |
| Full at C | A | A B | C | C D |
| Replace at C, limit 3 | A | A B | A C | A C D |

## Acceptance

- Add a nested file route without editing any parent, layout registry or generated file. Check a structural wrapper, parameter changes, direct links, loading, errors, lazy routes and missing pages. A covered parent must not suppress a descendant.
- Compare the same address at each layout limit, narrow and wide. Check that the selected layout still reads correctly after hiding a column. Resizing cannot change history, discard edits, start work or lose focus.
- In Companion, follow a row directly to Coach. Close to Messages, open Details, close to Messages and close to Chats. Reopen the same row. Repeat in Interested, with pasted links, browser Back and Forward, and a pending edit. Check the device controls without starting capture.
- In Slipped, compare the ordinary inspector, nested workflow, design and built map for clarity, reachable actions and usable widths. The approved screens are a reference, not a pixel match.

### Slipped review

- Open a workflow step, make an edit and inspect a child. Returning from the child must restore the editor without asking. Leaving the edited step must present a reachable decision, even under another workflow.
- Try cancelling Back and then leaving again. Ask once per dirty owner, deepest first. Discard only after departure. Keep a completed save if a second owner refuses.
- Compare a pasted address with one reached through the app. Check a pinned workflow, design and repository, an invalid trail, a replaced sibling, a return without matching history and a resumed place after changing accounts.
- Show the changed controls in Slipped with sample data before committing. Check keyboard focus, touch, zoom, narrow layouts and long labels against the approved screens.

### Across consumers

- Confirm that opening a modified link leaves the source view alone and two mounted routers cannot handle one another’s actions.
- Start an operation, leave and return to the same address. Its completion must not redirect the new visit.
- Check that a hidden editor survives resize, that explicitly closing it asks first and that a link cannot start device work. Use the consumer’s own review plan for its data and failure cases.
