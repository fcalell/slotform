# The phone app's config

`expo()` in `slotform.config.ts` makes the app a phone app: `slotform generate` writes its Metro config,
its Expo app config, its entry, its route types and its server wiring into `.slotform/`. The app's identity is `app.json`,
which is yours; every other native setting is an `expo()` option.

## Options

| Option | Default | What it does |
| --- | --- | --- |
| `port` | `8081` | The Metro dev server's port. |
| `routes` | `{ appDir: "src/app" }` | The expo-router directory. `false` turns file routing off: no entry, no route types, and the app owns its own entry. |
| `configPlugins` | `[]` | Expo config plugins for native modules: `{ name, options?, dependencies? }`. |

```ts
expo({
  configPlugins: [
    {
      name: "expo-camera",
      options: { cameraPermission: "Scan a code to join a project." },
      dependencies: { "expo-camera": "~58.0.14" },
    },
  ],
});
```

A native module reaches the app only through `configPlugins`: `name` is the config plugin's id
(usually its package), `options` pass through verbatim into the app config's `plugins` array, and
`dependencies` are written into `package.json` by `slotform init` and `slotform add`. In an app already
set up, `slotform generate` writes the config plugin but not the dependency: install the package too. A new
config plugin takes a new native build.

A plugin that needs native modules names them in expo's `nativeModules` slot, as `auth({ expo: true })`
names the modules Better Auth's Expo client imports. `slotform init` and `slotform add` install each at
the version the installed Expo SDK ships (`expo/bundledNativeModules.json`, what `expo install` picks),
and generate lists each one that ships a config plugin (`app.plugin.js`) in the app config.

## The app's identity

`slotform init` (or `slotform add expo`) writes `app.json` once from `app.name` and `app.domain`:
the name, the slug, the scheme (the slug), version `1.0.0`, portrait orientation,
`userInterfaceStyle: "automatic"`, phone-only iOS (`supportsTablet: false`), and the iOS bundle
identifier and Android package, `app.domain` reversed plus the slug (`example.com` and `my-app` give
`com.example.myapp`; when the domain's last label already is the slug, it is not repeated). From then
on it is the app's: renaming `app.name` or moving `app.domain` changes no identity a store, a deep
link or a signed-in phone holds. Change one by editing `app.json`, deliberately.

`.slotform/app.config.cjs` takes `app.json` as Expo passes it, keeps everything in it, fills the
fields above that it lacks (an app made before `app.json` keeps the derived ones), adds the Play Store
URL of the Android package unless `app.json` sets one, and appends the config plugins, `expo-router`
first while routing is on. The update wall's iOS store link is `ios.appStoreUrl` in `app.json`, set
once the app has an App Store record. The scheme is also what the server trusts for the phone's
sign-in redirects.

## The root files

`slotform init` (or `slotform add expo`) writes these once; `slotform remove expo` deletes them.

- `app.json` is yours: the identity above.
- `app.config.ts` and `metro.config.js` re-export `.slotform/app.config.cjs` and
  `.slotform/metro.config.cjs`. Leave them as they are: change the config through `expo()`.
- `babel.config.cjs` holds `babel-preset-expo`, which carries the transform the entry's
  `require.context` needs, and the React Compiler (`target: "19"`) over your code and the
  `@slotform` packages under `node_modules`, the set the web compiles, so write no `useMemo`,
  `useCallback` or `React.memo` for speed here either. It is `.cjs` because the app's
  `package.json` is `type: module`.
- `eas.json` is yours: see [builds](./builds.md).
- `src/lib/api.ts` is yours: see [the API client](./api-client.md).

`package.json`'s `main` is `.slotform/entry.tsx`, the expo-router root that wraps the routes in the
providers the plugins contribute. `.expo/`, `ios/` and `android/` are gitignored: the native
projects are regenerated, never edited.
