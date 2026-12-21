# Local review

Use Node.js 24. First clone/install needs internet. All commands run from the repository root.

## Before the meeting

1. Pull the latest code: `git pull --ff-only origin main`.
2. Install the locked dependencies: `npm ci`.
3. Run `npm run present` and open http://localhost:5173.
4. Open http://localhost:5173/admin and sign in with `.local/admin-access.txt`.
5. Check Home, The work, a project's Films/Photos tabs, image modal, Behind the lens and Contact.
6. Disconnect Wi-Fi and refresh those pages. Keep the terminal running during the presentation.

The offline build serves its JavaScript, fonts, existing sample photographs and two sample clips from this laptop. Client films show their own cover while offline; their full Drive players need internet. The explicitly labelled sample projects retain bundled sample playback. Connected mode (`npm run dev` or `npm run build` then `npm start`) uses the original provider players. Web links, social profiles, WhatsApp, email delivery and Cloudinary uploads still need their respective online service.

## Local admin and persistence

`npm run setup:local` applies migrations, adds missing seed content and creates a random local admin login only if none exists. Rerunning it preserves your project edits and password. The same local database is used by development and presentation modes.

The account is independent of the hosted review. To change it, sign in and open Admin access. If you change the password there, use that new password; the original generated credentials file is not automatically rewritten. If you forget the password, run:

```sh
npm run setup:local -- --reset-admin
```

This resets only the local login, signs out local sessions and writes a new password to `.local/admin-access.txt`. The file is private and ignored. Never send it to GitHub or use this review password for production.

Local data lives in `.wrangler/state/`; stop the server before copying that folder for a local backup. Deleting it deletes your local project/account edits. `data/local-portfolio.json` is only the initial seed. It is not automatically updated by admin edits. Git commits save source files, not the database.

Fresh local content includes the supplied profile/headshot, three real conference films and one real wedding film from Drive, plus nine sample projects. The sample film project includes four photos and two films. The showreel uses the supplied NSITF film and its own cover. Automatic playback needs a separate short MP4/WebM excerpt of that film. Media titles, descriptions and originals remain editable in admin. The app has no public admin navigation link.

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

After pulling updates, stop the old server and rerun `npm run present` to update local content and rebuild the presentation, or run `npm run setup:local` followed by `npm run dev` for connected playback. `npm start` alone serves the previous build. Existing admin credentials and project edits are preserved. The updates install the matching supplied excerpts and move starter photo collections to drafts once. The new lens hero is separate from project covers. The homepage preview and all four client hover clips work offline; full Drive films still need internet. Later custom preview URLs are preserved.

## Back up before moving to Codex or another folder

Run this on the laptop containing your actual admin edits, from the repository root, after stopping all local development/presentation servers with Ctrl+C. It creates a private sibling folder outside Git and preserves credentials.

```sh
backup_dir="../terseerugoh-local-backup-$(date +%Y%m%d-%H%M%S)"
umask 077
mkdir -p "$backup_dir/.wrangler"
if [ -d .wrangler/state ]; then
  cp -R .wrangler/state "$backup_dir/.wrangler/"
fi
if [ -d .local ]; then
  cp -R .local "$backup_dir/"
fi
if [ -f .dev.vars ]; then
  cp .dev.vars "$backup_dir/"
fi
echo "Local backup folder: $backup_dir"
```

Keep this backup private: it contains account/database information and may contain secrets. Privately copy any other ignored environment files you use as well. Save or commit source/assets separately after checking `git status`; the commands above back up runtime state, not uncommitted source files or the remote hosted database.

Opening the same folder in Codex keeps using the same local files. For a fresh clone/worktree, restore the saved `.wrangler/state/`, `.local/` and `.dev.vars` to matching paths while the server is stopped. Back up existing destination state before restoring. Run `npm ci` as needed, then `npm run setup:local` and `npm run dev`. Setup preserves an existing account and project edits; do not use `--reset-admin` simply to move a project.

The hosted review needs its own backup/recovery process; copying laptop state does not back it up.

## GitHub Codespaces

The dev container pins Node 24, runs `npm ci` and `npm run setup:local`, and forwards port 5173. Run `npm run present`, then open port 5173 in the Ports panel. Keep port visibility private. Use the same `.local/admin-access.txt` in that codespace for its own local login.

Codespaces is an online development environment. The downloaded/cloned laptop project is the offline presentation option. A clone ZIP by itself does not contain installed dependencies or a built presentation: complete the first setup before going offline.
