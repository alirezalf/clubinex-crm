# AI Agent Instructions & Troubleshooting Guide

This file contains project-specific knowledge, architecture summaries, and troubleshooting steps. The AI assistant automatically reads this file upon starting a session to maintain context.

## 📌 Project Summary (Clubinex)

**Clubinex** is a comprehensive, full-stack Customer Relationship Management (CRM) and Customer Club platform designed for the Persian market.

- **Tech Stack**: React, Vite, Tailwind CSS, shadcn/ui, Convex (Real-time Backend & Database).
- **Core Modules**:
  - `Public`: Landing pages, pricing, onboarding guides, payment callbacks.
  - `Admin`: Global settings, user management, support queue, system appearance.
  - `CRM`: Pipelines, leads, accounts, contacts, campaigns, quotes, templates, and reports.
  - `Customer`: Client-facing dashboard, tickets, chat, community, checkout, and inbox.

## 🔐 Environment Variables

The following environment variables are utilized in this project. When migrating to a new environment, they must be provisioned via the platform's settings (refer to `.env.example`):

- **Database & Auth**: `VITE_CONVEX_URL` (Convex client URL), `JWT_PRIVATE_KEY` (Custom authentication).
- **Email (Resend)**: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`.
- **SMS (Kavenegar)**: `KAVENEGAR_API_KEY`, `KAVENEGAR_SENDER`.
- **Payment Gateway (ZarinPal)**: `ZARINPAL_MERCHANT_ID`.
- **VoIP/Phone (Twilio)**: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`.

## 🏗 Architecture Notes

- The application routing is handled via `src/main.tsx` wrapping the `<AppShell>` layout component.
- There is no central `App.tsx` file; this was intentionally removed during refactoring. Do not attempt to recreate it.
- The UI heavily relies on Tailwind utility classes and customized `shadcn/ui` components located in `src/components/ui/`.
- All icons must be imported from `lucide-react`.

## 🛠 Convex Local Backend Troubleshooting

If the application experiences `ECONNREFUSED 127.0.0.1:3210` errors or the Convex local backend fails to start:

1. **Root Cause**: The local SQLite database (`.convex/local/default/convex_local_backend.sqlite3`) has likely become corrupted (`database disk image is malformed: Error code 11`).
2. **Resolution**:
   - **DO NOT** modify `package.json` scripts or attempt to manually pass `--instance-secret` to the convex binary.
   - Run the command `rm -rf .convex/local/default/*` to delete the corrupted database state.
   - Use the `restart_dev_server` tool. Convex will automatically regenerate a fresh, uncorrupted local database.
   - **IMPORTANT**: Wiping the local database ALSO wipes the local Convex environment variables. You MUST re-run `npx convex env set JWT_PRIVATE_KEY <your_key>` after doing this.

## 🔑 Convex Auth Troubleshooting

If you encounter **`Missing environment variable JWT_PRIVATE_KEY`** during login/authentication:

1. **Root Cause**: The `@convex-dev/auth` library requires a signing key for session tokens which is missing.
2. **Resolution**:
   - **DO NOT** use `openssl rand -base64 32` to generate it. The newer `@convex-dev/auth` requires a valid RS256 PKCS#8 key.
   - Run `npx @convex-dev/auth` in the terminal and follow the prompts. It will automatically generate and set `JWT_PRIVATE_KEY` and `JWKS` in your Convex deployment.
   - Add it to `.env.local` as `JWT_PRIVATE_KEY="-----BEGIN PRIVATE KEY...-----"` if needed, but running the CLI tool usually configures the environment.

If users encounter **"درخواست‌های زیادی ارسال کردید؛ کمی بعد دوباره تلاش کنید."** (Too many requests; please try again later) during password sign-in:

1. **Root Cause**: Convex Auth has built-in rate limiting for password attempts (default 10 per hour), which can easily trigger during local testing when auth is misconfigured or failing.
2. **Resolution**: The `maxFailedAttempsPerHour` has been increased to `1000` in `src/convex/auth.ts` to bypass this for development. If it happens in production, check the rate limiting settings in `auth.ts`.
