import { cpSync, mkdirSync, copyFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
for (const f of [
  "index.html",
  "style.css",
  "social-preview.jpg",
  "app.js",
  "server.mjs",
  "migration.sql",
  "manifest.webmanifest",
  "pwa.js",
  "sw.js",
  "offline.html",
  "offline.css",
])
  copyFileSync(f, "dist/" + f);

cpSync("icons", "dist/icons", { recursive: true });
cpSync("vendor", "dist/vendor", { recursive: true });
