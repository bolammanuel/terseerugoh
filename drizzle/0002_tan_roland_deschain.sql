CREATE TABLE `video_covers` (
	`video_url` text PRIMARY KEY NOT NULL,
	`thumbnail_url` text NOT NULL,
	`expires_at` integer NOT NULL
);
