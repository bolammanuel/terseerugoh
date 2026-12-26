# Working on TerseerUgoh

Read [HANDOVER.md](HANDOVER.md) and [README.md](README.md) before the first task. Continue the existing portfolio and preserve approved behaviour. Keep changes focused on the user's current request.

## Project and commands

- Private repository: `bolammanuel/terseerugoh`.
- Stack: React, TypeScript, Vinext/Vite, Cloudflare Workers and D1; Drizzle migrations and Wrangler local persistence.
- Use Node.js 24 and the committed npm lockfile. First install: `npm ci`.
- Local setup: `npm run setup:local`. It adds missing initial content and preserves existing projects and credentials.
- Connected development: `npm run dev`, then `http://localhost:5173`. Original provider videos require internet.
- Offline presentation: `npm run present`. Client films show their own covers; their full provider playback requires internet. Only explicit demonstration projects use bundled sample clips.
- `npm start` serves the last build. Rebuild when changing a built presentation; restarting an old build does not pick up source changes.
- Validation: `npm run typecheck`, `npm test`, `npm run build`; for changes affecting offline behaviour use `npm run build:offline` followed by `npm run test:local`.
- Run checks appropriate to the change. Do not add tests that merely repeat a low-impact style or text edit. Report checks actually completed and any verification limits.

## Approved design and interactions

- Public branding: **DIRECTOR TEE MEDIA** in the existing Cormorant serif font, with **TERSEER UGOH** directly underneath. Both identities must be visible together, including mobile. Keep the textmark compact with restrained letter spacing; omit the extra Photography & film header descriptor. A future business logo replaces only the business textmark and keeps the personal-name line. Use the supplied owner headshot on Behind the lens.
- Keep the biography exactly as supplied in the client Google Form. Do not rewrite it or prepend identity/marketing copy; communicate the business/person connection through the branding.
- Public navigation: **Home / The work / Behind the lens / Contact**. No public Studio/admin link and no decorative dot beside Contact.
- Keep copy brief. Do not add demo explanations, long marketing paragraphs or technical implementation details to public pages.
- Keep the existing dark palette, typography, overlay titles, compact work cards and responsive layout unless the current task changes them. Self-hosted WOFF2 fonts retain the original glyphs and metrics; preload the three first-screen faces in the document head and use a brief font block period to prevent the large fallback-font flash.
- The four supplied real films lead the public review while the nine starter photo collections remain editable drafts. New real photo projects can be published normally. The homepage shuffles selected cards; its lens hero and NSITF showreel remain stable.
- The hero uses the optimized dark lens artwork, separate from project covers, with text on the left and lens on the right; mobile and tablet layouts center the lens above the headline. Keep image edges blended into the hero background. Keep the lens completely still, with its current framing, height, desktop gap and mobile/tablet centering. The rotation trial was removed at the user’s request; do not restore it unless requested. Keep text and background fixed.
- The showreel uses the client's **NSITF** Drive film, with the supplied 15-second excerpt bundled at `/videos/nsitf-preview.mp4` for silent looping autoplay. The same clip enables hover playback only for the matching NSITF project; ASW, PAYF and the wedding project each use their own matching bundled excerpt. The desktop showreel is centered and capped at 960px wide (16:9), with a fluid phone layout. It continues playing when hovered and pauses offscreen. Project previews start only on hover/keyboard focus, stop on exit and remain still on touch screens. Load provider players only near visibility on project pages, retaining native play controls and dedicated watch-page SEO.
- Never substitute foreign stock footage for an actual client film or reuse the hero photograph as its showreel cover.
- Do not add persistent public play/pause labels or decorative controls over the ambient preview. Preserve accessible keyboard controls and reduced-motion behaviour.
- Public Work filters: All, Pictures, Conferences, Seminars, Documentaries, then any other published event categories, with Weddings last. Pictures includes only projects with gallery images; Seminars also includes existing Summits projects without renaming stored content. Empty requested sections stay visible. Work categories filter in place immediately, including the mobile picker. No extra View button. Preserve history/Back navigation, pagination and screen-reader result announcements.
- Photo project cards slide horizontally through photographs from their own album on intentional desktop hover/keyboard focus. Touch, reduced-motion and data-saving modes keep a still cover. A plain click opens that album directly in an accessible slideshow modal, keeping the portfolio grid, URL and scroll position; modified clicks retain the crawlable project-page fallback. View all work and Pictures still show the portfolio grid. The modal presents the uncropped photograph alone, centered with breathing room on all four sides, on a transparent frameless surface. No visible project title, numeric counter, thumbnail strip or pause/play icon. Keep only discreet previous/next arrows and close; retain keyboard-focus-only text playback controls for accessibility. Automatic playback, arrow keys, swipe, Escape and focus return remain; manual navigation pauses playback. Load one album’s metadata on demand and only adjacent full photographs. The private preview API must require the owner, and ordinary requests must exclude drafts. Video hover behaviour remains unchanged.
- An owner-only `?preview=photos` mode on Home, Work and project pages demonstrates the effect using bundled sample albums without publishing drafts or changing live galleries. It requires studio ownership, is not indexed and uses private/no-store responses.
- Group work by event/project within categories. Projects use Films/Photos tabs when both exist; photos and multiple films use responsive grids.
- Videos and photos can be published independently. A video does not require a gallery photo. Covers are automatic when available, with an optional custom cover.
- Keep full video frames at responsive 16:9 by default and retain the provider's complete player viewport and captions. Preserve explicit aspect overrides where supported. Do not crop full playback to fill a thumbnail.
- Keep one provider play step and its native fullscreen control. Do not restore the duplicate external fullscreen button.
- Keep the Contact wedding photo in colour, filling its desktop column down to the footer without a blank gap.
- The organization strip between the showreel and Stories in focus displays only the user-supplied NSITF and African Union logos. Match the supplied Sam Kolder reference: the original-colour NSITF mark and supplied white African Union variant directly on the dark page, a thin visible horizontal dash, balanced optical sizes, equal centered slots and responsive spacing. NSITF is slightly enlarged to balance the wide AU wordmark. No white card, panel or visible heading. Preserve original asset files and aspect ratios; use the supplied white AU asset without filters. Keep NSITF's original colours and scoped silhouette clip, which removes only the exterior white canvas while retaining all interior white details. Do not add placeholder slots or invent other client affiliations.
- Contact heading and paired identity: Director Tee Media | Terseer Ugoh. Personal Instagram comes before business Instagram, followed by LinkedIn across Contact, About and footer. The personal email comes before the business email in About and Contact. The supplied personal email is ugohterseer12@gmail.com. Instagram link labels are Terseer Ugoh, then Director Tee; LinkedIn keeps its name. Preserve later admin edits.
- The homepage work heading is Stories in focus. The section title is Reviews. Reviews are managed in the authenticated admin: save drafts privately and publish only actual, approved client feedback. At the user’s request, keep the Reviews section in its original position below Stories in focus, showing the original sample carousel when no real review is published. Samples use Client Full Name, descriptive sample text and non-clickable example emails; they are not stored as genuine feedback. Published reviews replace all samples automatically. Do not invent testimonials or expose private drafts. Preserve the quiet manual carousel: one visible review, compact heading, restrained sans-serif quote text and reviewer name, with optional role/company and public email beneath. Keep discreet previous/next controls, inert inactive slides and a stable shared height. No autoplay, visible numbering, divider lines, sample badges, headshots or phone numbers. Do not add Review/AggregateRating metadata as part of review management.
- Center the footer only on mobile. Preserve the desktop two-row alignment, social brand icons, concise copyright and floating back-to-top button.

