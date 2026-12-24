# Client-owned Cloudflare deployment

Use the existing private GitHub repository with Cloudflare Workers Builds. The standalone account is separate from the ChatGPT-hosted review and the laptop database.

## Worker settings

| Setting | Value |
| --- | --- |
| Project / Worker name | `terseerugoh-portfolio` |
| Production branch | `main` |
| Repository root | `/` |
| Build command | `npm run build:production` |
| Deploy command | `npm run deploy:production` |
| Node.js | `24` (also set by `.nvmrc`) |
| Preview builds | Off until isolated preview resources are configured |

Production uses `wrangler.production.jsonc` and the selected `terseerugoh-production` D1 database. Local development continues using `wrangler.jsonc`, its original local database ID and the existing ignored local state.

## Initial studio login

Before the first deployment, add `STUDIO_INITIAL_PASSWORD` as a **build secret**, with a unique passphrase of 15–128 characters. Set the optional build variable `STUDIO_INITIAL_USERNAME` if desired; it otherwise defaults to `terseerugoh`. These are deployment setup values, not public runtime variables. Enter the password directly in Cloudflare; do not place it in source, chat, a screenshot or a GitHub file.

The build removes these setup values from the compilation environment. The deploy script installs only a salted password hash into the empty studio-credentials table. Later deployments preserve an existing account regardless of these initial values. After successful deployment and a verified sign-in at `/admin`, remove the initial-password build secret. Change later credentials through the authenticated Admin access screen.

## First and later deployments

The deploy script first verifies that the compiled Worker targets the expected account and database. It applies pending D1 migrations, then imports the existing portfolio seed only into an empty, uninitialized database. Existing content without a valid initialization marker stops the import for review. The current film/contact/preview updates are applied outside schema migrations. No laptop credentials, sessions or hosted identity-proxy permissions are copied.

The first import contains the existing approved biography/profile, five supplied films and nine starter albums as drafts. All five films have client-supplied hover previews; PAYF was reconfirmed and the documentary excerpt was supplied on 24 December. This import uses the committed content baseline; later changes made only in a different database require an explicit content migration.

Subsequent deployments preserve production content, project deletions, profile changes and the studio login. The deployed application continues to apply its approved, one-time content updates normally. Schema migrations retain their existing history. The original review stays separate and unchanged.

The script temporarily writes profile SQL and the initial salted hash under ignored `.local/production/` with restrictive file permissions, suppresses SQL output and removes the temporary files afterwards. It never writes the plaintext password to a SQL file.

## Verify after deployment

Check the actual Worker URL returned by Cloudflare. Verify Home, the five films, Documentaries filtering, Contact and studio sign-in/save/sign-out. A successful GitHub push or local build alone does not verify the deployment.

Keep search indexing disabled while reviewing on `workers.dev`. After domain purchase, add the intended custom domain and `www` redirect, update `PUBLIC_SITE_URL`, check HTTPS and contact/media access, then explicitly enable indexing when the public portfolio is approved.
