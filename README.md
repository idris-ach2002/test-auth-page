# Stolos — authentication exercise

Implementation of the authentication screens for the Histia technical exercise. The original Better Auth configuration and Prisma schema are preserved.

## Quick start

Requirements: Bun and Docker.

```bash
bun install --frozen-lockfile
cp .env.example .env
bun run db:setup
bun run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login). Open [http://localhost:3000/code](http://localhost:3000/code) in a second tab to retrieve demonstration codes and reset links.

`bun run db:seed` restores the four original test accounts. If PostgreSQL is still starting when the migration runs, wait until Docker reports it ready, then run `bun run db:setup` again.

## Routes

| Route | Purpose |
| --- | --- |
| `/`, `/login` | French sign-in and sign-up |
| `/fr/login`, `/en/login` | Localized authentication and MFA |
| `/{fr,en}/forgot-password` | Password reset request and confirmation |
| `/{fr,en}/reset-password?token=...` | Choose a new password |
| `/email`, `/{fr,en}/email` | Password-reset email design preview |
| `/{fr,en}/dashboard` | Server-protected page with sign-out |
| `/api/companies` | Demonstration company card data |
| `/code` | Original development-only test mailbox |

## Design and architecture

- Next.js App Router, React, TypeScript, Tailwind and the supplied Stolos components.
- React Hook Form and Zod for form validation.
- TanStack Query fetches company data from the server. Sector labels, company statuses and interface copy are localized.
- URL-based localization, with French as the default. Change the `/fr/` prefix to `/en/` to switch languages.
- The registration design has no name input; the email local part is used as the name required by Better Auth.
- The pending MFA method is stored in session storage without storing passwords or verification codes. Resend deadlines are stored as absolute timestamps in local storage and reconciled with rate-limit responses.
- The logo and decorative company cards are reconstructed from the supplied screenshots. Company data is demonstration data, not verified business records.
- The email route is a design preview; the actual one-time reset link is retrieved through the original test mailbox at `/code`.

## Verification

```bash
bun run test
bun run typecheck
bun run lint
bun run build
```

See [TESTING.md](TESTING.md) for the manual acceptance checklist. The tests and checklist describe expected behavior and are not a claim that every test has passed.

## Deployment and security

This is a technical-exercise demonstration, **not a production authentication deployment**. The original `/code` page exposes test-account secrets and password-reset links. Run locally or restrict the entire demonstration to authorized reviewers. Never connect this exercise to a real user database or expose the development mailbox publicly. Use a fresh database and a new Better Auth secret for any hosted demonstration. The Docker PostgreSQL service is for local development.

## Original starter documentation

The following section is retained as a reference for the authentication endpoints, original test accounts and server behavior.

## Test accounts

Password for all of them: `Stolos-Test-2026`

| Email | Second step at sign-in |
|---|---|
| `none@example.com` | none |
| `app@example.com` | authenticator app |
| `both@example.com` | authenticator app or email code |
| `email@example.com` | email code |

Every account with a second step also has recovery codes.

## Auth API

Use `authClient`; each method maps to an endpoint under `/api/auth`.

| Action | Client call | Notes |
|---|---|---|
| Sign up | `authClient.signUp.email({ name, email, password })` | Signs the user in. Password: 8 characters minimum. |
| Sign in | `authClient.signIn.email({ email, password })` | With a second step, returns `{ twoFactorRedirect: true, twoFactorMethods }` instead of a session. `twoFactorMethods` contains `"totp"` (app) and/or `"otp"` (email). |
| Verify app code | `authClient.twoFactor.verifyTotp({ code })` | |
| Send email code | `authClient.twoFactor.sendOtp()` | A new code cancels the previous one. Codes expire after 3 minutes. |
| Verify email code | `authClient.twoFactor.verifyOtp({ code })` | |
| Verify recovery code | `authClient.twoFactor.verifyBackupCode({ code })` | Each code works once. |
| Ask for a reset link | `authClient.requestPasswordReset({ email, redirectTo: "/your-page" })` | Same answer whether the account exists or not. A new link cancels the previous one. |
| Set the new password | `authClient.resetPassword({ newPassword, token })` | The link on `/code` redirects to `redirectTo?token=…`. |
| Current session | `authClient.useSession()` / `authClient.getSession()` | |
| Sign out | `authClient.signOut()` | |

### Errors to handle

Errors come back as `{ error: { status, code, message } }`.

| Case | Status | `code` |
|---|---|---|
| Wrong email or password | 401 | `INVALID_EMAIL_OR_PASSWORD` |
| Email already used at sign-up | 422 | `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` |
| Wrong or expired code | 401 | `INVALID_CODE` |
| Sign-in attempt expired (10 minutes) | 401 | `INVALID_TWO_FACTOR_COOKIE` |
| Reset link invalid, expired or already used | 400 | `INVALID_TOKEN` |
| Too many requests | 429 | — the `X-Retry-After` response header gives the seconds to wait |

The server refuses a new email code or a new reset link for **30 seconds** after the previous request (429). Sign-in is limited to 3 attempts per 10 seconds.
