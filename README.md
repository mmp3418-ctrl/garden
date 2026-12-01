# Garden City LLC.

Corporate website for **Garden City LLC.** — Tourism Investment Cooperation.

## Features

- Dark / Light theme with localStorage persistence
- Arabic (RTL) / English (LTR) bilingual UI
- Glassmorphism design, mobile-first navigation drawer
- Investments & categories grid
- Validated contact form, management cards, Google Maps embed

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Supabase

Admin connects exclusively to:

- URL: `https://uohojwxeiadqdauycfio.supabase.co`
- Publishable key: embedded in `src/lib/supabase.ts` (+ `.env` / `.env.production`)

1. Open the Supabase SQL Editor for that project and run `supabase_schema.sql` once (tables, RLS, `images` bucket, gallery sync trigger).
2. Uploads go to the public Storage bucket **`images`** (`logos/`, `hero/`, `gallery/`, …) with `upsert: true`.

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · Lucide · Supabase
