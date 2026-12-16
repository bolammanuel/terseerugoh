# Local review

Use Node.js 24. First clone/install needs internet. All commands run from the repository root.

## Before the meeting

1. Pull the latest code: `git pull --ff-only`.
2. Install the locked dependencies: `npm ci`.
3. Run `npm run present` and open http://localhost:5173.
4. Open http://localhost:5173/admin and sign in with `.local/admin-access.txt`.
5. Check Home, The work, a project's Films/Photos tabs, image modal, Behind the lens and Contact.
6. Disconnect Wi-Fi and refresh those pages. Keep the terminal running during the presentation.

The offline build serves its JavaScript, fonts, existing sample photographs and two sample clips from this laptop. Opening a film shows a labelled offline sample; it is not a download of the linked client's film. Connected mode (`npm run dev` or `npm run build` then `npm start`) uses the original provider players. Web links, social profiles, WhatsApp, email delivery and Cloudinary uploads still need their respective online service.

## Local admin and persistence

`npm run setup:local` applies migrations, adds missing seed content and creates a random local admin login only if none exists. Rerunning it preserves your project edits and password. The same local database is used by development and presentation modes.

The account is independent of the hosted review. To change it, sign in and open Admin access. If you change the password there, use that new password; the original generated credentials file is not automatically rewritten. If you forget the password, run:

```sh
npm run setup:local -- --reset-admin
```

This resets only the local login, signs out local sessions and writes a new password to `.local/admin-access.txt`. The file is private and ignored. Never send it to GitHub or use this review password for production.

Local data lives in `.wrangler/state/`; stop the server before copying that folder for a local backup. Deleting it deletes your local project/account edits. `data/local-portfolio.json` is only the initial seed. It is not automatically updated by admin edits. Git commits save source files, not the database.

Fresh local content includes the supplied profile/headshot, three real conference films and one real wedding film from Drive, plus nine sample projects. The sample film project includes four photos and two films. The showreel and hover clips are bundled samples. Media titles, descriptions and originals remain editable in admin. The app has no public admin navigation link.

## Commands

| Command | Result |
|---|---|
| `npm run present` | Prepare local data, build the offline version and serve port 5173 |
| `npm run build:offline` | Build the offline version without starting a server |
| `npm start` | Serve the last build; the build determines online/offline player behaviour |
| `npm run dev` | Develop with normal external players |
| `npm run dev:offline` | Develop with bundled sample playback |
| `npm run typecheck` | Check TypeScript |
| `npm test` | Run portfolio, authentication, Workers/D1 and SEO regression checks |
| `npm run test:local` | Run the built offline app in an isolated Worker; check pages, local login, a saved/restored edit, logout, assets and video delivery |

Use Ctrl+C to stop a server. If port 5173 is busy, stop the older terminal session first.

## GitHub Codespaces

The dev container pins Node 24, runs `npm ci` and `npm run setup:local`, and forwards port 5173. Run `npm run present`, then open port 5173 in the Ports panel. Keep port visibility private. Use the same `.local/admin-access.txt` in that codespace for its own local login.

Codespaces is an online development environment. The downloaded/cloned laptop project is the offline presentation option. A clone ZIP by itself does not contain installed dependencies or a built presentation: complete the first setup before going offline.
