# TerseerUgoh: Codex handover

Updated 22 December 2026. This existing portfolio is in final review and launch preparation. Continue from the current implementation and the decisions in [AGENTS.md](AGENTS.md).

## Current baseline

- Private source repository: https://github.com/bolammanuel/terseerugoh.
- Functional baseline before this documentation handover: `670c7cf4a2e14603acb3a3ace0a0ae97c0195c2b` (20 December 2026). It includes the 18 December instant-filter/inline-showreel update.
- Hosted review: https://stillframe-portfolio-emmanuel.emiderex.chatgpt.site. This is an owner-private review, not the final custom-domain deployment.
- Public branding: **DIRECTOR TEE MEDIA** in Cormorant capitals, with **TERSEER UGOH** beneath it; stored identities remain editable. The client bio must remain exactly as submitted, with no added intro sentence. Business **DIRECTOR TEE MEDIA**, intended domain **terseerugoh.com**. The supplied biography, contact links and headshot are populated. Visible location copy was intentionally omitted.
- Four real Drive films are connected: **ASW Recap**, **PAYF 2026 Highlights**, **NSITF** and **Aminu's Wedding**. Nine starter photo collections are retained as studio drafts. The four actual films lead Home, Work and related projects; the requested Pictures, Conferences, Seminars and Documentaries filters stay visible, with Weddings last. Pictures filters actual gallery photos; Seminars includes legacy Summits projects.
- The selected wedding photograph appears in work cards and both Contact views. Contact's desktop photo meets the footer without a blank gap.
- The mobile picker and desktop categories filter immediately in place. The View button and work-card reveal delay were removed; pagination, history/Back and screen-reader result announcements remain.
- The homepage showreel uses the supplied 15-second NSITF excerpt at `/videos/nsitf-preview.mp4` (1920×1080, about 4.3 MB, silent, fast-start MP4). Its desktop player is centered and capped at 960px wide, with a fluid 16:9 phone layout. It autoplays only while visible; the matching NSITF work card loads its hover clip on demand. Full playback remains on Drive. Existing settings receive a one-time content update outside schema migrations; later owner changes are preserved.
- The hero uses the supplied dark-lens direction, with optimized WebP artwork (about 31 KB/9 KB) in `data/client-hero.json`. It is independent of project covers, with left-aligned copy, right-aligned lens, centered lens artwork above the headline on mobile/tablet, and blended image edges. The rotation trial was removed at the user’s request. The hero now uses a completely still lens photograph, preserving the approved framing, height, desktop gap, responsive centering and edge blend. Desktop copy/lens placement shares an 80rem composition with the approved extra gap and hero height.
- The showreel keeps playing when hovered. Project previews start on hover/keyboard focus and stay still on touch screens; ASW, PAYF and the wedding film also have matching silent bundled excerpts. All four films have hover clips; the smaller ASW replacement supplied on 21 December is the encoded source. Full project players mount near visibility; dedicated watch pages retain their searchable embeds.
- Public navigation has no admin link or Contact dot. The admin login has no unnecessary sign-in-help disclosure.

- A title-free organization strip follows the showreel, using the user-supplied NSITF and African Union marks (25 December). The user corrected the treatment to match the supplied Sam Kolder reference: compact marks directly on the dark page, a thin visible horizontal dash, equal centered slots and responsive spacing. The white panel was removed. The supplied white African Union variant now provides contrast against the dark page; NSITF keeps its original colours and is slightly enlarged for optical balance. Original asset bytes and proportions are preserved with no colour filters; a scoped CSS outline clips only the NSITF exterior white canvas, leaving interior whites intact. The five placeholder slots remain removed. The work heading is Stories in focus. The Reviews carousel is now fed by the authenticated studio Reviews section. On 26 December the user requested that Reviews remain in its original position below Stories in focus. The original sample carousel is restored as a display-only fallback until actual approved feedback is published; Client Full Name, descriptive sample text and non-clickable example emails keep the samples distinct from real feedback. Published reviews replace all samples automatically, and samples are never seeded into review storage. The owner can add/edit feedback and reviewer names, optional roles/companies/public emails, save private drafts, publish, unpublish by saving a draft, and remove reviews. The existing manual carousel keeps one visible review, compact typography, discreet arrows and inert inactive slides, without autoplay, numeric pagination, lines, badges, headshots or phone numbers. Entries are stored separately from the profile/projects in D1 with revision checks to prevent stale-window overwrites. No real reviews have been supplied or seeded. Additional approved logos and real reviews are pending.
- Contact reads **Director Tee Media | Terseer Ugoh**. Personal Instagram precedes business Instagram, then LinkedIn, across both profile surfaces and the footer. Studio details has an optional second email field; ugohterseer12@gmail.com is now populated by a one-time content update for this client. Later admin edits are preserved. Instagram link labels are Terseer Ugoh and Director Tee, with LinkedIn unchanged. Personal email precedes business email in both profile views.

## Run the existing project

Use Node.js 24. On a first clone:

```sh
npm ci
npm run setup:local
npm run dev
```

Open http://localhost:5173 and http://localhost:5173/admin. Connected mode is the appropriate review mode for the original Drive films. On an existing clone, stop the old server and pull with `git pull --ff-only origin main` before setup/development; preserve any uncommitted edits.

