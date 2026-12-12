# GRO AI WORKFORCE

AI workforce and business automation platform for **GRO AYURVEDA** (https://groayurveda.com).

This branch contains **Module 07A — the platform foundation**: authentication and roles, the database schema with Row Level Security, the AI workforce registry (all agents disabled), the lead databases, the super admin dashboard, and the settings foundation.

> No AI agent runs, no automated lead discovery happens, and no WhatsApp/email is sent from this module. See `PROJECT_STATUS.md`.

## Stack

Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui-style components (Radix) · Lucide · Supabase (Postgres + Auth) · Zod · Recharts · ESLint · Vitest · Playwright (UI validation)

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL and anon key
npm run dev                  # http://localhost:3000
```

Without Supabase credentials the app shows a **Setup required** screen. It never bypasses authentication. Full instructions: [`SETUP_GUIDE.md`](SETUP_GUIDE.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run lint` | ESLint (next/core-web-vitals + typescript) |
| `npm test` | Vitest unit and component tests |
| `npm run db:validate` | Applies migrations to a throwaway local PostgreSQL and runs the RLS tests (needs PostgreSQL server binaries) |
| `npm run test:e2e` | Browser UI validation at 360/390/768/1440 px against a test-only Supabase mock (needs Playwright + Chromium) |
| `npm run check` | typecheck + lint + test + build |

## Documentation

- [`PROJECT_STATUS.md`](PROJECT_STATUS.md): what works, what doesn't, and the limitations
- [`ARCHITECTURE.md`](ARCHITECTURE.md): structure and request flow
- [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md): tables, constraints and RLS
- [`SECURITY.md`](SECURITY.md): the security model
- [`SETUP_GUIDE.md`](SETUP_GUIDE.md): Supabase setup and the first super admin
- [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md): Module 07B onward
- [`CLAUDE.md`](CLAUDE.md): rules for AI-assisted development in this repository
