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

## Supabase Storage

Uploads use the public Storage bucket **`images`** (paths: `logos/`, `hero/`, `gallery/`).

1. Copy `.env.example` → `.env` and set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
2. Run `supabase_schema.sql` in the Supabase SQL Editor (creates the `images` bucket + policies), **or** create a public bucket named `images` in Storage.

Legacy `media` public URLs still render and can be deleted; new uploads prefer `images`.

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · Lucide · Supabase
