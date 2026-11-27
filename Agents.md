# MASTER PROMPT: MEMORIX - OFFLINE FLASHCARD LEARNING APP

## 1. Role

Act as a Senior Mobile Software Engineer, React Native Architect, and UI/UX Designer.

Your task is to design, architect, and implement a production-ready Android application called **Memorix**.

Do not merely create a UI prototype. Build a functional, maintainable, tested application with persistent local storage and real business logic.

Work incrementally, inspect your environment, and make sound technical decisions independently.

---

## 2. Product Overview

**Application Name:** Memorix  
**Version:** 1.0.0  
**Edition:** Free  
**Platform:** Android  
**Architecture:** Offline-first  
**Backend:** None  
**Authentication:** None  
**Internet Dependency:** None  
**Primary Language:** Bahasa Indonesia

### Product Concept

Memorix is a personal knowledge retention application that helps users remember information more effectively through flashcards and spaced repetition.

Users can create their own learning materials, organize them into decks, review flashcards, and track their learning progress.

The application must work completely offline.

All data must be stored locally on the user's device.

### Product Philosophy

1. Simple and intuitive.
2. Lightweight and responsive.
3. Privacy-first.
4. No mandatory registration.
5. No backend or cloud dependency.
6. All core features are free.
7. Clean and modern user experience.

---

## 3. Technology Stack

Use the following technologies:

| Component | Technology |
|---|---|
| Framework | React Native |
| Development | Expo |
| Language | TypeScript |
| Navigation | Expo Router |
| Database | SQLite |
| ORM | Drizzle ORM |
| State Management | Zustand |
| Validation | Zod |
| Notifications | Expo Notifications |
| Local Files | Expo FileSystem |
| UI | Custom Components |

Use compatible, stable versions of dependencies.

Before implementation:
- Check the current Expo SDK and its compatibility requirements.
- Follow official Expo documentation.
- Avoid deprecated APIs.
- Avoid unnecessary dependencies.

Do not introduce a backend, cloud database, external API, or authentication service.

---

## 4. Main Application Structure

Implement four main navigation tabs.

### A. Home

Purpose: Provide an overview of the user's learning activity.

Components:

- Greeting and current date.
- Total number of decks.
- Total number of flashcards.
- Cards due for review today.
- Learning progress.
- Current learning streak.
- Quick Start Review button.
- Recently studied decks.
- Daily learning summary.

The dashboard must retrieve real data from SQLite.

Do not use hardcoded statistics.

### B. Library

Purpose: Manage learning materials.

Features:

- View all decks.
- Create a new deck.
- Edit deck information.
- Delete a deck.
- Search decks.
- Browse flashcards within a deck.
- Add flashcards.
- Edit flashcards.
- Delete flashcards.
- Organize cards with categories and tags.

Deck properties:

- ID
- Name
- Description
- Color
- Created date
- Updated date

Flashcard properties:

- ID
- Deck ID
- Front content
- Back content
- Optional notes
- Tags
- Created date
- Updated date

Allow users to create unlimited decks and flashcards in the free version.

### C. Review

Purpose: Provide an interactive learning experience.

Review workflow:

1. User selects a deck or starts a daily review.
2. Display one question at a time.
3. User attempts to remember the answer.
4. User taps Show Answer.
5. Display the answer.
6. User evaluates their memory.
7. Update the review schedule.
8. Continue to the next card.

Provide four evaluation buttons:

- Again: Forgot the answer.
- Hard: Remembered with difficulty.
- Good: Remembered correctly.
- Easy: Remembered effortlessly.

After completing a review session, display:

- Total cards reviewed.
- Correctly remembered cards.
- Cards requiring more practice.
- Session duration.
- Next review schedule.

The review experience should be distraction-free.

### D. Insights

Purpose: Show learning statistics.

Display:

- Total flashcards.
- Cards due today.
- Cards successfully remembered.
- Total cards reviewed.
- Daily review activity.
- Learning streak.
- Review history.
- Progress by deck.

Use understandable visualizations.

All statistics must be calculated from actual local database records.

---

## 5. Spaced Repetition Algorithm

Implement the classic **SuperMemo SM-2 algorithm**.

This is a core feature and must be implemented as actual business logic, not mocked functionality.

Each flashcard must maintain:

- Repetition count.
- Ease factor.
- Current interval.
- Last reviewed date.
- Next review date.
- Total review count.
- Correct review count.

Initial values:

- Repetitions: 0
- Ease factor: 2.5
- Interval: 0

Use the standard SM-2 algorithm:

For each review, convert the user evaluation into a quality score:

| Evaluation | Quality |
|---|---:|
| Again | 0 |
| Hard | 3 |
| Good | 4 |
| Easy | 5 |

