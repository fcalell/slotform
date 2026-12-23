# The version gate

A phone build can't be reloaded the way a web page is. When an API change breaks old builds, the
server that serves the API sets a floor: its RPC endpoint answers every build below it with
`426 Upgrade Required`, and the app shows its update wall instead of running into undefined
behaviour.

```ts
api({ minNativeBuild: { ios: 42, android: 40 } });
```

The floor is the serving app's, in its `api()`, so it holds for every phone that reaches that
server, whichever app config built the phone, on Node and on Workers alike. Raise it by hand, in the
same change as the breaking API change. A platform left out floors at `0`, so every build of it
passes. Without `minNativeBuild`, or with both platforms at `0`, the gate is off and nothing of it
lands in the worker.

## The update wall

A `426` sets the destination's `updateRequired` ([the server](./api-client.md#the-server)), and it
stays set for that server whether or not a screen was listening. Read it with
`useUpdateRequired(destination)` from `@slotform/expo/client` and show the app's own update screen
while it is true, instead of retrying incompatible calls. Sign-in stays reachable, and switching to
a server whose floor the build meets leaves the wall behind. The store links come from the app
config:

- Android: the Play Store page of the app's Android package, always written.
- iOS: `ios.appStoreUrl` in `app.json`, once the app has an App Store record
  (`https://apps.apple.com/app/id<Apple ID>`). A build carries its app config, so a build made
  before it opens nothing on iOS: show instructions without a store button.

## What it reads

| Header | Value |
| --- | --- |
| `x-slotform-client-build` | The native build number, digits only |
| `x-slotform-client-platform` | `ios` or `android` |

A destination's `fetch` stamps both on every request. A build that stamps other names is invisible
to the gate and never walled, so ship a release that stamps these before raising a floor.

## What it walls

The gate walls only the RPC endpoint (`/rpc/*` unless `api({ prefix })` sets another). Auth, raw
routes and `/` pass, so a stranded user can still sign in and reach the update. It runs before every
other middleware but CORS, so a walled build's retries see `426`, never a rate limit's `429`. Below
the floor the answer is:

```json
{
	"json": {
		"status": "refused",
		"refusal": { "reason": "stale", "message": "A newer version of the app is required.", "issues": [] }
	}
}
```

A request passes untouched (fails open) when the build header is missing or anything but digits
(`1.2.3`, empty), or when the platform is neither `ios` nor `android`: a browser, a CLI or a device
key never carries them. The wall is a compatibility nudge, not a security control, and it needs no
binding or analytics service.
