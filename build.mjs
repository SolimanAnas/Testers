import { cpSync, mkdirSync, copyFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
for (const f of [
  "index.html",
  "style.css",
  "app.js",
  "server.mjs",
  "sky.svg",
  "migration.sql",
])
  copyFileSync(f, "dist/" + f);

cpSync("icons", "dist/icons", { recursive: true });
