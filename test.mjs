import test from "node:test";
import assert from "node:assert/strict";
process.env.DB = ":memory:";
const { db, api, worker, catalog, steps } = await import("./server.mjs");
const request = (name, extra = {}) =>
  api("/request", {
    ...api("/challenge", {}),
    apps: ["diwan", "neon-rail"],
    consent: true,
    action: "signup",
    trap: "",
    address: name + "@example.com",
    ...extra,
  });
const verify = ({ mail }) =>
  api("/confirm", {
    token: mail.split("#")[1],
    action: new URL(mail, "http://localhost").searchParams.get("action"),
  });
const n = (table) => db.prepare("select count(*) n from " + table).get().n;
test("validation and throttling", () => {
  for (const b of [
    { consent: false },
    { apps: ["bad"] },
    { address: "x" },
    { trap: "spam" },
    { proof: "bad" },
  ])
    assert(request("bad", b).error);
  for (let i = 0; i < 3; i++) assert(request("limit").mail);
  assert.equal(request("limit").error, "limit");
});
test("expired token", () => {
  const r = request("old");
  db.exec("UPDATE pending SET expires=1");
  assert(verify(r).error);
});
test("concurrent confirmation, replay and duplicate request", async () => {
  const r = request("Test+demo");
  const results = await Promise.all(
    [r, r, request("test+demo")].map(async (x) => {
      await Promise.resolve();
      return verify(x);
    }),
  );
  assert.equal(results.filter((x) => x.error).length, 1);
  assert.equal(n("testers"), 1);
  assert.equal(n("jobs"), 1);
  assert.equal(n("selections"), 2);
  worker(true);
  assert.equal(n("jobs"), 1);
  worker(false, Date.now() + 31000);
  assert.equal(n("jobs"), 0);
  const more = request("test+demo", { apps: ["number-clash"] });
  assert.equal(n("selections"), 2);
  verify(more);
  assert.equal(n("selections"), 3);
});
for (const action of ["withdraw", "delete"])
  test(action, () => {
    verify(request(action));
    const old = request(action);
    verify(request(action, { action }));
    assert(verify(old).error);
    assert.equal(n("testers"), 1);
    assert.equal(n("jobs"), 1);
  });
test("mode fallback", () => {
  for (const mode of ["group", "approval", "closed", "upcoming", "list"])
    assert.equal(steps({ ...catalog[0], mode }).mode, mode);
  assert.equal(
    steps({ ...catalog[0], opt: "https://example.com" }).mode,
    "upcoming",
  );
});
