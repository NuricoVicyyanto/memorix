# Google Play — Data Safety answers

Use these answers in **Play Console → App content → Data safety**.

## Overview

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Does your app use advertising or marketing? | **No** |
| Does your app allow users to create accounts? | **No** |
| Is all functionality available without an account? | **Yes** |
| Does your app contain in-app purchases? | **No** |
| Does your app request location, camera, microphone, contacts, or health data? | **No** |
| Is user data encrypted in transit? | **Not applicable** — no data is transmitted |
| Do you provide a way to request data deletion? | **Not applicable** — no data is collected; users can delete content in-app or uninstall |

## Data types

**Data collected:** none.
**Data shared:** none.

Memorix stores decks, cards, schedules, and settings only in the app's private SQLite
database on the device. Nothing is uploaded to a server.

## Security practices

- No data is transmitted, so there is no data in transit to encrypt.
- The local database lives in Android's app sandbox.
- Exports are created only when the user taps an export button and are handed to the
  system share sheet; the developer never receives a copy.
- The app does not include third-party analytics, ads, or crash reporting SDKs.

## Notes for reviewers

- The app works fully offline and has no backend.
- Local notifications are scheduled on-device with `expo-notifications`.
- User-initiated JSON/CSV export is the only way data can leave the app.
