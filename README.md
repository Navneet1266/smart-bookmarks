# Smart Bookmarks

A private, real-time bookmark manager built with **Next.js 15** (App Router), **Supabase** (Auth · Database · Realtime), and **Tailwind CSS**.

**Live URL:** https://smart-bookmarks-gold.vercel.app
**Repo:** https://github.com/Navneet1266/smart-bookmarks

---

## Features

- **Google OAuth only** — no email/password, sign-in with Google in one click
- **Private bookmarks** — Row Level Security ensures users can only read/write their own data
- **Real-time sync** — Supabase Realtime pushes INSERT/DELETE events; open two tabs and changes appear instantly in both
- **Optimistic UI** — bookmarks appear/disappear immediately; realtime deduplicates to avoid flickering
- **Favicon previews** — Google's favicon service auto-fetches site icons

---

## Tech Stack

| Layer     | Technology                      |
|-----------|---------------------------------|
| Framework | Next.js 15 (App Router)         |
| Auth      | Supabase Auth + Google OAuth    |
| Database  | Supabase PostgreSQL + RLS       |
| Realtime  | Supabase Realtime (websockets)  |
| Styling   | Tailwind CSS v4                 |
| Hosting   | Vercel                          |

---

## Local Setup

### 1. Clone & install

```bash
git clone <your-repo-url>
cd smart-bookmarks
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New project
2. In **SQL Editor**, paste and run the contents of `supabase/schema.sql`
3. In **Authentication → Providers**, enable **Google** and add your Google OAuth credentials
   _(Create credentials at [console.cloud.google.com](https://console.cloud.google.com) → APIs & Services → Credentials → OAuth 2.0 Client ID)_
4. In **Database → Replication** (or **Realtime** tab), enable the `bookmarks` table

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deployment (Vercel)

1. Push the repo to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Add the two env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in Vercel → Settings → Environment Variables
4. In Supabase → Authentication → URL Configuration, add:
   - **Site URL**: `https://your-vercel-app.vercel.app`
   - **Redirect URLs**: `https://your-vercel-app.vercel.app/auth/callback`
5. In your Google Cloud Console OAuth client, add the Vercel domain to **Authorized redirect URIs**

---

## Project Structure

```
app/
  page.tsx                  → redirects to /login or /dashboard
  login/page.tsx            → Google sign-in page
  dashboard/page.tsx        → server-renders initial bookmarks
  auth/callback/route.ts    → OAuth code → session exchange
components/
  BookmarkDashboard.tsx     → client component; manages state + realtime
  AddBookmarkForm.tsx       → controlled form with validation
  BookmarkCard.tsx          → individual bookmark with delete button
  GoogleSignInButton.tsx    → triggers Supabase Google OAuth flow
lib/supabase/
  client.ts                 → browser Supabase client
  server.ts                 → server Supabase client (SSR)
middleware.ts               → protects /dashboard, refreshes auth tokens
supabase/schema.sql         → table + RLS policies + realtime publication
```

---

## Problems Encountered & Solutions

### 1. Supabase SSR cookie handling in Next.js 15
**Problem:** The old `@supabase/auth-helpers-nextjs` package is deprecated and doesn't work correctly with Next.js App Router and the new async `cookies()` API.
**Solution:** Switched to `@supabase/ssr` which provides `createBrowserClient` and `createServerClient`. The middleware pattern from their official docs correctly refreshes tokens on every request so the session never silently expires.

### 2. Real-time deduplication
**Problem:** After adding a bookmark, the optimistic update and the Realtime INSERT event both fired, creating a visible duplicate.
**Solution:** In the realtime `INSERT` handler, check whether the new row's `id` already exists in local state before prepending it. This makes the UI feel instant (optimistic) while remaining correct when the realtime event arrives.

### 3. Google OAuth redirect URI mismatch
**Problem:** After deploying to Vercel, Google OAuth returned a `redirect_uri_mismatch` error because the production URL wasn't whitelisted.
**Solution:** Added `https://<project>.vercel.app/auth/callback` to both the Google Cloud Console OAuth client's **Authorized redirect URIs** and Supabase's **Redirect URLs** allow-list.

### 4. Row Level Security + Realtime
**Problem:** Supabase Realtime by default broadcasts to all connected clients for a table; enabling RLS alone doesn't filter realtime events.
**Solution:** Used a client-side `filter: \`user_id=eq.${user.id}\`` on the channel subscription so each client only receives their own rows, and RLS on the database side provides the authoritative security boundary.

### 5. `next/image` vs. favicon `<img>`
**Problem:** Using `next/image` for external favicon URLs (Google's `favicon` service) requires adding their domain to `next.config.ts`, which is fragile.
**Solution:** Used a plain `<img>` tag for favicons (with an `onError` handler to hide broken images) since they are decorative and not layout-critical.
