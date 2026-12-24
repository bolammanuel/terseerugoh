# Film content update — 24 December 2026

The portfolio now has five supplied films. The corrected **PAN AFRICAN YOUTH FORUM 2026** replaces the old PAYF film at the existing `/work/payf-2026-highlights` project URL. **VOICES FROM THE HALLS 6** is a new published project under Documentaries at `/work/voices-from-the-halls-6`.

Matching hover excerpts for these two films are pending. The old PAYF hover excerpt is detached from the revised full film. ASW, NSITF and the wedding film retain their own previews. Full Drive playback requires internet and visitor-accessible sharing permissions.

`data/client-film-updates.json` contains only the approved film changes. Public/admin portfolio reads apply them once to the hosted database. `npm run setup:local` applies the same changes after loading the existing seed, without replacing the profile or credentials. Subsequent owner edits and documentary removal are preserved. No schema migration or database reset is required.

For an existing laptop checkout, stop the development server and run:

```sh
git pull --ff-only origin main
npm run setup:local
npm run dev
```

Preserve uncommitted local changes before pulling. The documentary uses an automatic online video cover; offline presentation shows an internet-required state until a cover is supplied. Neither new film uses substitute stock playback.
