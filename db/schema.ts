import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(), title: text("title").notNull(), category: text("category").notNull(),
  description: text("description").notNull().default(""), location: text("location").notNull().default(""),
  year: text("year").notNull(), cover: text("cover").notNull(),
  images: text("images").notNull().default("[]"), videos: text("videos").notNull().default("[]"),
  filmPreviews: text("film_previews").notNull().default("{}"),
  accessibility: text("accessibility").notNull().default("{}"),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  position: integer("position").notNull().default(0), demo: integer("demo", { mode: "boolean" }).notNull().default(false),
});
export const studioSettings = sqliteTable("studio_settings", { key: text("key").primaryKey(), value: text("value").notNull() });
export const studioOwner = sqliteTable("studio_owner", { key: text("key").primaryKey(), userId: text("user_id").notNull() });

export const videoCovers = sqliteTable("video_covers", {
  videoUrl: text("video_url").primaryKey(), thumbnailUrl: text("thumbnail_url").notNull(),
  expiresAt: integer("expires_at").notNull(),
});
