# Film content update — 24 December 2026

The portfolio now has five supplied films. The corrected **PAN AFRICAN YOUTH FORUM 2026** replaces the old PAYF film at the existing `/work/payf-2026-highlights` project URL. **VOICES FROM THE HALLS 6** is a new published project under Documentaries at `/work/voices-from-the-halls-6`.

On 24 December the client reconfirmed the supplied PAYF excerpt for the revised full film and supplied a VOICES FROM THE HALLS 6 preview. Both now use matching silent 15-second hover clips. The documentary preview is 1920×1080 with streaming metadata first; its still cover is taken from the supplied clip. ASW, NSITF and the wedding film retain their own previews. Full Drive playback requires internet and visitor-accessible sharing permissions.

`data/client-film-updates.json` contains only the approved film changes. Public/admin portfolio reads apply them once to the hosted database. `npm run setup:local` applies the same changes after loading the existing seed, without replacing the profile or credentials. Subsequent owner edits and documentary removal are preserved. No schema migration or database reset is required.

For an existing laptop checkout, stop the development server and run:

```sh
git pull --ff-only origin main
npm run setup:local
npm run dev
```

Preserve uncommitted local changes before pulling. The documentary now has a bundled still cover for mobile and offline presentation. Full provider playback still requires internet. Neither new film uses substitute stock playback.

New preview mappings apply once through `data/client-film-previews.json`, only to their matching project and full-film URL. Existing custom clips/covers and later admin edits or removals are preserved. Desktop hover/focus loads the preview on demand; touch screens, reduced motion and data-saving modes retain still covers.
