# TerseerUgoh search readiness

Updated 14 December 2026. The technical foundation is implemented; public indexing has deliberately not been enabled on the owner-private review. No numeric SEO score or ranking is claimed.

## Implemented

- Unique server-rendered titles and descriptions for home, work, category/pagination, project, film, profile and contact pages. The confirmed Abuja base is used in metadata only; no visible location line was added.
- Open Graph/Twitter previews, real portrait dimensions, English document language, and semantic page headings.
- Absolute self-canonicals once an official public origin is configured. Tracking and legacy media parameters do not create competing canonical URLs. Pagination retains each actual page.
- Dynamic `/robots.txt` and `/sitemap.xml`. The sitemap includes published original projects, their photo URLs, film watch pages, and catalog pages containing real work. Drafts and demo projects are excluded, including when sample projects affect pagination. No fabricated last-modified dates.
- Search-safe `WebSite`, `Person`, `Organization` and original-project `CreativeWork` JSON-LD. No invented reviews, ratings, street address, geographic reach or client endorsements. Client-editable text is escaped safely.
- Real `/behind-the-lens` and `/contact` pages use the existing profile/contact content. The navbar still opens the same overlays on a normal click; the links also work without JavaScript and in a new tab.
- `/work/{id}/films/{number}` gives each film a single-player viewing page. Normal project clicks still open the established modal. Players are present in initial watch-page HTML, avoiding click-only video discovery.
- Optional original upload date and public film thumbnail fields in the admin's video details. `VideoObject` is emitted only for an original film with those verified fields and a supported embed. No dates, duration or ownership are inferred from placeholders.
- Photo descriptions remain available in project HTML even when the Photos tab is initially hidden. The first 12 photos remain bounded/lazy; the image sitemap covers the rest, up to the standard 1,000 images per page.
- `noindex` for the private review, admin/API paths, owner playback previews, errors, empty/sample-only catalogs, and demo projects. Authentication is unchanged; robots rules are never treated as access control.

## Launch configuration

Current review: `https://stillframe-portfolio-emmanuel.emiderex.chatgpt.site`, owner-private, with no custom domain attached at the time of this audit. Its robots file disallows crawling and its sitemap is empty. This is expected until release.

Only after the final domain is serving the approved public portfolio:

```dotenv
PUBLIC_SITE_URL=https://terseerugoh.com
SEO_INDEXING_ENABLED=true
```

These are server/Worker environment variables, not public frontend keys. Both are required. The intended domain in Studio details does not activate indexing. HTTPS origin only: no path, credentials, tracking parameters or fragment. Other hosts receive an additional `X-Robots-Tag: noindex` even if indexing is enabled. Configure the canonical host and redirect `www` and HTTP to it in the final hosting/domain settings; avoid serving duplicate copies.

The current backend requires a Workers-compatible runtime and D1. A Namecheap domain can point to that runtime. Uploading this repository to ordinary Namecheap PHP/shared hosting alone will not deploy its server or database; a hosting migration needs a separate implementation and verification.

Before enabling indexing, replace or unpublish all demo work, confirm publication rights, use descriptive project names/categories, and supply concise, factual photo descriptions. Social/video privacy settings must permit public embeds. Private or login-restricted films cannot be promised video indexing. Provider thumbnails may expire; the optional search thumbnail should be a permanent public image of the same film. The actual upload date appears on its watch page. The admin's per-film search fields are under the existing video details; they do not require a separate photo gallery or cover override.

## Search and local discovery after launch

1. Verify the final domain in Google Search Console and Bing Webmaster Tools. Submit `/sitemap.xml`; inspect the homepage, one real category, one original project and one watch page. Review Google Rich Results Test results for complete film markup.
2. Run Lighthouse SEO and mobile performance on the public production domain. Aim for 90+ technical SEO, but record the actual score and remaining checks; a Lighthouse score is not a Google ranking, an indexing guarantee or an accessibility certification.
3. Establish an accurate Google Business Profile if eligible, using the client's real business/service area and contact information. Obtain genuine reviews and relevant links/credits from clients and event organisers. Do not invent an office or duplicate city pages.
4. Keep the name, business, domain and professional profiles consistent. Real, permission-cleared conference, summit and documentary projects will give search engines useful evidence beyond generic keywords.
5. Allow search crawlers at the final host/CDN, including Googlebot, Bingbot and OAI-SearchBot. The public wildcard robots rule permits them. AI training crawlers have separate controls; allowing search does not guarantee inclusion or recommendations. No `llms.txt`, hidden keyword blocks or special AI schema is needed.
6. Monitor indexing, video eligibility and Core Web Vitals after real traffic arrives. Review new uploads for descriptive metadata and accessibility, rather than adding keyword-heavy paragraphs to the design.

## Validation performed

- TypeScript validation and the existing portfolio, authentication and Workers/D1 runtime suites.
- SEO tests exercise private/public launch gating, canonical pagination, draft/demo exclusions, image discovery, safe JSON-LD, video-field validation, server-rendered players, crawlable links, and noindex response headers.
- Browser checks confirm the metadata, absence of new visible Abuja text, unchanged profile/film modal interactions, direct watch player and profile page.

## Primary references

- [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
- [Google generative AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google video SEO](https://developers.google.com/search/docs/appearance/video)
- [Google VideoObject requirements](https://developers.google.com/search/docs/appearance/structured-data/video)
- [Google canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Google structured-data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [Google local ranking guidance](https://support.google.com/business/answer/7091)
- [OpenAI crawler controls](https://developers.openai.com/api/docs/bots)
