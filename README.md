<div align="center">

# 🪴 PlantMate

**Your pocket botanist.** Identify houseplants from a photo, get AI health diagnoses,
and never miss a watering again — with reminders that fire right on your phone.

[![Expo SDK 54](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## ✨ Features

- 📸 **Snap & identify** — point your camera at a plant and Plant.id returns the species, family, and care profile.
- 🩺 **AI health checks** — a photo of a struggling plant gets a Google Gemini vision diagnosis: a 1–10 health score, detected issues (overwatering, pests, nutrient deficiency…), and concrete next steps.
- 💧 **Smart care schedule** — per-plant watering / fertilizing / repotting cadence, auto-filled from the species and fully editable.
- 🔔 **On-device reminders** — local notifications fire even when the app is closed and your laptop is off. No server required.
- 📖 **Care history** — log every watering, fertilizing, pruning, and treatment with optional notes and photos.
- ✅ **Reminders inbox** — swipe to complete (auto-logs the care action) or snooze.
- 🔐 **Multi-user & secure** — email/password auth with Supabase Row Level Security, so every user only ever sees their own plants.

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Framework | [Expo](https://expo.dev/) (React Native, SDK 54) + [Expo Router](https://docs.expo.dev/router/introduction/) |
| Language | TypeScript |
| Styling | [NativeWind](https://www.nativewind.dev/) (Tailwind CSS for RN) |
| State | [Zustand](https://github.com/pmndrs/zustand) |
| Auth / DB / Storage | [Supabase](https://supabase.com/) (Postgres + RLS + Storage) |
| Plant identification | [Plant.id](https://www.kindwise.com/plant-id) REST API |
| AI health checks | [Google Gemini](https://ai.google.dev/) (`gemini-3.5-flash`, vision) |
| Reminders | [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) (local scheduling) |
| Fonts | DM Sans + Playfair Display via `@expo-google-fonts` |

## 📱 Screenshots

> _Add a few screenshots or a screen recording here once you've run it — e.g. dashboard, add-plant wizard, and a health-check result._

| Dashboard | Add Plant | Health Check |
|---|---|---|
| _coming soon_ | _coming soon_ | _coming soon_ |

## 🗂️ Project structure

```
app/                      Expo Router screens (file-based routing)
  (auth)/                 login + signup (email & password)
  (tabs)/                 dashboard · add-plant wizard · reminders · profile
  plant/[id]...           detail (Overview / Care History / Health), care-log, health-check
components/               reusable UI (PlantCard, HealthRing, PhotoPicker, CareStatusBadge…)
hooks/                    data hooks (usePlants, useCareLogs, useHealthChecks, useReminders)
lib/                      supabase · plantId · gemini · notifications · storage · dates · reminders
stores/                   Zustand stores (auth, plants)
constants/                palette, default care frequencies, action/label maps
types/                    DB + API TypeScript types
supabase/schema.sql       database tables, RLS policies, storage bucket + signup trigger
```

## 🚀 Getting started

### Prerequisites
- Node.js 20+ and npm
- A free [Supabase](https://supabase.com/) project
- API keys: [Plant.id (Kindwise)](https://admin.kindwise.com) and [Google Gemini](https://aistudio.google.com/apikey)
- The **Expo Go** app on your phone (for development)

### 1. Install

```bash
git clone https://github.com/<your-username>/plantmate.git
cd plantmate
npm install   # an .npmrc with legacy-peer-deps=true is included
```

### 2. Set up the database

In the Supabase **SQL Editor**, run the contents of [`supabase/schema.sql`](supabase/schema.sql).
It creates the `profiles`, `plants`, `care_logs`, `health_checks`, and `reminders` tables with
Row Level Security, the public `plant-photos` storage bucket, and a trigger that auto-creates a
profile row for every new user.

### 3. Configure environment

Copy `.env.example` to `.env` and fill in your keys:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
EXPO_PUBLIC_PLANT_ID_API_KEY=...     # https://admin.kindwise.com
EXPO_PUBLIC_GEMINI_API_KEY=...       # https://aistudio.google.com/apikey
```

> ⚠️ `.env` is git-ignored and must never be committed. The `EXPO_PUBLIC_*` keys are bundled
> into the client (fine for a personal/portfolio app). For production, proxy the Plant.id and
> Gemini calls through a Supabase Edge Function so the keys aren't shipped to devices.

### 4. Run

```bash
npm start          # then scan the QR with Expo Go (use --tunnel if QR won't connect)
```

> 💡 Notifications need a **physical device** (they don't fire in the iOS Simulator).

## 📡 Run it without a dev server (EAS Update)

You can publish the app to Expo's cloud and open it in Expo Go from a saved link — **no
`npm start`, no laptop running.** Local reminders keep firing on schedule.

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest update:configure
npx eas-cli@latest update --branch preview --message "v1"
```

Open the published update's **Preview** QR (from the EAS dashboard) in Expo Go. To ship a
change later, just re-run the `update` command and reopen the app.

## 🔍 How it works

- **Add a plant** → photo is uploaded to Supabase Storage and sent (base64) to Plant.id →
  pick a match → tweak the auto-filled care schedule → saved. Initial water/fertilize/repot
  reminders are scheduled as local notifications and `reminders` rows.
- **Care logging** → quick-action buttons (or the full log screen) write to `care_logs`, bump
  the plant's `last_*_at`, recompute `health_status`, and reschedule the matching reminder.
- **Health check** → photo uploaded for the record and sent inline to Gemini vision → parsed
  JSON (score, issues, diagnosis, recommendations) saved to `health_checks` and reflected in
  the plant's status.
- **Reminders** → swipe right to complete (auto-logs the care action and reschedules), swipe
  left to snooze.

## 📜 Scripts

```bash
npm start          # Expo dev server
npm run ios        # open in iOS simulator (macOS only)
npm run android    # open in Android emulator
npm run typecheck  # tsc --noEmit
```

## 🛠️ Notable engineering details

- **Row Level Security** on every table — multi-user data isolation enforced in Postgres.
- **Server-free reminders** — all scheduling is on-device via `expo-notifications`, so the app
  needs no backend cron or push server.
- **Resilient profiles** — a Postgres `handle_new_user` trigger plus a client-side `ensureProfile`
  guarantee the `plants.user_id → profiles.id` foreign key is always satisfiable.
- **Typed end-to-end** — TypeScript types mirror the database schema in [`types/`](types/index.ts).

## 📄 License

[MIT](LICENSE)

---

<div align="center">
Built with 🌱 and Expo.
</div>
