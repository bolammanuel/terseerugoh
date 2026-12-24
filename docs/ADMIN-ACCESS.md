# Portfolio admin access

The client signs in at the production portfolio origin followed by `/admin`. `/admin/login` displays the sign-in page directly. Public navigation does not link to the admin.

## Production setup

Cloudflare Workers hosts the application and D1 stores the studio account and portfolio content. The production deploy script creates the initial account only when one does not already exist. Follow [CLOUDFLARE-DEPLOYMENT.md](CLOUDFLARE-DEPLOYMENT.md) for the one-time initial-password build secret.

After verifying sign-in, remove the initial-password build secret. Later deployments preserve the saved login, projects and profile edits. An ignored local login note may be stale after a password change; it is not a production password backup.

## Managing access

- A signed-in client changes the username/password under **Admin access**, supplying the current password.
- Passwords require 15–128 characters. Saving new credentials signs out other sessions and gives the current client a replacement session.
- **Sign out** revokes the active session. Sessions expire after eight hours.
- Production cookies are host-only, HttpOnly, Secure and SameSite=Lax. Login attempts are rate limited. Private pages/APIs use no-store/noindex, and writes check their origin.
- There is no public registration or email password-reset flow. Keep account ownership and recovery arrangements with the client.

## Local development and the earlier private review

The laptop database and the earlier ChatGPT-hosted owner-private review are separate from production. Local setup uses [LOCAL-REVIEW.md](LOCAL-REVIEW.md). On the earlier private review only, the existing verified ChatGPT owner can configure/reset that review's client login. Its outer owner-only access gate remains unchanged.

Run the studio authentication/runtime checks for account changes. They use disposable local accounts, rather than production credentials.

Client editing guide: [CLIENT-STUDIO-GUIDE.md](CLIENT-STUDIO-GUIDE.md). Cloudinary connection instructions are in the deployment guide.
