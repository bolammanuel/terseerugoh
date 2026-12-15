# Portfolio admin access

These notes describe the existing hosted review. For the standalone GitHub project and its local password login, follow [LOCAL-REVIEW.md](LOCAL-REVIEW.md).

The client enters the portfolio origin followed by `/admin`, then signs in with a username and password. `/admin/login` always displays the sign-in screen for review. The public navigation does not link to the admin.

## Initial setup

1. On the current ChatGPT-hosted private review, sign in with the existing portfolio owner's ChatGPT account and open `/admin`.
2. Select **Admin access**. Create a username and a passphrase of at least 15 characters, then select **Create login**.
3. Share the credentials privately. No default username/password is embedded in the application, and deployment does not create a client account automatically.

The private review's outer ChatGPT access gate remains owner-only. Creating a studio login does not change the Site audience. The client can use the dedicated credentials when the deployment is accessible to them. Domain registration, DNS, HTTPS and final hosting must be completed separately before `https://terseerugoh.com/admin` works.

## Managing access

- A signed-in client can change the username and password under **Admin access**, supplying their current password.
- The existing verified ChatGPT owner can reset the client login on this hosted review. There is no public registration or email password-reset flow.
- Saving new credentials revokes other sessions. The current client receives a replacement session. **Sign out** revokes the active session.
- Sessions expire after eight hours. Passwords use salted scrypt hashes; only hashes of random session tokens are stored. Production cookies are host-only, HttpOnly, Secure and SameSite=Lax.
- Sign-in attempts are limited by a shared account bucket and a client-IP bucket. Private pages and studio APIs are marked no-store/noindex; modifying requests check their origin.

## Hosting note

The current backend uses Cloudflare Workers and D1. Namecheap DNS can point to a compatible deployment, but this Worker backend is not a PHP/cPanel upload. Moving all hosting to a Namecheap shared plan needs a compatible backend/database migration and a separate end-to-end authentication check. Do not treat changing the domain as completing that migration.

Run `node tests/studio-auth.test.mjs` for account/session regressions and `node tests/studio-runtime.test.mjs` for the same authentication routes with real Workers crypto and D1 emulation. Test credentials and databases are disposable and local only.
