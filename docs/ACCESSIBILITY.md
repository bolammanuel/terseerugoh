# Accessibility release — 13 December 2026

This release improves accessibility across the portfolio and admin. It is not a WCAG 2.2 AA conformance certification.

## Changes

- Native modal isolation for photos, films, information panels, the project editor and nested confirmations. Keyboard focus stays inside the active modal; Escape closes it and focus returns to the opener.
- Visible keyboard focus, labelled fields, clearer field boundaries, corrected landmarks, page titles and control names.
- The system reduced-motion preference is shared by hero animation, hover previews, ambient clips and CSS transitions. The hero retains hover-to-pause. The separate hero/footer pause controls were removed at the client's request; old browser-stored pause settings no longer override motion.
- Editable photo descriptions and optional film titles, transcripts, caption-review records and audio-described video links, including showreel settings. The caption flag records an owner's review; captions must be provided through the video platform.
- Mobile editor fields and confirmation buttons reflow. Notices remain available until dismissed.
- An additive database column with an empty-JSON default. Existing projects, media, branding and owner permissions are preserved.

## Validation

The recovered source passed TypeScript checking, the API/data regression suite, the production build and whitespace checks. Tests cover metadata persistence and validation, private drafts, owner permissions, origin checks, media validation, bounded gallery pagination and a 2,400-photo catalogue. All four schema migrations applied successfully to a fresh local test database; the deployment includes migration 0003.

The final local browser smoke check confirmed native modal isolation, Tab containment, Escape closure, return to the originating control and the visible motion preference.

Earlier browser checks in the same accessibility work observed:

| Area | Result |
| --- | --- |
| Home and work catalogue | axe: zero detected violations; image-overlay contrast required manual review |
| Admin project list and studio settings | axe: zero detected violations, no incomplete checks |
| Mobile film editor | axe: zero detected violations; some contrast checks incomplete |
| Delete and nested discard confirmations | Non-destructive initial focus, forward/reverse Tab containment and Escape cancellation |
| Photo viewer and media tabs | Arrow navigation, selected-tab focus, Escape and return to the originating photo |
| Narrow work/admin layouts | No horizontal overflow in the tested 320px iframe viewport |

The bundled sample-photo descriptions were reviewed against the images. Solid-background contrast calculations: muted text 7.54:1, field borders 3.67:1, placeholder text 7.97:1, focus colour 10.67:1.

## Remaining review

- The current hero has hover-to-pause and system reduced-motion support, but no persistent in-page pause control. Hover-only pausing does not satisfy WCAG 2.2.2 for continuous automatic motion. This remains a conformance gap in the requested design.

- Complete a real VoiceOver/NVDA review and manual text-resizing checks. Automated scans and keyboard smoke tests do not replace these.
- Repeat the final admin form-error/focus and mobile photo-editor scan; the earlier session ended before their final results were captured.
- Review final client photos, descriptions, captions, transcripts, audio descriptions and contrast over replacement images. Third-party players also need review with the completed media.

Browser test fixtures used local memory or a local test database, not the client's production projects. Temporary audit fixtures and dependencies are excluded from the release. Development uses local bindings with remote binding sessions disabled.
