# Using the portfolio studio

## Add a film from Google Drive

1. In Drive, open **Share → General access → Anyone with the link**, with **Viewer** access. Check that the file plays in a signed-out browser.
2. Copy its sharing link. In the studio, open a project, choose **Films**, paste the link under **Full video link**, then select **Add film**.
3. **Save draft** keeps it private. **Publish project** makes it visible in the portfolio.

The studio converts a supported Drive sharing link into the file's `/preview` player URL. The complete film stays in Drive and plays inside the portfolio. Replacing the full film and replacing its hover preview are separate actions.

## Hover previews

A preview is a separate short excerpt. After adding the full film, use **Add preview video** underneath that film:

- **Drive:** paste the excerpt's sharing link into **Preview Drive link**, then select **Import preview**. The file must allow anyone with its link to view/download it.
- **Device:** select **Upload preview** and choose an MP4, MOV or WebM file.

Use a source clip under 50 MB. The importer keeps its first 15 seconds, removes sound, fits the complete frame within 1280 × 720 and stores a lightweight MP4 in the connected Cloudinary account. Watch the result in the editor, then **Save draft** or **Publish project**. A failed or cancelled import keeps the existing preview. Replacing/removing a preview does not delete its original media.

Drive can block downloads when sharing restrictions, quotas or a download-confirmation page cannot be resolved. Use **Upload preview** from your device in that case. Do not paste a multi-gigabyte full film into the preview importer.

Uploads and imports require the one-time Cloudinary connection. Until configured, the admin shows a connection message and disables those controls; existing previews keep working. **Use a video file URL** remains available for an existing direct MP4/WebM address. Normal client uploads/imports fill that address automatically and require no code access.

All five current films have their own approved excerpts. On desktop, the project card plays its excerpt on hover and stops on exit. Touch screens keep the cover still. The homepage showreel has the same import/upload controls under **Studio details → Automatic preview**; select **Save studio details** afterwards.

## Covers

The portfolio uses the project's chosen cover first. When no custom cover is set, it asks the video provider for a thumbnail; availability and the selected frame depend on that provider.

To choose another still, expand **Cover image** and paste a direct image URL. For photo projects, select **Use as cover** on a photograph. A cover changes the project card; it does not change the homepage lens image or the full film.

## Photos and Cloudinary

Once connected, choose **Photos → Add photographs** inside a project. Supported images are JPG, PNG, WebP and AVIF, up to 10 MB each. Choose a cover, order the photographs, and add short descriptions before publishing. Existing direct image URLs also work.

Removing a project from the studio keeps its original Drive films and Cloudinary photographs.

## Reviews

Open **Reviews → Add review**. Enter the client's actual feedback and name; a role/company and public email are optional. **Save draft** keeps it private. **Publish review** displays it on the homepage. Edit a published entry and choose **Save draft** to hide it again, or **Remove review** to delete it after confirmation.

The Reviews section stays in its original position below Stories in focus. Until a real review is published, it shows the original sample layout, with “Client Full Name” and non-clickable example emails. Publishing feedback replaces all samples automatically; drafts stay private. Reviews do not require Cloudinary or a code deployment after saving. Keep to feedback approved by the reviewer for public display.

## Account

Use **Admin access** to change the studio login. Password changes require the current password and sign out other sessions. Keep login details private.

Developer setup: [Cloudinary connection](CLOUDFLARE-DEPLOYMENT.md#connect-cloudinary-for-photo-uploads).