## Accessibility and content

- Preserve semantic headings, visible focus, keyboard operation, dialog focus management, labelled icon controls, touch targets and narrow-screen reflow.
- Category labels must be available without horizontal-only scrolling. Keep the mobile select labelled.
- Update photo descriptions when imagery changes. Keep captions/transcript/audio-description support in the admin and players.
- Public copy stays concise. Abuja/Nigeria search metadata may describe the confirmed base; keep visible location text omitted as requested.
- Do not invent clients, completed projects, testimonials, event dates, location details or search-ranking guarantees.
- Preserve the distinction between real client work and demonstration projects; sample work must not become a claimed client credential or enter public search indexing as original work.

## Data, access and deployment

- Local project/admin data lives in ignored `.wrangler/state/`. `.local/admin-access.txt` holds generated local review credentials; those can be stale after a password change in admin.
- Back up local state before moving a workspace or changing database behaviour. See [local backup instructions](docs/LOCAL-REVIEW.md#back-up-before-moving-to-codex-or-another-folder).
- Do not delete/reset local state or run `setup:local -- --reset-admin` unless the current request specifically calls for that action.
- Do not print or commit credentials, secret values, session tokens, `.dev.vars`, `.env*`, `.local/`, `.wrangler/` or production database exports. Keep `.dev.vars.example` blank.
- Public visitors must not gain studio access. Preserve authentication, ownership checks, origin checks, secure production cookies, rate limits and draft privacy.
- The GitHub checkout, laptop database and ChatGPT-hosted review database are separate. Git pushes do not sync data or publish the hosted review.
- The standalone repository uses `wrangler.jsonc`. Do not add back hosted-workspace scaffolding or unrelated generated folders as a routine change.
- Production decision: use Cloudflare for the domain and Workers/D1 hosting. The client-owned account and domain connection are pending; Namecheap is no longer planned. The preview can move from bundled assets to R2 later through its admin URL.
- Keep deployment and access settings intact during incidental edits. Address hosting, account ownership, backups and the final public domain as explicit launch work.
- Use [HANDOVER.md](HANDOVER.md) for pending work. Update relevant documentation when behaviour or setup commands change.