`npm run present` prepares local data, builds an offline presentation and serves it. Fonts, photos, navigation and admin run locally. Original client films show their own cover offline; their provider playback needs connected mode and internet. Explicit sample collections retain labelled sample playback. `npm start` serves the last build, so use a fresh build when reviewing source changes.

Commands and backup steps: [README.md](README.md), [LOCAL-REVIEW.md](docs/LOCAL-REVIEW.md). Admin behaviour: [ADMIN-ACCESS.md](docs/ADMIN-ACCESS.md).

## Data and account boundaries

| Item | Location and behaviour |
|---|---|
| Source, bundled assets, tests | Committed GitHub files |
| Initial local content | `data/local-portfolio.json`; a seed, not a live database export |
| Laptop's projects, settings, accounts and sessions | Ignored `.wrangler/state/`; separate from the hosted review |
| Generated local login note | Ignored `.local/admin-access.txt`; a later admin password change can make this note stale |
| Optional local media/launch configuration | Ignored `.dev.vars`; use `.dev.vars.example` as the blank template |
| Hosted review content and access | Separate managed Site database and outer ChatGPT access gate |

Local admin changes do not update the hosted database. A GitHub push does not publish the review or sync either database. Local credentials do not establish a production client login. Back up the laptop's actual state before moving folders; this handover does not contain that backup or its credentials.

Photo project cards now slide horizontally through their own album on desktop hover/focus. Clicking opens a slideshow modal directly on Home or Work; View all work and Pictures retain the grid. The modal shows the uncropped photograph alone, centered with space on all four sides. Its panel border/background, visible title, number counter, thumbnail rail and pause/play icon were removed. Only close and previous/next arrows remain visible; a text playback control appears only on keyboard focus. The modal auto-advances after photographs load and retains swipe, arrow keys, Escape and focus/scroll restoration; manual browsing pauses autoplay. Touch, reduced-motion and data-saving modes keep cards still, and reduced-motion/data-saving preferences prevent modal autoplay by default. Album metadata is fetched only on interaction through `/api/photo-gallery`; only one requested published album is returned, private sample requests require ownership and responses are private/no-store. Full photos load sequentially without a thumbnail strip. Original project URLs remain as no-JavaScript/modified-click fallbacks and search pages. The previous camera-focus reticle was replaced following the client's new direction. Fonts use the same original glyphs/metrics in compressed WOFF2 files, with critical faces preloaded in the head and a brief font block period to prevent the oversized fallback-font flash. Home and Work open the same project gallery with Photos selected for photo cards. Current real projects remain video-only. Review sample galleries privately at `/?preview=photos` or `/work?preview=photos`; this is owner-only, non-indexed and does not publish or rewrite albums. The header is more compact and omits the extra Photography & film label. A future logo can replace its business textmark while preserving the personal-name line.

## Remaining launch work

1. **Finish approved content.** Obtain and organise the remaining real photographs, project names and featured films, then publish approved projects. Starter collections are already kept as drafts. The agreed initial target was seven featured films and at least 50 approved photos, with conferences, summits and documentaries as the main focus. Keep descriptions optional and short.
2. **Complete matching previews.** NSITF, ASW, PAYF and the wedding film now have their own supplied excerpts. Future films need matching short excerpts for hover playback. Keep filenames/source identities matched; never use the NSITF excerpt for a different film. A later R2 migration only needs a new direct HTTPS MP4/WebM URL.
3. **Set up the selected production host.** The user selected Cloudflare for both domain registration and Workers/D1 hosting. Create the client-owned account/deployment when ready, then move preview assets to R2 if desired. Account setup and the final domain are pending; do not assume they are connected.
4. **Complete client-owned services and access.** Connect the client's media/upload settings, verify visitor access to every embed, create/test the production studio credentials on HTTPS, and agree account ownership and recovery.
5. **Launch on the final domain.** Connect `terseerugoh.com`, settle canonical host/HTTPS, confirm the production database and backups, and explicitly enable search indexing only for the approved public portfolio.
6. **Verify final production behaviour.** Check real-device layouts, keyboard/dialog/screen-reader behaviour, image descriptions, captions/transcripts, performance, metadata, sitemap and contact links. Use [ACCESSIBILITY.md](docs/ACCESSIBILITY.md) and [SEO-READINESS.md](docs/SEO-READINESS.md). Search placement cannot be guaranteed by a score or metadata alone.

## Verification already completed

For the 20 December functional baseline, TypeScript, portfolio/authentication/Workers/SEO/video regression checks, production and offline builds, and offline presentation checks passed. Browser checks confirmed immediate category selection, Back navigation, the NSITF player and zero gap between Contact's photo and footer. These are baseline checks, not certification of the final deployment or client media accessibility.

For new changes, run relevant checks from `package.json`. Offline app verification requires `npm run build:offline` before `npm run test:local`.

## First prompt in Codex

```text
Read AGENTS.md, HANDOVER.md, README.md and docs/LOCAL-REVIEW.md.
Continue this existing TerseerUgoh portfolio from the current main branch.
Preserve the approved design, real NSITF showreel, immediate work filters,
Contact layout, accessibility behaviour and existing local database/admin data.
Review the pending launch work and report the current state before changing code.
Use the selected Cloudflare domain/Workers/D1 direction; the client account
and final domain are pending. Do not reset data as part of onboarding.
```

Pending content: client-approved video titles and a corrected PAYF film/excerpt are awaited; do not invent names or replace the current film before the replacement is supplied.
