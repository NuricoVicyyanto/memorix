# Android permissions used by Memorix

Source of truth: `app.json` and the generated `android/app/src/main/AndroidManifest.xml`
after `expo prebuild`.

| Permission | Added by | Used for | Required? |
|---|---|---|---|
| `android.permission.POST_NOTIFICATIONS` | `app.json → android.permissions` | Optional daily review reminder | Optional |
| `android.permission.VIBRATE` | `expo-haptics` / Expo | Haptic feedback while reviewing | Optional |
| `android.permission.INTERNET` | Expo toolchain (default) | Not used by app logic; there is no backend | Can be blocked for production |
| `android.permission.READ_EXTERNAL_STORAGE` (`maxSdkVersion=32`) | Expo / file sharing | User-initiated export/share on older Android | Can be blocked after testing |
| `android.permission.WRITE_EXTERNAL_STORAGE` (`maxSdkVersion=32`) | Expo / file sharing | User-initiated export/share on older Android | Can be blocked after testing |
| `android.permission.SYSTEM_ALERT_WINDOW` | Expo dev tooling | Development menu only; not used by release features | Can be blocked for production |

Memorix does **not** request location, camera, microphone, contacts, calendar, SMS, or
health permissions.

## Optional hardening for the production build

To publish an app that provably cannot access the network, you can block the
toolchain-added permissions in `app.json`:

```json
{
  "expo": {
    "android": {
      "blockedPermissions": [
        "android.permission.INTERNET",
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.SYSTEM_ALERT_WINDOW"
      ]
    }
  }
}
```

Before committing this:

1. Run a development build; `expo start`/Metro will not work on the device without
   `INTERNET`, so use it only for a release candidate.
2. Test JSON/CSV export through the Android share sheet on Android 10–15.
3. Test notifications on Android 13+.
4. Re-run `npx expo prebuild --clean` and inspect the manifest.

If export or notifications break, keep the default manifest — the app still makes no
network requests at runtime, and the Data Safety form remains "No data collected".
