# Accessibility checkpoint — 13 December 2026

This branch is a recovery checkpoint, not a completed release or a WCAG 2.2 AA conformance claim. The coding environment went offline during the last browser check. The changes were recovered from the working edits into this branch; source equivalence, final type checking, the production build and publication must be verified after recovery. The existing live review and GitHub main branch have not been updated by this checkpoint.

## Product changes

- Browser-native modal isolation for photo and film viewers, the information overlay, the admin editor and nested delete/discard confirmations.
- Escape, forward/reverse Tab handling, focus restoration and background scroll locking.
- A visible, persistent motion preference shared by hero animation, ambient previews, hover clips and CSS transitions; hover-to-pause is retained.
- Meaningful descriptions for bundled sample photos, plus editable per-photo descriptions in the admin.
- Optional film titles, transcripts, caption-review records and audio-described video links, including showreel settings. Caption-review flags record the owner's check; they do not generate captions or certify a film.
- Additive database migration 0003_accessibility.sql with an empty-JSON default; existing project media remains unchanged.
- Matching visible/accessibility names for project cards and edit controls, labelled fields, corrected landmarks and page titles, and clearer focus/field contrast.
- Mobile editor fields and confirmation actions reflow into one column. Save notices persist until dismissed.
- Remote binding sessions disabled in the development Vite configuration.

## Checks observed before the environment failure

| Screen or interaction | Observed result |
| --- | --- |
| Homepage | axe scan: 0 detected violations; image/overlay contrast required manual review |
| Work page | axe scan: 0 detected violations; image/overlay contrast required manual review |
| Admin project list | axe scan: 0 detected violations, no incomplete checks |
| Admin studio settings, accessibility section expanded | axe scan: 0 detected violations, no incomplete checks |
| Mobile film editor | axe scan: 0 detected violations; some contrast checks incomplete |
| Delete and nested discard confirmations | Initial non-destructive focus, trapped forward/reverse Tab, and Escape observed; confirmation scan reported 0 violations |
| Photo viewer | Arrow navigation, Escape closure and return to the originating photo control observed |
| Films/Photos switch | Keyboard arrow selection and focus followed the selected media tab |
| Mobile work page and admin list | In a 320px iframe viewport, document client/scroll widths both 303px with the scrollbar reserved; no horizontal overflow observed |
| Mobile modal | Dialog client/scroll widths both 288px in the narrow viewport |
| Motion preference | Paused state survived page navigation; motion controls stayed available |
| API regression suite and TypeScript checks | Earlier working revisions passed; repeat against this recovered branch |

Core contrast calculations against the specified solid backgrounds:
- Muted text #a3a69b on #111311: 7.54:1.
- Field border #69765f against #151a12: 3.67:1.
- Placeholder #a6b29d against #151a12: 7.97:1.
- Focus colour #c5ce9c against #151a12: 10.67:1.

The browser fixtures were development-only and used memory, not the client's live projects. The temporary audit harness and its dependency changes are not included in this recovery checkpoint. Browser observations are not equivalent to testing with VoiceOver or NVDA.

## Required before merging and publishing

1. Restore the coding workspace and compare this recovery branch with the retained working files.
2. Run npm ci, npm run setup:local, npm run typecheck, npm test and npm run build.
3. Repeat the final editor form-error/focus check and the mobile photo-editor scan after the last label and landmark fixes.
4. Review overlay contrast with the final client media; test text resizing, keyboard-only flows and a real screen reader.
5. Verify production D1 migration packaging and deploy to the existing owner-private review, preserving its access policy.
6. After a successful private deployment, merge/sync the verified change into GitHub main and check the live portfolio and admin.

The client still needs to supply and review the final photographs, meaningful descriptions, captions, transcripts and any necessary audio descriptions. Third-party video players and the completed media must be checked before any site-wide conformance claim.
