# TerseerUgoh — Photography & Film

Portfolio for DIRECTOR TEE MEDIA. React, TypeScript, Vinext and a local Cloudflare D1 database. Client branding, profile and headshot are included, alongside three conference films and one wedding film from Google Drive. The four supplied films lead the public portfolio; starter photo collections remain editable drafts.

## First setup on your laptop

Install **Node.js 24 LTS** and Git, then open this folder in VS Code.

```sh
git clone https://github.com/bolammanuel/terseerugoh.git
cd terseerugoh
npm ci
npm run setup:local
```

Already cloned? Run `git pull --ff-only origin main` from the repository folder, then `npm ci`.

## Present without internet

```sh
npm run present
```

Open **http://localhost:5173**. Keep the terminal running. The command prepares the local database, builds the offline version and serves it. Run it once while online to finish setup before the meeting; the installed project can then run without internet.

Photos, fonts, navigation, galleries and admin edits work locally. Original Drive films show their own covers offline and need internet for playback; they never play stock footage as a substitute. Demonstration collections retain labelled samples. Cloudinary uploads also require internet.

**Admin:** http://localhost:5173/admin. Your unique local username/password are in `.local/admin-access.txt` after setup. That ignored file and the local database are never committed. There is no ChatGPT sign-in requirement for local review.

## View the supplied Drive films

After pulling the update, run `npm run setup:local` and `npm run dev`. Open http://localhost:5173/work. The three conference films and wedding film are separate projects, with automatic video covers and no required photographs. Their titles are based on the supplied filenames. Unknown event years are left blank.

Drive films play inside the portfolio and require internet and visitor-accessible sharing permissions. You can paste a Drive sharing link or iframe into the Films tab or the full-showreel field. Silent hover/autoplay previews still need a separate direct MP4/WebM clip. Offline presentation keeps the supplied NSITF, ASW, PAYF and wedding excerpts and client film covers available; full Drive films still need internet.

The homepage showreel now uses the client-supplied 15-second NSITF excerpt for silent automatic playback. Its 1920×1080 MP4 is about 4.3 MB and starts loading only when the showreel is visible; the matching NSITF work card loads it on hover. The showreel keeps playing when hovered and pauses offscreen. Project cards play matching excerpts only on desktop hover/keyboard focus and keep still covers on touch screens. Reduced-motion/data-saving preferences keep the cover still. The excerpt also works offline; the full Drive film needs internet.

Edit or replace it under **Admin → Studio details → Homepage showreel → Automatic showreel preview → Video file URL**. The bundled path is `/videos/nsitf-preview.mp4`; a later direct HTTPS MP4/WebM URL from Cloudflare R2 works in the same field. Full films in project pages retain their provider controls and load their players only near visibility; dedicated watch pages keep their searchable provider embeds. ASW, PAYF and the wedding film also use their own bundled excerpts (`/videos/asw-preview.mp4`, `/videos/payf-preview.mp4`, `/videos/wedding-preview.mp4`). These load only on intentional desktop hover/keyboard focus, and can be replaced under **Admin → Edit project → Films → Hover video file**. Their original 4:3 frames are preserved in the encoded clips; card previews fill their covers while full Drive players keep their native complete viewport.

The hero now uses lightweight WebP lens artwork based on the supplied references, with the headline on the left, lens on the right and a stacked phone layout. Its subtle animation pauses on hover; the hero image remains independent of project covers. The desktop composition stays within a shared maximum width, keeping the lens close to the headline on wide screens.

## Develop and check

```sh
npm run dev           # edit with live reload; external video players need internet
npm run dev:offline   # live reload for the offline review
npm run typecheck
npm test
npm run test:local    # check the built offline app, login, edits and bundled assets
```

VS Code also has **Portfolio: presentation**, **Portfolio: develop** and **Portfolio: check** tasks. GitHub **Code → Codespaces → Create codespace on main** installs dependencies and prepares the local database; run `npm run present`, then open forwarded port **5173**. Codespaces itself requires internet. Use the laptop clone for a disconnected meeting.

## Files you will use

| Folder | Purpose |
|---|---|
| `app/` | Pages, portfolio components, styles and admin |
| `lib/` | Portfolio queries, media, authentication and SEO |
| `public/` | Local images, fonts and sample clips |
| `data/` | Initial local content snapshot |
| `db/`, `drizzle/` | Database schema and migrations |
| `scripts/`, `tests/` | Local setup, presentation and verification |
| `docs/` | Review, accessibility, SEO and handover notes |

See [local review instructions](docs/LOCAL-REVIEW.md) and [handover notes](HANDOVER.md). Media source/licence notes are retained under `public/videos/` and `docs/`.

For continued development in Codex, start with [AGENTS.md](AGENTS.md) and the first prompt in [HANDOVER.md](HANDOVER.md#first-prompt-in-codex). Back up existing laptop data using the [local backup steps](docs/LOCAL-REVIEW.md#back-up-before-moving-to-codex-or-another-folder) before moving to a fresh folder.

The [hosted review](https://stillframe-portfolio-emmanuel.emiderex.chatgpt.site) is separate. Pushing to GitHub does not publish it or sync either database. This repository uses standard `wrangler.jsonc` configuration. Cloudflare is selected for the final domain and Workers/D1 hosting; the client-owned account and domain connection are still pending.
