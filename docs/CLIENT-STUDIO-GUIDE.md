# Using the portfolio studio

## Add a film from Google Drive

1. In Drive, open **Share → General access → Anyone with the link**, with **Viewer** access. Check that the file plays in a signed-out browser.
2. Copy its sharing link. In the studio, open a project, choose **Films**, paste the link under **Video link**, then select **Add film**.
3. **Save draft** keeps it private. **Publish project** makes it visible in the portfolio.

The studio converts a supported Drive sharing link into the file's `/preview` player URL. The complete film stays in Drive and plays inside the portfolio. Replacing the full film and replacing its hover preview are separate actions.

## Hover previews

A hover preview is a separate short, silent MP4 or WebM file. Expand **Hover preview** in the film editor to replace its direct file URL. A Drive sharing/player link belongs in **Video link**, rather than this field.

All five current films have their own approved excerpts. On desktop, the project card plays its excerpt on hover and stops on exit. Touch screens keep the cover still. The homepage showreel has its own **Automatic preview** setting under **Studio details**.

## Covers

The portfolio uses the project's chosen cover first. When no custom cover is set, it asks the video provider for a thumbnail; availability and the selected frame depend on that provider.

To choose another still, expand **Cover image** and paste a direct image URL. For photo projects, select **Use as cover** on a photograph. A cover changes the project card; it does not change the homepage lens image or the full film.

## Photos and Cloudinary

Once connected, choose **Photos → Add photographs** inside a project. Supported images are JPG, PNG, WebP and AVIF, up to 10 MB each. Choose a cover, order the photographs, and add short descriptions before publishing. Existing direct image URLs also work.

Removing a project from the studio keeps its original Drive films and Cloudinary photographs.

## Account

Use **Admin access** to change the studio login. Password changes require the current password and sign out other sessions. Keep login details private.

Developer setup: [Cloudinary connection](CLOUDFLARE-DEPLOYMENT.md#connect-cloudinary-for-photo-uploads).
