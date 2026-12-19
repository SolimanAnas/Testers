import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
export const db = new DatabaseSync(process.env.DB || "demo.sqlite");
db.exec(readFileSync("migration.sql", "utf8"));
const run = (sql, ...args) => db.prepare(sql).run(...args);
const hash = (s) => createHash("sha256").update(s).digest("hex");
const random = () => randomBytes(32).toString("hex");
const secret = random();
const group = "https://groups.google.com/g/example-diwan";
export const catalog = [
  {
    slug: "diwan",
    name: ["ديوان", "Diwan"],
    copy: ["سجال شعري تفاعلي", "Duel in poetry"],
    task: [
      "العب سجالًا واحفظ بيتًا. هل وجدته مجددًا؟",
      "Play a duel and save a verse. Could you find it again?",
    ],
    mode: "group",
    group,
    opt: "https://play.google.com/apps/testing/example.diwan",
    store: "https://play.google.com/store/apps/details?id=example.diwan",
    feedback: "https://forms.gle/exampleDiwan",
  },
  {
    slug: "neon-rail",
    name: ["نيون ريل", "Neon Rail"],
    copy: ["تفادَ الحواجز", "Dodge walls at speed"],
    task: [
      "انطلق على السكة وتفادَ الحواجز. هل كان التوجيه سهلًا؟",
      "Steer around the rail to dodge walls. How responsive were the controls?",
    ],
    mode: "upcoming",
  },
  {
    slug: "number-clash",
    name: ["تحدي الأرقام", "Number Clash"],
    copy: ["مبارزة حسابية", "Duel in mental math"],
    task: [
      "العب جولة مع صديق على هاتف واحد. هل كان الفائز بكل نقطة واضحًا؟",
      "Play a round with a friend on one phone. Could you tell who scored each point?",
    ],
    mode: "list",
  },
];
export function steps(a) {
  const valid = (url, host) => {
    try {
      return new URL(url).origin === "https://" + host;
    } catch {
      return false;
    }
  };
  const active =
    ["group", "approval"].includes(a.mode) &&
    valid(a.group, "groups.google.com") &&
    valid(a.opt, "play.google.com") &&
    valid(a.store, "play.google.com");
  return {
    ...a,
    mode: active || ["closed", "list"].includes(a.mode) ? a.mode : "upcoming",
    actions: [
      ...(active ? ["group", "opt", "store"] : []),
      ...(valid(a.feedback, "forms.gle") ? ["feedback"] : []),
    ],
  };
}
function count(d, event) {
  for (const app of d.apps)
    run(
      "INSERT INTO metrics(app,source,campaign,event) VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET n=n+1",
      app,
      d.source,
      d.campaign,
      event,
    );
}
export function worker(fail = process.env.FAIL_BOT === "1", now = Date.now()) {
  for (const j of db
    .prepare("SELECT event,tries FROM jobs WHERE due<=?")
    .all(now)) {
    // Mock transport acknowledges locally. Never print the payload.
    if (!fail) run("DELETE FROM jobs WHERE event=?", j.event);
    else {
      const n = Number(j.tries) + 1;
      run(
        "UPDATE jobs SET tries=?,due=? WHERE event=?",
        n,
        n >= 5 ? null : now + 30000 * 2 ** (n - 1),
        j.event,
      );
      if (n >= 5) console.error("Mock delivery exhausted", j.event);
    }
  }
}
function cleanup() {
  run("DELETE FROM pending WHERE expires<=?", Date.now());
  run("DELETE FROM limits WHERE at<?", Date.now() - 3600000);
  run("DELETE FROM testers WHERE updated<?", Date.now() - 180 * 86400000);
}
function confirm(token, action) {
  const key = hash(action + token);
  db.exec("BEGIN IMMEDIATE");
  try {
    const p = db
      .prepare("SELECT * FROM pending WHERE hash=? AND expires>?")
      .get(key, Date.now());
    if (!p) {
      db.exec("ROLLBACK");
      return { error: "expired" };
    }
    const d = JSON.parse(String(p.data)),
      email = p.email,
      now = Date.now();
    run("DELETE FROM pending WHERE hash=?", key);
    if (d.action !== "signup") {
      run("DELETE FROM pending WHERE email=?", email);
      run("DELETE FROM testers WHERE email=?", email);
    } else {
      const consent = JSON.stringify({ ...d, address: undefined, version: 1 });
      run(
        "INSERT INTO testers VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET updated=excluded.updated,future=coalesce(excluded.future,future)",
        email,
        d.address,
        d.future ? consent : null,
        now,
      );
      const fresh = d.apps.filter(
        (app) =>
          run(
            "INSERT OR IGNORE INTO selections VALUES(?,?,?,?)",
            email,
            app,
            consent,
            now,
          ).changes,
      );
      if (fresh.length) {
        count({ ...d, apps: fresh }, "verified");
        run(
          "INSERT INTO jobs(event,email,message,due) VALUES(?,?,?,?)",
          random(),
          email,
          [
            "New verified signup",
            d.address,
            fresh.join(", "),
            d.source + " · " + d.campaign,
            d.lang,
            "Email verified",
          ].join("\n"),
          now,
        );
      }
    }
    db.exec("COMMIT");
    return {
      ...d,
      address: undefined,
      apps: catalog.filter((a) => d.apps.includes(a.slug)).map(steps),
    };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const allowed = (s, list) => (list.includes(s) ? s : list[0]);
export function api(path, b, ip = "local") {
  cleanup();
  if (path === "/confirm") return confirm(b.token, b.action);
  const apps = catalog
    .filter(
      (a) =>
        Array.isArray(b.apps) && b.apps.includes(a.slug) && a.mode !== "closed",
    )
    .map((a) => a.slug);
  const source = allowed(b.source, ["direct", "youtube", "instagram"]),
    campaign = allowed(b.campaign, ["none", "duel", "launch"]);
  const lang = b.lang === "en" ? "en" : "ar";
  const data = { apps, source, campaign, lang };
  if (path === "/visit") {
    count(data, "visit");
    return {};
  }
  if (path === "/click") {
    const a = catalog.find((a) => a.slug === apps[0]);
    if (!a || !steps(a).actions.includes(b.kind)) return { error: "invalid" };
    count({ ...data, apps: [a.slug] }, b.kind + "Click");
    return { url: a[b.kind] };
  }
  if (path === "/challenge") {
    const issued = Date.now();
    return { issued, proof: hash(secret + ":" + ip + ":" + issued) };
  }
  if (
    !Number.isSafeInteger(b.issued) ||
    Math.abs(Date.now() - b.issued) > 600000 ||
    b.proof !== hash(secret + ":" + ip + ":" + b.issued)
  )
    return { error: "invalid" };
  if (
    path !== "/request" ||
    !["signup", "withdraw", "delete"].includes(b.action) ||
    b.trap !== "" ||
    typeof b.address !== "string"
  )
    return { error: "invalid" };
  const address = b.address.trim(),
    email = address.toLowerCase();
  if (
    email.length > 254 ||
    !/^[-a-z0-9_+.%]{1,64}@([a-z0-9-]+\.)+[a-z]{2,}$/i.test(email) ||
    email.includes("..")
  )
    return { error: "email" };
  if (b.action === "signup" && (!apps.length || b.consent !== true))
    return { error: "invalid" };
  const now = Date.now();
  for (const [value, max] of [
    [email, 3],
    [ip, 30],
  ]) {
    const id = hash(secret + value);
    if (
      Number(
        db.prepare("SELECT count(*) n FROM limits WHERE id=?").get(id).n,
      ) >= Number(max)
    )
      return { error: "limit" };
    run("INSERT INTO limits VALUES(?,?)", id, now);
  }
  const token = random();
  run(
    "INSERT INTO pending VALUES(?,?,?,?)",
    hash(b.action + token),
    email,
    JSON.stringify({
      ...data,
      apps: b.action === "signup" ? apps : [],
      action: b.action,
      address,
      future: b.future === true,
      requested: now,
    }),
    now + 900000,
  );
  if (b.action === "signup") count(data, "submission");
  return { mail: "/verify?lang=" + lang + "&action=" + b.action + "#" + token };
}
const port = Number(process.env.PORT || 3000);
export const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  try {
    if (req.headers.host !== "127.0.0.1:" + port) {
      res.writeHead(403);
      return res.end();
    }
    const path = new URL(req.url, "http://localhost").pathname;
    if (req.method === "POST") {
      if (
        req.headers.origin !== "http://" + req.headers.host ||
        req.headers["content-type"] !== "application/json"
      )
        throw Error();
      let input = "";
      for await (const c of req) {
        input += c;
        if (input.length > 4096) throw Error();
      }
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify(api(path, JSON.parse(input), req.socket.remoteAddress)),
      );
    } else if (path === "/catalog")
      res.end(
        JSON.stringify(
          catalog.map(({ slug, name, copy, task, mode }) => ({
            slug,
            name,
            copy,
            task,
            mode,
          })),
        ),
      );
    else {
      const file = {
        "/app.js": "text/javascript",
        "/style.css": "text/css",
        "/vendor/motion.js": "text/javascript",
        "/manifest.webmanifest": "application/manifest+json",
        "/pwa.js": "text/javascript",
        "/sw.js": "text/javascript",
        "/offline.html": "text/html",
        "/offline.css": "text/css",
        "/icons/beta-hub.svg": "image/svg+xml",
        "/icons/beta-hub-192.png": "image/png",
        "/icons/beta-hub-512.png": "image/png",
        "/icons/diwan.png": "image/png",
        "/icons/neon-rail.png": "image/png",
        "/icons/number-clash.svg": "image/svg+xml",
        "/icons/smartcare.png": "image/png",
        "/icons/zad-al-muslim.png": "image/png",
      };
      if (
        !Object.hasOwn(file, path) &&
        ![
          "/",
          "/verify",
          "/privacy",
          ...catalog.map((a) => "/" + a.slug),
        ].includes(path)
      ) {
        res.writeHead(404);
        return res.end();
      }
      res.setHeader(
        "Content-Type",
        (file[path] || "text/html") +
          (file[path]?.startsWith("image/") ? "" : "; charset=utf-8"),
      );
      res.end(readFileSync(file[path] ? path.slice(1) : "index.html"));
    }
  } catch {
    res.writeHead(400);
    res.end("{}");
  }
});
if (import.meta.main) {
  server.listen(port, "127.0.0.1");
  setInterval(() => {
    cleanup();
    worker();
  }, 10000);
}
