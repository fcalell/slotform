# The app on an Android emulator

This needs x86_64 Linux with `/dev/kvm`. Slotform's `phone` shell brings the Android SDK, the JDK and Maestro. Load it in
bash, since zsh drops `adb` and `emulator` from it:

```sh
source <(nix print-dev-env github:fcalell/slotform#phone)
```

Create the device once. `avdmanager` reports an error about `devices.xml` and still creates it:

```sh
avdmanager create avd -n slotform-phone -d pixel_7 -k "system-images;android-36;google_apis;x86_64"
```

Build before the emulator starts. The two together exhaust 16 GB of memory:

```sh
slotform expo prebuild --platform android
(cd android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64)
```

Then start the emulator, install the app and let it reach the server, with `slotform dev` and `slotform expo dev`
running:

```sh
emulator -avd slotform-phone -no-window -no-audio -no-snapshot -gpu swiftshader_indirect &
adb wait-for-device
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8787 tcp:8787
```

## Traps

- **The app reads the animation scales when it starts.** To hold motion still, set `window_animation_scale`,
  `transition_animation_scale` and `animator_duration_scale` to 0 with `adb shell settings put global`, then open the
  app again.
- **A width set with `adb shell wm density` stays.** Run `adb shell wm density reset` when done.
- **Maestro's `inputText` drops characters.** Tap the field, then use `adb shell input text 'Buy%smilk'`, with `%s`
  for a space.
- **`workerd` can outlive `slotform dev`** and keep port 8787. Stop that process before the next start.
- **To see the empty state, move `.wrangler/state` aside** while the server is stopped, and put it back after. It
  holds the local database and your session.
