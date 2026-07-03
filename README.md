# SnapCal — AI Photo Food Tracker

Snap a photo of your food → AI estimates calories & macros → daily tracking
against calories burned (Apple Health on iOS, Health Connect on Android).
Garmin-style, metric-dense, dark UI. Built with Expo (React Native) so it's
developed entirely on Windows; iOS builds compile in the cloud via EAS.

## Tech stack

- **Expo SDK 57** + React Native, TypeScript (strict), **Expo Router** (file-based)
- **Zustand** for state, **expo-sqlite + Drizzle ORM** for local storage
- **expo-camera / expo-image-picker / expo-image-manipulator** for capture
- **react-native-svg** for the ring gauge, bar chart, and sparkline
- **Anthropic Claude (Haiku)** vision for food analysis, behind a swappable
  `FoodAnalysisService` interface
- Health: `@kingstinct/react-native-healthkit` (iOS) + `react-native-health-connect`
  (Android), behind one `HealthService` interface

## Project layout

```
src/
├── app/            # Expo Router screens (index, summary, track, manual-entry, settings, dishes, onboarding)
├── components/     # RingGauge, MetricCard, MacroBar, MealRow, ReviewCard, DishChipRow, charts, ui primitives
├── db/             # Drizzle schema, client, queries, dish presets
├── services/
│   ├── ai/         # FoodAnalysisService interface + Claude implementation
│   ├── health/     # HealthService interface + HealthKit / Health Connect impls
│   └── image.ts    # resize / compress / persist
├── store/          # Zustand store + derived selectors
├── theme/          # Garmin design tokens
├── types.ts        # shared domain types
└── utils/          # date, format, meal-type, on/off-track logic, id
drizzle/            # generated SQL migrations (checked in)
```

## Setup

```bash
cp .env.example .env      # then paste your key from https://console.anthropic.com/
npm install
```

`.env` holds `EXPO_PUBLIC_ANTHROPIC_API_KEY`. This is embedded in the bundle —
fine for personal / TestFlight use. **Before a public store launch, move AI
calls behind a proxy** (e.g. a Cloudflare Worker) that holds the key
server-side; only the `services/ai` folder changes.

## Running

The AI + camera + local-DB parts run in **Expo Go** and the web preview:

```bash
npm start        # then press "a" (Android), "i" (iOS), or "w" (web)
```

### Health data needs a development build (not Expo Go)

The HealthKit / Health Connect modules are native, so they only work in a dev
build. Without one, the app gracefully falls back to a manual daily target.

```bash
npm i -g eas-cli
eas login
eas build --profile development --platform android   # or ios (cloud Mac, no local Mac needed)
```

Install the resulting build on your phone, then `npm start` and all JS/TS
changes hot-reload over Wi-Fi. Rebuild only when native config changes.

Android dev builds can also be produced locally on Windows with Android Studio
installed: `npx expo run:android`.

## Database migrations

Schema lives in `src/db/schema.ts`. After changing it, regenerate migrations:

```bash
npx drizzle-kit generate
```

Migrations in `drizzle/` are applied automatically on app launch.

## Notes

- Dark mode only for v1.
- Calorie estimates are approximate and not medical advice.
- v1 non-goals: barcode scanning, food search, social, watch apps, widgets,
  reminders, weight tracking, cloud sync.