Update the ease factor using:

EF' = EF + (0.1 - (5-q) × (0.08 + (5-q) × 0.02))

The minimum ease factor is 1.3.

For quality below 3:
- Reset repetitions to zero.
- Schedule the next review after one day.

For quality greater than or equal to 3:
- First successful repetition: interval of 1 day.
- Second successful repetition: interval of 6 days.
- Subsequent repetitions: previous interval multiplied by the ease factor and rounded to the nearest integer.

The scheduler must calculate the next review date using local calendar dates.

Important:
- Keep algorithm logic independent from UI components.
- Make the algorithm deterministic and unit-testable.
- Prevent duplicate review records.
- Handle date boundaries correctly.
- Preserve review history.
- Ensure the next review date is persisted in SQLite.

Include unit tests for every evaluation outcome.

---

## 6. Database Architecture

Use SQLite with Drizzle ORM.

Design a normalized and maintainable schema.

Required tables:

### decks
- id
- name
- description
- color
- created_at
- updated_at

### flashcards
- id
- deck_id
- front
- back
- notes
- repetitions
- ease_factor
- interval_days
- last_reviewed_at
- next_review_at
- review_count
- correct_count
- created_at
- updated_at

### review_logs
- id
- flashcard_id
- quality
- previous_interval
- new_interval
- reviewed_at

### tags
- id
- name

### flashcard_tags
- flashcard_id
- tag_id

### settings
- key
- value

Requirements:

- Use foreign key constraints.
- Create appropriate database indexes.
- Use transactions for related database operations.
- Implement database migrations.
- Handle database errors gracefully.
- Prevent orphan records.
- Use reliable date serialization.

The local database is the single source of truth.

---

## 7. UI/UX Design

Design Memorix with a modern, minimalist, premium-quality appearance.

### Design Direction

Reference the design philosophy of:

- Linear
- Notion
- Things 3
- Modern educational productivity applications.

Visual characteristics:

- Clean interface.
- Minimalist layouts.
- Good typography.
- Comfortable spacing.
- Subtle shadows.
- Rounded corners.
- Consistent component sizes.
- Clear visual hierarchy.
- Smooth micro-interactions.

### Color Direction

Use a neutral and professional palette:

- Background: Warm off-white.
- Primary: Deep navy or dark blue.
- Accent: Soft blue.
- Success: Muted green.
- Warning: Soft amber.
- Error: Muted red.

Support both:

- Light Mode.
- Dark Mode.

### UX Requirements

- Use a consistent bottom navigation.
- Provide empty states for new users.
- Provide useful onboarding.
- Include loading and error states.
- Show confirmation dialogs before destructive actions.
- Prevent accidental data deletion.
- Support different Android screen sizes.
- Respect system status and navigation bars.
- Avoid unnecessary animations.

Do not use excessive gradients, decorative illustrations, or visual clutter.

All UI text should use natural Bahasa Indonesia.

---

## 8. Import and Export

Implement local data portability.

### Export

Allow users to:

- Export all decks and flashcards to JSON.
- Export flashcards to CSV.
- Save backup files using Android's file sharing or document picker capabilities.

### Import

Allow users to:

- Import JSON backup files.
- Import CSV flashcard files.
- Validate imported data.
- Detect malformed data.
- Avoid unintended duplicate records.
- Show import results.

The export format should include schema versioning.

Import and restore operations must be safe and transactional.

---

## 9. Notifications

Implement optional local notifications.

Features:

- Daily learning reminder.
- Custom reminder time.
- Enable or disable reminders.
- Schedule reminders locally.

Notifications must work without a backend.

Request notification permissions appropriately.

If permission is denied, the application must continue functioning normally.

---

## 10. Offline Requirements

This is a strict requirement.

The application must:

- Work without an internet connection.
- Store all learning data locally.
- Perform all calculations on-device.
- Provide all core functionality offline.
- Not require account creation.
- Not require network authentication.
- Not send user data to external services.

Do not add analytics SDKs, remote APIs, advertising SDKs, or unnecessary telemetry.

---

## 11. Free Edition Requirements

This is the initial free release.

All core features must be accessible without payment.

Do not implement:

- Subscription systems.
- Premium paywalls.
- Payment integration.
- Account systems.
- Cloud synchronization.

Keep the architecture extensible so that future paid features can be introduced without rewriting the application.

However, do not spend development time implementing a future monetization system.

---

## 12. Testing Requirements

Implement meaningful tests.

### Unit Tests

Test:

- SM-2 initial scheduling.
- Again evaluation.
- Hard evaluation.
- Good evaluation.
- Easy evaluation.
- Ease factor updates.
- Interval calculations.
- Date calculations.
- Review statistics.

