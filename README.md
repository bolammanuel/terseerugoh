# TerseerUgoh — Photography & Film Portfolio

Portfolio source for DIRECTOR TEE MEDIA, with a private admin for projects, photos, films and studio settings. Includes the client's submitted profile and headshot; other media remains placeholder work pending delivery.

## Run on your laptop

Install Git and Node.js 22.13+ (Node.js 24 recommended), then run:

```sh
git clone https://github.com/bolammanuel/terseerugoh.git
cd terseerugoh
npm ci
npm run setup:local
npm run dev
```

Open [localhost:5173](http://localhost:5173). The setup command applies local database migrations and adds the current portfolio content. Rerunning it preserves existing local records. It does not connect to or change the live database.

For the local admin, open [the local sign-in page](http://localhost:5173/signin-with-chatgpt?return_to=/admin). The starter simulates sign-in as a development-only owner on localhost. This simulated sign-in is excluded from production builds.

Local database changes are stored in the ignored `.wrangler/state/` folder. Git pushes save source changes; they do not upload local database edits. `data/local-portfolio.json` contains the initial content snapshot used on a fresh setup.

## Check and build

```sh
npm run typecheck
npm test
npm run build
```

## Media and admin

- Manage collections under `/admin`; edit the profile and homepage showreel in studio settings.
- Photos can use secure image URLs. For direct Cloudinary uploads, copy `.dev.vars.example` to `.dev.vars` and enter the client's Cloudinary credentials. Keep that file out of Git.
- Films support YouTube, Vimeo, Instagram and LinkedIn's official embed URLs. Availability depends on the provider and the post's privacy settings.
- Hover previews use a separate direct HTTPS MP4/WebM clip. Social-post links belong in the full-film field. The bundled sample preview is demo footage.
- Video covers are automatic when the provider supplies a thumbnail, with an optional custom cover. Some providers may not supply thumbnails.

## Source and deployment

The current hosted review is at [the portfolio preview](https://stillframe-portfolio-emmanuel.emiderex.chatgpt.site). This GitHub repository is a source snapshot; pushing here does not automatically publish that preview.

The current application uses React, Vinext, a Cloudflare Worker and D1, with hosted ChatGPT authentication. It is not a static HTML export. Hosting the complete application on Namecheap shared hosting will require a compatible backend/database and authentication migration; uploading the source files alone is not a production deployment.

The intended domain is `terseerugoh.com`. This repository does not purchase or connect the domain.

After editing locally:

```sh
git add .
git commit -m "Update portfolio"
git push origin main
```

Runtime state, dependencies, builds and real credentials are excluded by `.gitignore`. The original framework notes are in [docs/SITES-STARTER.md](docs/SITES-STARTER.md).
