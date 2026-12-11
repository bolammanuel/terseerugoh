# Stillframe portfolio concept

The temporary Stillframe name and sample photographs are for design review. Replace these with the photographer’s own work and branding. Sample photographs are from Unsplash. The sample film uses the Big Buck Bunny playback clip and is labelled as demonstration content.

## Included

Responsive portfolio, category filters, project stories, full-screen photographs with keyboard navigation, YouTube/Vimeo embeds, reduced-motion support, and a private studio at `/admin`.

Projects, order, drafts, publishing, deletion and studio details persist in D1. Media stays external. Deleting a project does not delete its files from Cloudinary. The bundled preview photographs are temporary samples.

## Ownership and access

The review is owner-private and uses the hosting platform’s ChatGPT sign-in. The first authenticated studio request while `STUDIO_PRIVATE_BOOTSTRAP=true` binds the owner’s stable user ID in `studio_owner`. Every later studio request verifies that ID server-side. Before changing the audience, visit `/admin` as the owner and remove the bootstrap flag from runtime configuration. Keep the deployment private until ownership is bound.

This review does not implement a separate client-password login. Choose the final hosting and supported client identity arrangements before handover outside this account. The client should own their domain and media accounts.

## Photo uploads

Configure the client’s `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` as protected hosting runtime values, then deploy the saved version again. No credentials are included in this source. The studio detects the connection automatically. The upload-signature endpoint authorizes the portfolio owner; the browser sends images directly to Cloudinary. The secret never enters the browser bundle.

Without these values, direct photo uploads are explicitly disabled. Project management and public HTTPS image URLs still work. YouTube/Vimeo links need no API credentials; each video must allow embedding.

## Running

Use the provided installation and build helpers. Generate schema migrations with `npm run db:generate`. Local and hosted D1 are separate; the hosting manifest declares `DB`. No R2 bucket is used.


## Portfolio browsing update
- Home now sends four cover-card summaries, with a separate /work index (eight projects per page), category filters and /work/[id] detail pages. Full album URLs are read for one published project only.
- Project pages show photos/films and four related projects. Photo galleries initially display 12 images, with additional photographs revealed in groups of 12.
- The original homepage hero remains intact. The optional showreel is a separate section: Studio details > Homepage showreel can turn it off, select a YouTube/Vimeo URL and optionally supply a cover. With no custom URL, it uses the first published film. Demo footage stays labelled.
- Existing project/profile data require no schema migration; new profile fields merge with defaults. Existing Cloudinary connection and private studio ownership are unchanged.
- Pre-update checkpoint: ff6a2e7b2504ef09f887dd2517da33e169a35d18 (local tag before-work-pages-showreel). To remove only the showreel while retaining the new pages, set showreelEnabled=false in the studio profile.

## Corporate portfolio brief - 7 December 2026

- Client selected a .com and requested 24-month Namecheap domain/hosting terms. This Sites review is still hosted on Sites. Migration to Namecheap requires replacing the Worker/D1 persistence and ChatGPT owner login with a Namecheap-compatible backend and client authentication before handover. Buying a domain does not perform that migration.
- Categories put Conferences, Summits and Documentaries first, then Weddings and Concerts. Corporate sample collections are design placeholders, not client credits. Keep existing project links stable.
- The homepage keeps the hero, optional showreel and one Selected work section with four project cards. A project can hold both photos and videos. The duplicate Selected films section has been removed. Launch curation of seven videos remains a content target across the portfolio, not a separate homepage gallery.
- Launch target: at least 50 client-supplied, portfolio-approved photographs. Admin progress excludes sample collections. Bulk HTTPS image URLs can be pasted one per line after uploading to Cloudinary. Existing direct signed uploads remain available when credentials are configured.
- Video input accepts YouTube/Vimeo URLs, public Instagram post/Reel URLs, or official LinkedIn video embed code/iframe URL. LinkedIn: select Embed video only. Raw HTML is never rendered or saved; only an allowlisted source URL survives validation. Instagram renders with Meta's official embed.js and requires a public, embeddable post. Client-approved real social URLs are still needed for end-to-end playback verification.
- Embeds retain provider branding/links and may stop working if deleted, restricted, blocked by browser settings or made private. We cannot promise that all player clicks remain on the portfolio.
- Vimeo Free has 3 GB total for embeddable/non-public media. Its Private setting is owner/team-only; unlisted and embed-only viewing require paid plans. Large 4K masters do not belong on the Namecheap shared host; retain masters separately and use viewing exports on a suitable external provider. No paid video subscription is included or activated.
- Development/admin pricing was agreed separately with the client. Per Emmanuel’s clarification, omit that fee from the revised proposal; quote domain, hosting and media only.
- Conference sample source: https://images.unsplash.com/photo-1551818255-e6e10975bc17 (Unsplash).

