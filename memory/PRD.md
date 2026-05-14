# Sovereign Hive — Master Chief

## Problem statement
Full marketing landing page for sovereignhive.com.au + JWT-authenticated dashboard shell for Master Chief (local-first AI ops platform for security teams).

References:
- https://sovereignhive.com.au
- https://github.com/MXguru1/Master-Chief

## User choices
- Scope: Landing + JWT auth + dashboard shell
- LLM keys: BYO (UI persists to encrypted vault)
- Auth: JWT email/password (custom)
- Stripe: real Checkout (live products)
- Design: dark cyber-ops aesthetic of sovereignhive.com.au

## Stripe products (live)
- Solo $49/mo → `prod_UN6mk9qOhzxTp9`
- Tactical $149/mo → `prod_UN6nmt8CoalvtO`
- Command $499/mo → `prod_UN6ndqGwpK6ZCp`
- Strategic $1,999/mo → `prod_UN8ujV1t98RVtu`

## Implemented (2026-05-13 → 2026-05-14)
- **Auth**: register/login/logout/me/refresh · bcrypt · PyJWT · httpOnly Secure cookies · brute-force lockout · Mongo indexes · admin seed
- **Password reset**: `/forgot-password` + `/reset-password` UI · backend `send_password_reset_email` via **Resend** (httpx) — sends only when `RESEND_API_KEY` set, otherwise logs the token for dev
- **Landing**: Hero (terminal CLI), Executive Summary (4 sections + Live Telemetry Semaphore(1) ticker), Capabilities (10), Personas (6), Pricing (5 tiers with Stripe CTAs), FAQ, Footer + waitlist
- **Stripe**: subscription Checkout sessions, polling `/checkout/status/{id}`, optional webhook (signature gated on `STRIPE_WEBHOOK_SECRET`)
- **Tier propagation**: on `paid`, user's `subscription_tier` + `clearance` updated. `/auth/me` returns both. Frontend AuthContext refreshes on checkout success.
- **RBAC gating**: backend `require_tier()` dep on `/dashboard/incidents` (tactical+), `/dashboard/plugins` (command+), `/dashboard/workspaces` (strategic). Frontend sidebar lock icons + LockedPanel upgrade CTAs.
- **Encrypted vault**: `/api/vault/keys` POST/GET/DELETE. Fernet AES-128 + HMAC-SHA256. Only masked prefix returned. Settings panel persists, Vault dashboard lists both user-owned + system items.
- **LLM Router (live)**: `POST /api/llm/route` calls real provider APIs using vault-sealed BYO keys. Supports OpenAI · OpenRouter · Groq · Mistral · Together (OpenAI-compatible), Anthropic (native), Gemini (native). Each call: decrypts key, enforces `spend_cap_aud`, records to `llm_usage`. Frontend "Try-It Console" on LLM Router panel.
- **On-Prem Mode**: Settings panel shows Strategic-tier feature card.
- **Plugins**: new panel, Command-tier gated.

## Environment toggles (off until populated)
- `RESEND_API_KEY` — empty → password-reset endpoint logs token instead of emailing
- `STRIPE_WEBHOOK_SECRET` — empty → webhook accepts unverified events; once set, signature verification activates automatically
- `VAULT_ENCRYPTION_KEY` — populated (Fernet); rotating requires re-encrypting existing keys (not needed yet)

## Architecture
- React 19 + react-router-dom v7 + Tailwind 3 + shadcn/ui + Phosphor Icons
- FastAPI + Motor + PyJWT + bcrypt + stripe 15.x + cryptography Fernet
- Cookies httpOnly + Secure + SameSite=Lax · CORS regex `*.preview.emergentagent.com`

## Backlog (next)
### P1
- Resend/SendGrid email integration for password reset + license-key delivery
- Production STRIPE_WEBHOOK_SECRET wired (user must paste from Stripe Dashboard)
- Real `/api/llm/route` endpoint that uses sealed BYO keys to make actual LLM calls
- "Verify our 718 tests" CI-badge endpoint (`/api/proofs/test-runs`) suggested earlier

### P2
- Annual billing toggle on pricing (Stripe price IDs for yearly)
- Workspace creation flow (Strategic only)
- Real-time WebSocket telemetry for Overview + War Room
- Per-agent reputation slashing UI
- Plugin enable/disable actually toggles state in DB
