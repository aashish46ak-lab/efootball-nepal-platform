# eFootball Nepal — Tournament Registration & Form Management Platform

Next.js 15 (App Router) + **Neon Postgres** + **Vercel Blob** (file uploads) + PWA + Vercel.

## 1. Neon Database Setup

1. Create a project at [Neon](https://neon.tech).
2. Open the **SQL Editor**.
3. Paste and run the full contents of `supabase/migrations/001_efootball_nepal.sql`.
4. Copy the **pooled** connection string → use as `DATABASE_URL`.

## 2. Vercel Blob (logo / banners / QR / screenshots)

1. In Vercel → **Storage** → create a **Blob** store.
2. Copy `BLOB_READ_WRITE_TOKEN` into Environment Variables.

Without this token, logo/banner/QR upload will return a clear error instead of silently failing.

## 3. Environment Variables (Vercel)

| Name | Required | Notes |
|------|----------|--------|
| `DATABASE_URL` | Yes | Neon pooled connection string |
| `BLOB_READ_WRITE_TOKEN` | Yes (for uploads) | From Vercel Blob |
| `ADMIN_SESSION_SECRET` | Yes | Random 32+ char string |
| `ADMIN_EMAIL` | Optional | Default in code |
| `ADMIN_PASSWORD` | Optional | Default in code |

Remove any old `NEXT_PUBLIC_SUPABASE_*` / `SUPABASE_SERVICE_ROLE_KEY` vars.

## 4. Deploy

Push to GitHub → import on Vercel → set env vars → Deploy.

Logo upload: Admin → **Logo & Socials** → Upload New Logo → **Save**.