Verification: production build and integration checks passed. The managed preview was unavailable; the published owner-private Site was reviewed in connected Chrome at 320, 390, 768 and 1440 pixel widths. Homepage grids fit without horizontal overflow, and the centred film modal fit the phone viewport. Actual approved LinkedIn/Instagram links are still required to verify provider playback.

## Compact project layout review

- Requested reference: landscape 16:9 project thumbnails, restrained titles/category/year beneath, thin dividers and a staggered two-column desktop layout. Content width is capped at 1180px including side padding; at that width each thumbnail is approximately 521px wide. Phones use a single column with no stagger. Hero, showreel, navigation and established palette stay as before.
- Work browsing has independent category and media filters. Selecting Conferences shows all conference projects, including photos, films and mixed collections. Photos/Films can narrow within that category. Both filters persist across pagination. Legacy category=Films links still work.
- Pre-change source checkpoint: dce0d0bfd6f406c07d1db1aba78e387ac2384b82. That version can be restored if Emmanuel dislikes this trial.
- Client videos are roughly two minutes long. At 8 Mbps, a viewing export is approximately 120 MB before audio/container overhead; seven are approximately 840 MB. Retain 4K masters separately. Actual bitrate, frame rate, duration, rendition storage and viewing traffic determine the external host bill. No paid media plan is selected or purchased.
- Payment proposal is outside this visual review and remains unchanged.

## Image captions and category cleanup

- Project titles, category and year now sit on a restrained gradient within the 16:9 thumbnail. Removed the repeated Photos/Films labels and all ruled metadata rows underneath. The compact width and stagger remain.
- Work has one event-category strip. On narrow screens a native category selector and explicit View button replace the category strip; desktop links wrap as needed. Removed the separate All/Photos/Films strip. Legacy format query parameters no longer invisibly narrow the Work page. Categories include both photo and video projects.
- Social playback priority: LinkedIn officially offers Embed video only for public posts. Instagram supports eligible public post/Reel embeds and retains profile attribution links. The site must never replace a play action with an external link; provider controls and their availability remain outside the site's control. Do not promise that every click inside a provider-owned embed stays here. Exact client post links are still needed to check playback and mobile behaviour. No scraping, downloading or rehosting social video is implemented.
- 1080p is an optional viewing export, not a mandatory conversion of every 4K master. Vimeo Free works only when all embeddable/non-public uploads fit 3 GB; its Private setting is not accessible to portfolio visitors, and unlisted/embed-only viewing requires a paid plan. Longer films must be estimated from duration and bitrate.
- PDF/pricing left unchanged in this visual review.

## Event galleries and hover previews

- Each project is one named event within a category. Admin uses “Event / project name”; separate organisations/events get separate projects. Work lists these projects; each detail page displays Films first, then Photos, omitting empty sections. Photos are never fabricated from a film cover. Homepage remains four mixed project cards when films exist.
- Full film players load in the centred modal after a click. Optional `filmPreviews` map stores a direct HTTPS MP4/WebM URL per approved full-film URL. Owner can edit it in Films. Preview clips stay external; a 56 KB, six-second CC BY Blender trailer excerpt is bundled only for the matching demo film (see public/videos/ATTRIBUTION.txt). Real films need matching preview clips. Social providers are not asked to autoplay inside cards.
- Mouse hover / keyboard focus starts a muted, looping inline preview after 180 ms. Clip source is mounted only then; leaving, clicking, losing focus, scrolling offscreen or hiding the tab unloads it. Reduced-motion and Save-Data skip previews; touch visitors tap to open the full film. Clip errors retain the poster and the click action.
- Photo lightbox now has no descriptive sidebar or media tabs: only the photograph, count, thumbnails and icon-only previous/next/close controls. Accessible labels, focus trap, scroll restoration, keyboard arrows, Escape and swipe navigation remain.
- Additive Drizzle migration 0001 adds film_previews with a constant empty-object default; existing event content stays intact.

## Navigation and mobile reflow review

- Catalogue pagination uses icon-only chevrons with accessible names and fixed 44 px targets; unavailable directions are noninteractive. Back to top uses an up-chevron and an accessible name.
- At 800 px and below, Work categories use a labelled native select with explicit View submit. Changing a selection alone does not navigate; submit resets pagination and preserves the chosen category. Desktop category links wrap, with no required horizontal scrolling.
- Admin keeps one named event per project, with separate Photos and Films editors and an optional hover clip per film. Responsive rows now expose edit, ordering, publish and delete actions on phones and tablets; keyboard focus and 44 px controls remain visible. Editor tabs, media URLs, action footer and photo controls reflow on narrow screens. No credentials, uploads, audience or media data were changed by this review.
- Removed the obsolete landscape photo-viewer sidebar grid rule so the simplified lightbox keeps its full width.
- WCAG guidance checked: W3C Understanding Reflow (1.4.10), including the carousel exception, and Target Size Minimum (2.5.8). Horizontal scrolling alone does not prove failure or conformance. This scoped review is not a complete WCAG conformance audit.

