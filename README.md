# eFootball Nepal — Tournament Registration & Form Management Platform

A single-organization tournament registration and roster management platform built with **Next.js 15 (App Router)**, **Supabase (PostgreSQL + Storage)**, **PWA Support**, and **Vercel**.

## 1. Supabase Database Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Copy and paste the entire contents of `supabase/migrations/001_efootball_nepal.sql` and click **Run**.
   - Creates `site_settings`, `tournament_forms`, and `tournament_participants`.
   - Enforces **1 registration per IP address per form** (`UNIQUE (form_id, submitter_ip)`) via the atomic `register_player_with_ip` RPC.
   - Creates the public `efootball-assets` storage bucket for banners, payment QR codes, custom logos, and player proofs.

## 2. GitHub & Vercel Deployment

1. Push this entire folder to a new GitHub repository.
2. Import the repository into [Vercel](https://vercel.com).
3. Add the following Environment Variables in Vercel (from Supabase **Project Settings -> API**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_SESSION_SECRET` (any random 32+ character secret string)
4. Click **Deploy**.