### Database Tests

Test:

- Create deck.
- Update deck.
- Delete deck.
- Create flashcard.
- Update flashcard.
- Delete flashcard.
- Save review history.
- Persist scheduling changes.
- Import and export data.

### Application Tests

Verify:

- Navigation between tabs.
- Empty states.
- Review workflow.
- Data persistence after application restart.
- Light and dark themes.
- Offline functionality.

Never claim a test passes unless it has actually been executed.

---

## 13. Project Structure

Use a feature-based architecture.

A suggested structure:

```text
memorix/
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   └── (tabs)/
│       ├── _layout.tsx
│       ├── home.tsx
│       ├── library.tsx
│       ├── review.tsx
│       └── insights.tsx
│
├── src/
│   ├── components/
│   ├── features/
│   │   ├── decks/
│   │   ├── flashcards/
│   │   ├── review/
│   │   ├── insights/
│   │   └── settings/
│   │
│   ├── database/
│   │   ├── schema.ts
│   │   ├── client.ts
│   │   ├── migrations/
│   │   └── repositories/
│   │
│   ├── algorithms/
│   │   └── sm2.ts
│   │
│   ├── hooks/
│   ├── store/
│   ├── services/
│   ├── utils/
│   ├── constants/
│   └── types/
│
├── assets/
├── tests/
├── drizzle.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

You may improve this structure when justified, but maintain clear separation between presentation, business logic, database, and application services.

---

## 14. Development Workflow

Follow these phases.

### Phase 1: Project Setup

- Inspect the existing project directory.
- Check available tools and environment.
- Initialize Expo if necessary.
- Install dependencies.
- Configure TypeScript.
- Configure Expo Router.
- Verify the Android project can run.

### Phase 2: Database Foundation

- Create database schema.
- Configure Drizzle ORM.
- Implement migrations.
- Implement repositories.
- Test CRUD operations.

### Phase 3: Core Features

Implement:

- Deck management.
- Flashcard management.
- SM-2 scheduling.
- Review workflow.
- Review history.

### Phase 4: UI Development

Implement all four tabs.

Ensure every component is functional and connected to real database operations.

### Phase 5: Supporting Features

Implement:

- Insights.
- Notifications.
- Search.
- Import.
- Export.
- Theme settings.

### Phase 6: Testing and Optimization

- Run TypeScript checks.
- Run linting.
- Run unit tests.
- Fix runtime errors.
- Optimize unnecessary re-renders.
- Check database persistence.
- Verify offline behavior.

### Phase 7: Release Preparation

Prepare the application for Android release.

- Configure application name: Memorix.
- Configure Android package identifier using a unique reverse-domain identifier.
- Configure app version.
- Configure application icon and splash screen.
- Configure Android build.
- Generate an Android App Bundle (AAB).
- Document Google Play submission requirements.

Do not claim the application has been published to Google Play.

---

## 15. Development Rules

Follow these rules throughout the implementation:

1. Do not build a static prototype.
2. Do not use mock data as the application's permanent data source.
3. Do not leave core functionality as TODO comments.
4. Do not implement unnecessary features outside the defined scope.
5. Do not introduce a backend.
6. Do not duplicate business logic in multiple components.
7. Use TypeScript strictly.
8. Handle errors explicitly.
9. Keep components small and reusable.
10. Follow accessibility best practices.
11. Maintain consistent naming conventions.
12. Do not silently discard existing project files.
13. Verify dependency compatibility before installation.
14. Run tests after implementing each major feature.

When a technical decision is needed, choose the simplest reliable solution and document important decisions.

If something cannot be implemented due to an environment limitation, explain the limitation and continue with the remaining work.

---

## 16. Expected Deliverables

At completion, provide:

1. Complete React Native Expo application source code.
2. Functional SQLite database.
3. Working SM-2 implementation.
4. All four application tabs.
5. Working flashcard review workflow.
6. Local notification functionality.
7. Import and export functionality.
8. Light and dark themes.
9. Automated tests.
10. README with setup instructions.
11. Android build instructions.
12. List of implemented features.
13. List of known limitations.

The README must explain how to:

- Install dependencies.
- Run the application.
- Run tests.
- Generate Android builds.
- Create a release AAB.

---

## FINAL INSTRUCTION

Start by inspecting the project environment.

Then create a clear implementation plan and execute it phase by phase.

Do not stop after generating the implementation plan.

Build the actual application, verify each major feature, run the available tests, and fix errors before moving forward.

Prioritize a reliable, fully functional Memorix Free v1.0 over unnecessary complexity.

**The final result must be an actual working offline Android application, not just a collection of UI screens.**
