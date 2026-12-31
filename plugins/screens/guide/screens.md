# The screens workbench

What the command help and the errors do not say.

Use `screens({ stories: false })` for a real app only. Setup skips Storybook, Vitest and MSW, and generation writes no stories. The `serve`, `browser`, `shoot` and `drive` commands still work. To turn stories back on, use `screens()` and install the missing development dependencies shown by `slotform inspect`.

## Files it picks up by name

| File | Default export |
| --- | --- |
| `src/app/fixtures.ts` | `defineFixtures<AppRouter>(…)`: the answer of each operation the screens call |
| `src/app/plays.ts` | `definePlays(…)`: steps a screen goes through before its shot |
| `src/app/seed.ts` | `defineServeSeed<AppRouter>(…)`: the data `slotform screens serve` starts with, made through the API |

## Traps

- **A passing run says nothing about looks.** It fails on errors, warnings and calls without an answer. Look at
  the shots.
- **By default only the screens that uncommitted changes reach are run.** The run then names what it did not cover.
- **With `auth()`, every screen is signed in.** Write `auth: { session: () => null }` in the fixtures to see it
  signed out.
- **Read the search with `useSearch`, never from `window.location`.** The workbench does not change the page's
  address.
- **A layout route without `<Outlet />` hides its children,** and the run reports no error.
- **`drive` presses real controls in a real app.** Point it at data you can lose: `slotform screens serve` gives you
  such an app. `shoot` only opens pages.
- **With sign-up closed, `slotform screens serve` cannot make its member.** Add that user to `src/schema/seed.ts`.
- **All runs on a machine share one Chrome.** `slotform screens browser stop` ends the other runs too.
- **A plan for `drive` runs once, in one tab.** To see one open menu at two widths, use a `resize` step between two
  shots, not two runs.

## The served app

Under `slotform screens serve` only, the app also answers:

- `/fixture/link?to=/path` signs the browser in (with email codes on);
- `/fixture/delay?match=/rpc/projects*&ms=2000` slows matching requests, and `ms=0` stops it;
- `/fixture/fail?match=/rpc/projects*&status=500` fails them, and `status=0` stops it;
- `/fixture/socket?close=1` closes the open sockets of a Node server.
