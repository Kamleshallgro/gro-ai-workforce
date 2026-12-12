# Setup Guide

## 1. Prerequisites
- Node.js 20.18+ (tested on 22) and npm
- A Supabase project (the free tier is enough for development)

## 2. Install
```bash
git clone <repo> && cd gro-ai-workforce
git checkout claude/clever-bohr-x8u6oz
npm install
```

## 3. Create the database
In the Supabase dashboard open **SQL Editor** and run each file from `supabase/migrations/` **in filename order** (0001 → 0005). With the Supabase CLI instead:
```bash
supabase link --project-ref <your-ref>
supabase db push
```

## 4. Configure authentication
In **Authentication → Providers**, keep Email enabled and **turn off "Allow new users to sign up"**. In **Authentication → URL Configuration**, set the Site URL (e.g. `http://localhost:3000`) and add `http://localhost:3000/auth/callback` as a redirect URL.

## 5. Environment
```bash
cp .env.example .env.local
```
Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from **Project Settings → API**. Do **not** put the service-role key in any `NEXT_PUBLIC_` variable. It isn't needed for this module.

## 6. Create the first Super Admin
1. **Authentication → Users → Invite user** (or Add user) with the founder's email.
2. After the user exists, run this in the SQL Editor:
```sql
update public.profiles set role = 'super_admin' where email = 'founder@example.com';
```
(The SQL editor runs without a user JWT, so the privilege guard permits this bootstrap.)
3. Further users: invite them, then change their role from **Settings → Users and roles**.

## 7. Run
```bash
npm run dev     # http://localhost:3000
```

## 8. Verify
```bash
npm run check          # typecheck, lint, unit tests, production build
npm run db:validate    # optional: needs local PostgreSQL server binaries
npm run test:e2e       # optional: needs Playwright + Chromium
```
Manual smoke test against the real project: sign in, add a clinic lead, confirm it appears on the dashboard and in Activity Logs, and sign out.

## Previewing on a phone (no public deployment)
- **Same Wi-Fi:** `npm run build && npm start -- -H 0.0.0.0`, then open `http://<your-computer-LAN-IP>:3000` on the phone. Add that URL to Supabase redirect URLs.
- **Private preview deployment:** a password-protected / team-only preview (e.g. Vercel preview with deployment protection) is possible but needs founder approval, since this module must not be deployed publicly.

## Troubleshooting
| Symptom | Fix |
| --- | --- |
| Every page shows "Setup required" | Env vars missing or still placeholders. Edit `.env.local` and restart. `NEXT_PUBLIC_*` values are read at build time, so rebuild after changing them. |
| "Access not provisioned" after sign-in | The profile is missing or inactive. Check that migration 0001 ran before the user was created, or insert the profile manually. |
| Writes fail with permission errors | The user is a Viewer. Promote them in Settings (Super Admin). |
