# Laiba Zaib, Farwa Qasim (sp23-bse-057, sp23-bse-063)
# Study Circle – Study Group Finder Platform

A React + Supabase implementation of the competition brief. This repo contains a client-only app that uses Supabase for authentication and database.
Study Circle is a web-based platform that helps students create, discover, and join study groups for different courses.  
It enables collaboration, group sessions, and schedule matching to improve academic success.

## Quick start

1. Create a `.env` file (copy `.env.example`) and set your Supabase URL and anon key.
2. Install deps and run:

```bash
npm i
npm run dev
```

The app runs on http://localhost:5173

## Environment

- `VITE_SUPABASE_URL` – your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` – anon key

If env vars are absent, the app falls back to the provided project URL/key (for convenience during judging).

## Supabase schema

Run `supabase/schema.sql` contents in the SQL editor of your Supabase project. It creates tables, views, and recommended policies.

## Features (MVP)

- Email/password auth and profile editing
- Browse groups, search by name
- Create public/private groups with capacity 3–10
- Memberships: join public, request/approve private, leave
- Sessions per group + RSVP (attending/maybe/cannot)
- Dashboard with my groups and sessions this week

## Scripts

- `npm run dev` – start Vite dev server
- `npm run build` – type-check and build for production
- `npm run preview` – preview build

## Notes

- Client-side checks are implemented; for production, enforce capacity and membership rules with Supabase RLS policies and database constraints (see SQL).
- Keep your anon key public; keep service role key private (not used here).

## Credentials (example after seeding)

- alice@example.com / Passw0rd!
- bob@example.com / Passw0rd!
- charlie@example.com / Passw0rd!



