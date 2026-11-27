# Memorix Privacy Policy

**Last updated:** 27 November 2026
**App:** Memorix (package `com.memorix.flashcards`)
**Developer:** Your Name / Your Studio (replace before publishing)

## Summary

Memorix is an offline flashcard app. It does **not** collect, transmit, sell, or share
personal data. Everything you create stays on your device.

## 1. Information we collect

**None.** Memorix has no servers, no user accounts, no analytics SDKs, no advertising
SDKs, and no crash reporting services. We cannot see your decks, cards, review history,
or settings.

## 2. Data stored on your device

Memorix stores the following locally in an SQLite database inside the app's private
storage:

- deck names, descriptions, and colors
- flashcard content (front, back, notes, tags)
- review schedule and review history (SM-2 values)
- app settings such as theme, daily goal, and reminder time

This data is used only to provide the app's features. It never leaves your device
unless **you** explicitly export it.

## 3. Network access

The app is designed to work fully offline. It does not make HTTP requests to our
servers because there are none. Android builds may contain the standard `INTERNET`
permission added by the Expo toolchain; Memorix itself does not use it to transmit
your data. You can remove it for production builds (see `policy/permissions.md`).

## 4. Notifications

If you enable the optional daily reminder, Memorix schedules a **local** notification on
your device using Android's notification APIs. No push token, server, or external
service is involved. You can disable reminders at any time in Settings or in Android
system settings.

## 5. Export and import

Memorix lets you export your data to JSON or CSV. This happens only when you tap an
export button. The file is created in the app's cache and handed to the Android share
sheet, where **you** choose the destination (for example, Files or Drive). We do not
receive a copy.

Import works the same way: you pick a local file, and Memorix reads it on-device.

## 6. Permissions

| Permission | Why |
|---|---|
| Notifications (`POST_NOTIFICATIONS`) | Optional daily review reminder |
| Vibration (`VIBRATE`) | Subtle haptic feedback while reviewing |
| Internet (`INTERNET`) | Added by the Expo build toolchain; not used by app logic |
| Storage (older Android) | Only for user-initiated export/sharing |

Memorix does not request camera, microphone, location, contacts, or health data.

## 7. Children

The app does not collect personal data from anyone, including children under 13.
The content is general-purpose study material.

## 8. Data deletion

You can delete individual decks and cards inside the app. Deleting a deck removes its
cards and review history. Uninstalling Memorix removes the entire local database.
Because we never receive your data, there is nothing for us to delete on a server.

## 9. Third parties

Memorix does not include third-party advertising, analytics, or tracking libraries.
The app is built with open-source frameworks (React Native, Expo, SQLite, Drizzle ORM),
which run locally on your device.

## 10. Changes to this policy

If this policy changes, the updated version will be published at this URL with a new
"Last updated" date. Material changes will be reflected in the app's release notes.

## 11. Contact

Questions about privacy?

**Email:** support@your-domain.com
**Developer:** Your Name / Your Studio

Replace the placeholders above with your real contact details before publishing.
