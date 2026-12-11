import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const runtime = resolve(root, ".sites-runtime");
mkdirSync(runtime, { recursive: true });
const configPath = resolve(runtime, "wrangler.local.json");
const seedPath = resolve(runtime, "local-seed.sql");
const seed = JSON.parse(readFileSync(resolve(root, "data/local-portfolio.json"), "utf8"));
const config = {
  name: "terseerugoh-local",
  main: resolve(root, "worker/index.ts"),
  compatibility_date: "2026-05-15",
  compatibility_flags: ["nodejs_compat"],
  d1_databases: [{
    binding: "DB", database_name: "site-creator-d1",
    database_id: "00000000-0000-4000-8000-000000000000",
    migrations_dir: resolve(root, "drizzle"),
  }],
};
const quote = value => "'" + String(value).replaceAll("'", "''") + "'";
const statements = [
  "INSERT OR IGNORE INTO studio_owner (key,user_id) VALUES ('owner','local_seedy');",
  "INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('initialized','true');",
  `INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('profile',${quote(JSON.stringify(seed.settings))});`,
  ...seed.projects.map(p => {
    const values = [p.id,p.title,p.category,p.description,p.location,p.year,p.cover,
      JSON.stringify(p.images),JSON.stringify(p.videos),JSON.stringify(p.filmPreviews || {}),
      p.published ? 1 : 0,p.position,p.demo ? 1 : 0];
    return `INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo) VALUES (${values.map(quote).join(",")});`;
  }),
];
writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
writeFileSync(seedPath, statements.join("\n") + "\n");
if (process.argv.includes("--dry-run")) {
  console.log("Prepared local database configuration and seed SQL. No database was changed.");
  process.exit(0);
}
const wrangler = resolve(root, "node_modules/wrangler/bin/wrangler.js");
const options = ["--local", "--config", configPath, "--persist-to", resolve(root, ".wrangler/state")];
for (const args of [
  ["d1", "migrations", "apply", "DB", ...options],
  ["d1", "execute", "DB", "--file", seedPath, ...options],
]) {
  const result = spawnSync(process.execPath, [wrangler, ...args], {
    cwd: root, stdio: "inherit", env: {...process.env, CI: "1", WRANGLER_SEND_METRICS: "false"},
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log("Local portfolio ready. Existing local records were preserved. Run npm run dev.");
