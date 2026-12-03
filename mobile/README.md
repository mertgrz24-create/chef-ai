# Chef-AI mobile app

This is the Expo/React Native client for Chef-AI. For the product overview, architecture and screenshots, see the [root README](../README.md).

The app talks to the Chef-AI API over HTTPS through `EXPO_PUBLIC_API_URL` and never imports backend code. Only public values belong in `mobile/.env`; provider keys stay in the API environment.

## Run the app

From this directory:

```bash
cp .env.example .env
npm ci
npm run env:check
npm start
```

`npm start` opens the Expo dev server. The app uses native modules, so run it in a development build or simulator rather than Expo Go.

## Checks

These scripts match the `Mobile checks` CI workflow:

```bash
npm run lint
npm run typecheck
npm run test:ci
npm run test:security
```

## Where things are

The source is organized by feature area:

- `src/app/`: expo-router screens for auth, today, pantry, scan, cook, meal plan, shopping list, profile and premium
- `src/components/`: shared UI and release gates (consent, quotas, cooking mode)
- `src/lib/`: API client, auth session, billing, notifications and AI error recovery
- `locales/`: English and Turkish strings
- `tests/`: Jest component and unit tests, plus Node security tests
- `docs/`: local setup, native security and release readiness notes

Start with [`docs/LOCAL_DEVELOPMENT.md`](docs/LOCAL_DEVELOPMENT.md) for simulator, device and build details.
