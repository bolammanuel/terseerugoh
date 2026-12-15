# Handover status

The portfolio is ready for design review with the client's name, biography, contact links and headshot. Project photographs and films remain sample content pending delivery.

## Review on a laptop

Follow [README.md](README.md) and [docs/LOCAL-REVIEW.md](docs/LOCAL-REVIEW.md). Use `npm run present` for a local offline review. The local admin uses its own random username/password, stored in the ignored `.local/admin-access.txt`. Local edits stay in `.wrangler/state/`; neither GitHub nor the hosted database is modified by local admin changes.

## Before public delivery

- Resolve deployment: the application is a Cloudflare Worker with D1. Namecheap can hold the domain, but Namecheap shared hosting cannot run this backend unchanged.
- Replace/unpublish sample projects; obtain the client's approved images, films and real showreel.
- Connect the client's Cloudinary account and verify permitted video embeds. External services need internet; social links are not downloadable hover clips.
- Create/test the client's production admin account on the final HTTPS domain. Local review credentials are not production credentials.
- Connect `terseerugoh.com`; confirm canonical host, HTTPS, indexing and sitemap submission. See [SEO readiness](docs/SEO-READINESS.md).
- Review final alt text, captions, transcripts, contrast, keyboard/screen-reader behaviour and mobile performance. See [accessibility notes](docs/ACCESSIBILITY.md).
- Agree database/media backup, recovery and account ownership. GitHub only backs up committed source/assets.

## Secrets

Copy `.dev.vars.example` to `.dev.vars` for optional local Cloudinary credentials. Never commit `.dev.vars`, `.env*`, `.local/`, `.wrangler/`, real access credentials or production database exports.

The existing hosted review remains at https://stillframe-portfolio-emmanuel.emiderex.chatgpt.site. This GitHub cleanup does not change its audience or publish a new hosted version. Source and database updates must be deployed/synchronised deliberately.
