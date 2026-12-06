# Acceptance checklist

Start the local app and keep /code open in a separate tab. Use the password documented in the original README for the seeded accounts. Mark these items only after observing the result.

## Authentication

- [ ] /login renders and toggles sign-in / sign-up without a page reload.
- [ ] Invalid email and empty password produce clear errors.
- [ ] Wrong credentials are rejected; duplicate registration is rejected.
- [ ] New email + matching valid passwords creates a session and redirects.
- [ ] none@example.com signs in without a second step.
- [ ] Unauthenticated access to /fr/dashboard and /en/dashboard redirects to login.
- [ ] Sign-out removes access to the dashboard.

## MFA

- [ ] app@example.com offers authenticator code and recovery code, but no email option.
- [ ] both@example.com offers authenticator code, email code, and recovery code.
- [ ] email@example.com requests an email code automatically on arrival.
- [ ] Paste a six-digit code into each of the six cells; it fills all six from the start.
- [ ] Typing advances focus; backspace and arrow keys work.
- [ ] Six digits trigger verification; invalid code shows an error.
- [ ] Resend remains disabled for 30 seconds; reload halfway through and verify the deadline.
- [ ] A recovery code succeeds once; reusing it fails.
- [ ] An expired pending challenge shows an error or returns to login.

## Password reset

- [ ] Request a link with an existing and a non-existing account; confirmation does not disclose existence.
- [ ] Resend cooldown survives reload.
- [ ] /email shows the email design; /code contains the actual reset link.
- [ ] Reset link opens the localized new-password page.
- [ ] Mismatched and short passwords are rejected.
- [ ] Successful reset permits sign-in with the new password.
- [ ] Expired, superseded or used link reports a clear error.

## UI / UX

- [ ] Compare all screens at 1920×1080 and 1400×900 to the supplied Figma screenshots.
- [ ] Check narrow viewport, keyboard navigation, focus visibility and form error announcements.
- [ ] Compare /fr/login and /en/login, including labels, errors and company sectors.
- [ ] Confirm company cards are loaded from GET /api/companies.
- [ ] Check slow/offline network behavior and duplicate submission prevention.

Reset seeded accounts after tests with `bun run db:seed`.
