# Add a phone screen

The Expo plugin supplies routing, configuration and a client scaffold. The app supplies React Native components and navigation. The web roster is not a native component library.

1. Add the [route](./routes.md) under the configured app directory. Reuse the app's existing layout and controls. Run `slotform generate` and check that the new address appears in the route types.
2. Connect the [API client](./api-client.md) and, if needed, [sign-in](./native-auth.md). Run `pnpm check` and resolve any route or procedure type errors.
3. Start the server and follow the [emulator instructions](./phone-render.md). Verify the route opens from the app and by deep link. A native module, config plugin or bundled font change can require a [new build](./builds.md).
4. Exercise loading, empty, missing, failed and populated states. Check back navigation, touch targets, accessible labels and layout at narrow widths in both themes. Verify that an outdated build reaches the app's [update wall](./version-gate.md#the-update-wall).
