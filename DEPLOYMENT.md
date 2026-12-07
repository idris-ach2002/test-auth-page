# Private Cloudflare Workers demo

The deployment workflow runs on main pushes and can be dispatched manually. It uses the original Next.js application and the OpenNext adapter; it does not change the supplied Better Auth configuration.

## GitHub Actions secrets

- CLOUDFLARE_API_TOKEN: limited Workers deployment token.
- CLOUDFLARE_ACCOUNT_ID: target account.
- DATABASE_URL: PostgreSQL connection string for the **dedicated disposable Stolos demo database** (not Neon Auth URL).
- BETTER_AUTH_SECRET: a new random secret of at least 32 characters.
- DEMO_ACCESS_PASSWORD (optional): a separate strong ASCII password, at least 16 characters, for reviewers.

The workflow discovers the real workers.dev hostname, initializes only missing demo accounts, uploads runtime secrets and checks the deployed URL. It never prints secrets or mailbox content.

## Reviewer access

The entire demo is protected by HTTP Basic authentication before Next.js processes requests, including /code and static assets. Username: reviewer. Use the optional DEMO_ACCESS_PASSWORD if configured. Otherwise derive the independent reviewer password locally from the configured Better Auth secret, without displaying the latter or pasting it into a chat:

```bash
python3 -c 'import getpass,hmac,hashlib; print(hmac.new(getpass.getpass("Better Auth secret: ").encode(),b"stolos-demo-access-v1",hashlib.sha256).hexdigest())'
```

Share only the reviewer password with authorized reviewers through a private channel, never the Better Auth secret. Then sign in using the seeded Stolos test accounts described in README.md. Do not enter real personal data.

## Important limits

- The Worker build uses a workerd-generated Prisma client and the Neon WebSocket adapter with request-scoped connections. Local development, migration and seed keep the original Node.js Prisma client and PostgreSQL adapter. The workflow prepares the Worker variant only in the runner, then restores the Node.js schema and client before seeding. Hyperdrive is an alternative for sustained production usage; do not enable query caching for authentication data.
- The Cloudflare build disables Cache Components because OpenNext does not fully support them. The original local Next configuration is preserved.
- The adapter and Wrangler are installed in the deployment runner so the original frozen application lockfile remains unchanged. Wrangler resolves the current major version 4.
- The free Workers plan may impose compressed bundle or CPU limits. If deployment fails, inspect the Actions log; do not upgrade a billing plan automatically.
- Cloudflare Access is preferable for longer-lived demos. The Basic gateway is deliberately limited to this exercise.
- The smoke checks cover anonymous blocking, both login languages, API data, dashboard access, seeded account login and logout. Full MFA and password recovery require browser acceptance tests.

## Authentication secret rotation

Updating BETTER_AUTH_SECRET in GitHub does not change the running Worker until a deployment. During deployment the seed checks whether the existing four exercise accounts' MFA material can be decrypted with the configured key. If not, it regenerates only those four accounts using the supplied seed, then checks the new MFA secrets and recovery codes before publication. Separately registered accounts are not deleted; old sessions and any independently enrolled MFA material may be invalid after rotation. The hosted mailbox is also checked for rendered exercise accounts after publication. For reviewer-password-only rotation, set the independent DEMO_ACCESS_PASSWORD secret instead of rotating the application encryption key.
