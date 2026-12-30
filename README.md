# 🏋️‍♂️ Gymbot AI — Cross-Device Personal Fitness Vault & AI Coach

[![Next.js](https://img.shields.io/badge/Next.js-15.1-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Neon Postgres](https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=black)](https://neon.tech/)
[![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

> **Live App:** [gym-bot-beta-livid.vercel.app](https://gym-bot-beta-livid.vercel.app)

> **100% free, cross-device AI fitness coach and personal progress tracker built with Next.js 15, Neon Serverless PostgreSQL, and Google Gemini API.**

---

## ✨ Features

- 🔐 **Person-Based Cross-Device Login** — Register with **Phone Number** (+ optional unique **Username**) and **Birthdate PIN** (which also auto-calculates your Age). Sign in from any device using Phone Number or Username + Birthdate.
- 🔒 **Private User Isolation** — Server-signed `httpOnly` HMAC session cookies (`scryptSync` PIN hashing + user-scoped API queries) ensure every user can only access and modify their own data.
- 🧮 **Automated Biometric & Metabolic Engine**:
  - **BMI** + healthy weight range
  - **Body Fat %** (U.S. Navy circumference formula when Neck/Waist/Hip are provided, with automatic Deurenberg formula fallback) + **Lean Mass / Fat Mass**
  - **BMR** (Mifflin-St Jeor equation) & **TDEE** (maintenance calories)
  - **Target Daily Calories & Macro Split** (Protein, Carbs, Fats) + **Water Target**
- 📈 **Private Progress Report** — Log timestamped check-ins over time, view Weight / Body Fat % / BMI / Calorie trend charts, export **CSV**, or **Print / Save PDF**.
- 🤖 **Context-Aware Gemini AI Coach** — Automatically injects your live biometrics, historical progress deltas, and multi-turn conversation history for personalized coaching.

---

## 🏗️ System Architecture

```text
app/page.tsx (Auth Gate + 4-Tab Shell)
 ├── components/AuthScreen.tsx       (Phone Registration + Phone/Username + Birthdate Sign-In)
 ├── components/FitnessDashboard.tsx (Live Biometrics + Quick Weight Check-In)
 ├── components/ProgressReport.tsx   (SVG Trend Charts + Check-In Log + CSV/PDF Export)
 └── components/EditProfileModal.tsx (Profile & Measurement Updates)
          │
          ▼  (httpOnly HMAC-SHA256 Session Cookie)
app/api/* (User-Scoped REST Controllers)
 ├── lib/validation.ts               (Phone, Username, Birthdate & Numeric Bounds)
 ├── lib/auth.ts                     (scryptSync PIN Hashing, Cookies, Rate Limiting)
 ├── lib/calculations.ts             (BMI, Body Fat %, BMR, TDEE, Macros, Progress Math)
 └── lib/repositories.ts             (User-Scoped SQL Queries via Neon Serverless)
          │
          ▼
Neon PostgreSQL (db/schema.sql: users, profiles, progress_logs, chat_messages)
```

---

## 🚀 Free Cloud Setup (Zero Credit Card Required)

### 1. Create a Free Neon Postgres Database
1. Sign into [console.neon.tech](https://console.neon.tech) with your GitHub account (Free plan, no card required).
2. Create a new project and open the **SQL Editor**.
3. Copy and run the contents of [`db/schema.sql`](db/schema.sql) to create `users`, `profiles`, `progress_logs`, and `chat_messages`.
4. Copy your project's **`DATABASE_URL`** connection string.

### 2. Configure Environment Variables (Vercel or `.env.local`)
See [`.env.example`](.env.example):
- `GEMINI_API_KEY` — Your free Google AI Studio key
- `DATABASE_URL` — Your Neon Postgres connection string
- `SESSION_SECRET` — Any random string with at least 16–32 characters

### 3. Local Development
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

## 👤 Author

Developed by **[Mohammad Zishan Alam](https://github.com/MohammadZishanAlam)**
