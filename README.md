# FINSI

FINSI is a lean portfolio-recording application built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase. It deliberately covers authentication, profiles, portfolios, and holdings only.

## Setup

1. Copy `.env.example` to `.env.local` and fill in the values from **Supabase Dashboard → Project Settings → API**.
2. Install dependencies with `npm install`.
3. Apply the migration with `supabase db push` (or `supabase db reset` for a local project).
4. Configure `http://localhost:3000/auth/callback` in **Authentication → URL Configuration** as a redirect URL, then run `npm run dev`.

The development-only asset catalog in `supabase/seed.sql` is loaded by `supabase db reset`; it is not part of the production migration.

## Architecture

`@supabase/ssr` browser and server clients maintain the auth session. `middleware.ts` refreshes auth cookies. Server components, the assets route handler, and Server Actions authoritatively verify the active user and portfolio ownership before every data mutation.

Enable email/password auth in Supabase (enabled by default) and configure an SMTP provider before production use.

## Deterministic analysis formulas

`lib/analytics` is a reusable, framework-independent module. It never uses AI or an LLM; callers supply each holding's current unit price, so the module does not fetch market data.

- **Holding value:** `quantity × unit price`; **total value** is the sum of all holding values.
- **Holding weight:** `holding value ÷ total value` (zero when total value is zero).
- **Sector and country exposure:** holdings are grouped by sector or country, then each group's value and weight are summed. Missing values are labeled `Uncategorized`.
- **Concentration score:** Herfindahl-Hirschman Index × 100: `100 × Σ(weight²)`. A single valued holding scores 100; lower scores indicate less concentration.
- **Diversification score:** calculate effective holdings as `1 ÷ Σ(weight²)`, then normalize relative to the number of valued holdings: `100 × (effective holdings - 1) ÷ (valued holdings - 1)`. It is 0 for fewer than two valued holdings and 100 when all valued holdings have equal weights.
- **Portfolio health score:** an equal-weight average of four 0–100 components: diversification score, inverse concentration score (`100 - concentration score`), sector spread (`100 × (1 - largest sector weight)`), and country spread (`100 × (1 - largest country weight)`). The score is 0 for an unvalued portfolio. Ratings are **Needs attention** (0–39.99), **Developing** (40–59.99), **Solid** (60–79.99), and **Strong** (80–100).
- **Insights:** fixed threshold rules inspect the largest holding (50% and 30%), sector/country exposure (60%), and diversification score (40% and 75% for five or more holdings). Their order and messages are deterministic.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Windows desktop app

FINSI Desktop wraps the unchanged Next.js application in Electron and runs the standalone Next server on a loopback-only local port. The desktop and web builds use the same Supabase project.

For local desktop development:

```bash
npm install
npm run desktop:dev
```

Build a Windows installer and portable app:

```bash
npm run desktop:icons
npm run desktop:installer
npm run desktop:portable
```

Artifacts are written to `dist/`. `desktop:installer` creates an NSIS installer and `desktop:portable` creates a portable `.exe`.

### Desktop environment

Keep secrets out of source control. Supabase browser values must be available at build time because Next.js embeds `NEXT_PUBLIC_*` values:

```text
NEXT_PUBLIC_SUPABASE_URL=<Supabase URL>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

Set those in the shell or CI environment before building. The desktop app can also use a separate runtime file at:

```text
%APPDATA%\FINSI\finsi.env
```

Use `KEY=value` entries in that file for runtime server configuration. Do not place private service-role keys in desktop builds or `NEXT_PUBLIC_*` variables.

### Updating from GitHub Releases

Electron can use GitHub Releases only when releases contain electron-builder metadata and the platform artifacts. `package.json` is configured with the GitHub provider.

For local publishing:

```bash
set GH_TOKEN=github_pat_or_token
npm run desktop:installer
npx electron-builder --win --publish always
```

`GH_TOKEN` is build/publish-time only and must not be added to application source or `.env` files. The default GitHub repository is `MrX16963/FINSI-Workspace`; change `build.publish.owner` and `build.publish.repo` if ownership changes.

Code signing is optional on a local build. For signed production releases, CI may configure `CSC_LINK` and `CSC_KEY_PASSWORD` as protected build secrets. If signing credentials are not configured, electron-builder produces unsigned Windows artifacts.

The app checks for updates after startup and exposes **Check for updates** plus **Restart and update** on the Profile page.
