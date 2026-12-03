<div align="center">

<img src="docs/media/hero.jpg" alt="Chef-AI recipe screen suggesting a spinach and chickpea skillet from five pantry items" width="360" />

# Chef-AI

**Cook with what you already have.** Chef-AI tracks your pantry, scans ingredients with the camera and turns them into recipes and weekly meal plans with AI.

[![Mobile checks](https://github.com/mertgrz24-create/chef-ai/actions/workflows/mobile.yml/badge.svg)](https://github.com/mertgrz24-create/chef-ai/actions/workflows/mobile.yml)
[![Backend checks](https://github.com/mertgrz24-create/chef-ai/actions/workflows/backend.yml/badge.svg)](https://github.com/mertgrz24-create/chef-ai/actions/workflows/backend.yml)
[![Secrets checks](https://github.com/mertgrz24-create/chef-ai/actions/workflows/secrets.yml/badge.svg)](https://github.com/mertgrz24-create/chef-ai/actions/workflows/secrets.yml)

![Expo 58](https://img.shields.io/badge/Expo-58-000020?logo=expo)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)

</div>

Chef-AI is a full-stack mobile app I designed and built on my own: an Expo/React Native client, a Next.js API that keeps every AI and database secret server-side, and a Supabase Postgres schema with row-level security. The app runs in English and Turkish, and it's in private staging while store release work continues.

## What the app does

The app covers the loop from “what’s in my kitchen” to “what’s for dinner”:

- **Pantry**: add items by hand or from a photo, track quantities and expiry dates, and get a push notification before something goes off
- **Ingredient scan**: take or pick a photo, and Gemini vision returns the ingredients it can see so you confirm them into the pantry
- **Recipes from your pantry**: generate a recipe from selected ingredients, adjust it with a free-text request such as “make it vegetarian”, save it and revisit your history
- **Weekly meal plan**: generate a seven-day plan and regenerate a single day or meal without losing the rest
- **Cooking mode**: step-by-step screen that keeps the display awake, with built-in kitchen timers
- **Shopping list**: missing recipe ingredients go onto a list that syncs through the API
- **Premium**: monthly subscription through RevenueCat, with server-side entitlement checks and higher AI limits
- **Privacy controls**: explicit AI consent, in-app account deletion and content reporting

<!--
Screenshots: add 4–6 real device captures to docs/media/ and uncomment this table.

| Pantry | Scan | Recipe | Meal plan |
|---|---|---|---|
| <img src="docs/media/pantry.png" width="200" /> | <img src="docs/media/scan.png" width="200" /> | <img src="docs/media/recipe.png" width="200" /> | <img src="docs/media/meal-plan.png" width="200" /> |
-->

## Architecture

The mobile app and the API live in one repository but build, install and deploy separately. The app never imports backend code: it calls the API over HTTPS, and provider keys exist only in the API environment.

```mermaid
flowchart LR
  subgraph Device
    App["Expo / React Native app<br/>expo-router · NativeWind · i18n"]
  end
  subgraph Vercel
    API["Next.js API<br/>auth · quotas · validation"]
  end
  App -- "HTTPS + Supabase JWT" --> API
  App -- "Auth session" --> Auth["Supabase Auth"]
  API --> DB[("Supabase Postgres<br/>row-level security")]
  API --> Gemini["Google Gemini<br/>recipes · plans · vision"]
  API --> RC["RevenueCat<br/>webhooks · entitlements"]
  API --> Push["Expo Push"]
  App -. "crash reports" .-> Sentry["Sentry"]
```

| Layer | Stack |
|---|---|
| Mobile | Expo 58, React Native 0.88, expo-router, NativeWind, Reanimated, i18n-js, Zod, Sentry, RevenueCat SDK |
| API | Next.js 16 route handlers on Vercel, Supabase SSR client, Google Generative AI SDK |
| Data | Supabase Postgres with versioned SQL migrations, RLS policies and Postgres-level tests |
| CI | GitHub Actions: lint, type check, Jest, security tests, dependency audit, Gitleaks |

## Engineering highlights

A few decisions I'd point a reviewer to:

- **No secrets on the device**: Gemini, Supabase service role and RevenueCat secret keys exist only in the API environment. The mobile bundle only gets public values, and CI fails if a template or tracked file contains a credential.
- **Durable, idempotent AI jobs**: each AI request reserves an operation, is replay-safe through an idempotency key and writes app data only after a valid generation. A Postgres-backed daily cap limits spend even when clients retry. See [`AI_OPERATIONS.md`](backend/lib/mobile/AI_OPERATIONS.md).
- **Bounded provider recovery**: one retry on a definite HTTP 503 inside a shared 110s budget, no retries on timeouts, 429s or invalid output, and fixed error codes the app maps to user-facing messages.
- **Structured AI output**: generators request JSON output and the API validates it before anything is stored or returned.
- **Row-level security**: the versioned migrations enable RLS policies on 14 tables, including AI jobs, memberships and shopping items, and SQL tests cover concurrency, pantry revisions and the daily cap.
- **Billing you can't spoof from the client**: premium status comes from verified RevenueCat webhooks stored server-side, not from the app.
- **Privacy by default**: AI features stay locked until the user consents, and users can delete their account from inside the app.
- **Supply-chain hygiene**: pinned GitHub Actions, hash-checked dependency patches and recorded Snyk/npm audit evidence in [`mobile/security`](mobile/security) and [`backend/security`](backend/security).

## Repository layout

```text
chef-ai/
├── mobile/              Expo app (expo-router screens in src/app)
│   ├── src/             screens, components, API client, release gates
│   ├── locales/         en.json, tr.json
│   ├── tests/           Jest and Node security tests
│   └── docs/            local setup, release readiness, native security
├── backend/             Next.js API
│   ├── app/api/         route handlers (pantry, recipes, vision, meal-plan, billing, push…)
│   ├── lib/ai/          Gemini integration and transient-error recovery
│   ├── lib/mobile/      quotas, validation, RevenueCat, AI job lifecycle
│   └── supabase/        SQL migrations and email templates
├── scripts/             repo-wide checks (environment templates, dependency verification)
└── .github/workflows/   mobile, backend, secrets and native Android CI
```

## Run it locally

You need Node.js 22, a Supabase project and a Gemini API key. Each app has its own `package.json`; there's no root workspace.

Start the API from `backend/`:

```bash
cp .env.example .env.local   # fill in Supabase, Gemini and optional RevenueCat values
npm ci
npm run env:check
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Then start the app from `mobile/`, pointing `EXPO_PUBLIC_API_URL` at the API:

```bash
cp .env.example .env         # public values only
npm ci
npm run env:check
npm start
```

Each package runs its own checks with `npm run lint`, `npm run typecheck` and the test scripts in its `package.json`. Detailed setup, including the iOS simulator and Android builds, is in [`mobile/docs/LOCAL_DEVELOPMENT.md`](mobile/docs/LOCAL_DEVELOPMENT.md) and [`backend/README.md`](backend/README.md).

## Status

Chef-AI runs on a hosted staging environment with test builds. Store release waits on a 20-item checklist that includes native device acceptance, a user beta, store and legal inputs and the production database rollout. Progress is tracked in [`mobile/docs/RELEASE_READINESS.md`](mobile/docs/RELEASE_READINESS.md).

## About this project

I built Chef-AI end to end: product idea, UI, mobile app, API, database schema, CI and the security review process. I used AI coding assistants throughout and kept their working rules in [`AGENTS.md`](AGENTS.md) so every change follows the same boundaries.

The marketing site lives in a separate repository.

<details>
<summary>Türkçe özet</summary>

Chef-AI; kilerdeki malzemeleri takip eden, kamerayla malzeme tanıyan ve yapay zekâ ile tarif ve haftalık yemek planı üreten bir mobil uygulamadır. Mobil istemci (Expo/React Native) ve API (Next.js) aynı repoda ama ayrı paketler olarak çalışır; sunucu anahtarları yalnız `backend/.env.local` ve hosting ortamında bulunur. Yerel geliştirme için [`mobile/docs/LOCAL_DEVELOPMENT.md`](mobile/docs/LOCAL_DEVELOPMENT.md), mimari ve taşıma geçmişi için [`backend/docs/MONOREPO.md`](backend/docs/MONOREPO.md), kronolojik geliştirme günlüğü için [`PROGRESS.md`](PROGRESS.md) dosyasına bakın.

</details>