- Validation: TypeScript and the portfolio integration suite passed. Live layout/keyboard checks could not run: managed preview reported work_listening=false and localhost refused the connection. Source and production build checks continue; do not claim a complete accessibility audit.

## Shuffled homepage projects

- The four Selected work cards are sampled anew on every homepage request and shuffled on the server. The existing force-dynamic homepage avoids a fixed prerendered selection; server-provided ordering avoids a client hydration reshuffle.
- Reserve two distinct published film projects when available (one if there is only one), then prefer photo-only projects for the remaining slots. If the catalogue is small, fill from the remaining published events without duplicates. Empty/draft-only catalogues stay empty.
- Only card summaries are queried, with bounded result sizes; event galleries and full media arrays are loaded on their own pages. Random sampling does not change stored positions, the Work page, or the admin order.
- Hero image and showreel remain stable while the Selected work cards rotate. Admin helper text now describes the shuffled selection.

## Showreel hover playback

- The homepage showreel now uses the same muted native hover-preview component as video project cards. Clicking still opens the full embedded film in the centred player. Touch devices use tap; reduced-motion and Save-Data skip previews.
- Studio details exposes an optional showreel preview MP4/WebM URL. If blank, the site uses the matching published project’s preview. A known matching Blender demo preview supports old sample rows that predate preview metadata. Unmatched custom films retain their cover until an actual matching clip is supplied.
- Showreel preview URLs are validated on the server and persisted in the existing settings JSON; no schema migration or media account connection is required.

## Admin category dropdown

- Replaced the category text input and datalist with a labelled native select. Opening it exposes the available options without requiring typing, including on mobile. The inset chevron is decorative and does not intercept clicks.
- Existing nonstandard event categories stay available when editing their projects, so opening and saving an older event never silently changes its category. Standard category options and save handling remain the same.

## Owner playback preview

- Owner-only homepage preview links select the exact supplied Instagram Reel or LinkedIn embed in the real showreel immediately after the hero. A third, clearly labelled Hover demo uses the matching bundled sample clip. The same VideoModal, provider embed and HoverPreview components are used.
- Preview controls are visible only in guarded preview mode. Normal homepage settings and the event catalogue are not modified. Guarded rendering requires sign-in plus the studio owner check, even if the main Site is made public later.
- Playback approval means the actual embedded player starts and advances without navigating the top-level portfolio or requiring a social login. Provider branding links can still lead out. Hover previews require a separate short MP4/WebM; social watch-page URLs cannot stand in for these clips.

- Live browser checks confirmed the supplied Instagram Reel plays inside the actual homepage showreel modal (103.72 s duration, playback time advances, no social sign-in prompt, top-level Site URL unchanged). LinkedIn also plays inside the actual homepage modal (82.13 s). Prior direct-URL Instagram login results did not establish embed availability.
- Fixed an observed Instagram sizing defect: preserve the height attribute set by Instagram instead of overriding it with CSS height:auto (which had shrunk the iframe to 152 px). Only direct cinema iframes get the landscape sizing rules; Instagram remains in its scrollable social modal. Generated Instagram frames receive a descriptive title.

## Media publishing and player recovery

- Video-only projects now save and publish with an empty photo gallery and no cover. Photo-only projects use their first photo as cover automatically. Drafts may have no media; publishing still requires at least one actual photo or film. Posters are optional and do not become gallery photos. Coverless films use a neutral film tile.
- Project-page thumbnails use a moderate three/two-column grid, with a capped single-photo tile. Single-film previews are capped at 640 px; clicking opens the existing media modal.
- Showreel video and optional hover-file inputs are separated. A social link pasted into the hover field has an explicit “Use as showreel video” action. Profile save errors stay within the form and preserve unsaved edits.
- Instagram script loading now has a bounded timeout and automatically falls back to a validated iframe if the external SDK fails. The fallback uses the same provider endpoint previously generated by Instagram, adds no downloaded media, and never navigates the portfolio automatically. Retry stays inside the player. Network, embed privacy and browser restrictions can still prevent third-party playback.
- The owner Instagram preview has a “Try fallback player” link to verify playback without the SDK. It remains behind the existing preview owner guard and does not update saved showreel settings.
