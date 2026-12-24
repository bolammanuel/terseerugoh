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

## Connect Cloudinary for photo uploads

The authenticated photo uploader and preview-video import/upload controls are implemented. They need credentials from the client's Cloudinary product environment. An account connection is incomplete until real photo and video uploads succeed.

In Cloudflare, select the production Worker, then **Settings → Variables and Secrets → Add**. Add these three entries using type **Secret**:

| Runtime binding | Value from Cloudinary |
| --- | --- |
| `CLOUDINARY_CLOUD_NAME` | Cloud name |
| `CLOUDINARY_API_KEY` | API key |
| `CLOUDINARY_API_SECRET` | API secret |

Use the same Cloudinary product environment for all three. Enter the values directly in Cloudflare; keep them out of chat, screenshots, source files and GitHub. These are **runtime secrets**, separate from Workers Builds secrets and the one-time studio-password setup. Storing all three as secrets also preserves them across Wrangler code deployments without adding dashboard-only plaintext variables to source configuration.

Deploy the secret changes, reload the studio, and check **Media storage → Connected**. This badge confirms configuration presence, not whether the credentials are valid. Upload one approved photo and one approved short video to a draft project, verify their Cloudinary delivery URLs, then test **Import preview** using a publicly downloadable Drive excerpt. Keep the draft private unless publication is approved. No code changes are needed for subsequent client uploads.

Device uploads go directly from the signed-in browser to Cloudinary. The Worker creates a signed request and keeps the API secret server-side. Preview requests use a unique asset ID, prohibit overwriting and fix the incoming transformation to the silent first 15 seconds, fitted within 1280 × 720 and encoded as MP4/H.264. Browser source files are limited to 50 MB, and prepared clips are validated before their URL is accepted.

Drive preview imports use an authenticated, origin-checked endpoint with bounded JSON, timeouts, byte-range size checks and a Google-only download redirect allowlist. Only the validated public download URL is sent to Cloudinary. Restricted files, unknown/oversize downloads or provider failures give a file-upload fallback. Google sharing or download quotas can still prevent a real import; a successful mock test does not verify a client account or a particular Drive file.

Preview imports/uploads change the editor's local value first. The owner still saves/publishes the project or saves studio details; full-film URLs and other projects are not replaced. The studio stores the final HTTPS media URLs and does not copy the Cloudinary account into D1. Removing a project or preview keeps its original Cloudinary assets.

For local development, use the ignored `.dev.vars` file and the blank `.dev.vars.example` template. Local credentials do not configure the production Worker.

References: [Cloudinary signed uploads](https://cloudinary.com/documentation/upload_images), [Cloudflare runtime secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Client editing instructions: [CLIENT-STUDIO-GUIDE.md](CLIENT-STUDIO-GUIDE.md).
