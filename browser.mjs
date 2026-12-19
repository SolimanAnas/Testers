import { chromium } from "playwright";
import assert from "node:assert/strict";
process.env.PORT = "3037";
process.env.DB = ":memory:";
process.chdir("dist");
const { server, catalog, db } = await import("./dist/server.mjs");
server.listen(3037, "127.0.0.1");
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  const url = "http://127.0.0.1:3037";
  await page.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(url + "/")
      ? r.continue()
      : r.abort(),
  );
  page.on("pageerror", console.error);
  for (const slug of ["neon-rail", "number-clash"]) {
    await page.goto(url + "/" + slug + "?lang=en");
    await page.waitForSelector(".tile");
    assert.deepEqual(await page.locator(".tile b").allTextContents(), [
      "Diwan",
      "Neon Rail",
      "Number Clash",
    ]);
    assert.deepEqual(await page.locator("aside b").allTextContents(), [
      "Zad Al-Muslim",
      "Diwan",
      "SmartCare",
    ]);
    assert(await page.isChecked("[value=" + slug + "]"));
  }
  await page.goto(url + "/diwan?utm_source=youtube&utm_campaign=duel");
  await page.waitForSelector(".tile");
  assert(await page.isChecked("[value=diwan]"));
  await page.click("[value=neon-rail]");
  for (const lang of ["ar", "en"]) {
    if (lang === "en") await page.click("#switch");
    assert.equal(await page.locator(".app-icon").count(), 6);
    await page
      .locator(".app-icon")
      .evaluateAll((images) =>
        Promise.all(
          images.map((img) => /** @type {HTMLImageElement} */ (img).decode()),
        ),
      );
    assert.equal(await page.locator(".tile input:checked").count(), 2);
    assert(page.url().includes("youtube"));
    for (const width of [320, 360, 390, 430, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      await page.screenshot({
        path: "../screenshots/" + lang + width + ".png",
        fullPage: true,
      });
    }
  }
  await page.setViewportSize({ width: 320, height: 360 });
  await page.fill("#email", "a".repeat(61) + "@example.com");
  await page.screenshot({ path: "../screenshots/short.png" });
  await page.click("#send");
  await page.waitForSelector("[role=alert]:not(:empty)");
  await page.check("#consent");
  await page.click("#send");
  await page.click("a.primary");
  await page.click("#confirm");
  await page.waitForSelector("[data-kind=opt]");
  await page.click("[data-kind=feedback]");
  await page.waitForSelector("#demo:not(:empty)");
  await page.goto(url);
  await page.waitForSelector(".tile");
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.screenshot({ path: "../screenshots/home.png", fullPage: true });
  for (const [mode, word] of [
    ["approval", "wait for approval"],
    ["list", "Play Console"],
    ["upcoming", "Waitlisted"],
    ["closed", "Closed"],
  ]) {
    catalog[0].mode = mode;
    await page.goto(url + "/diwan?lang=en");
    await page.waitForSelector("#email");
    if (mode === "closed") {
      assert(await page.isDisabled("[value=diwan]"));
      continue;
    }
    await page.fill("#email", mode + "@example.com");
    await page.check("#consent");
    await page.click("#send");
    await page.click("a.primary");
    await page.click("#confirm");
    await page.getByText(word, { exact: false }).first().waitFor();
  }
  catalog[0].mode = "group";
  const call = async (route, data) =>
    (
      await page.request.post(url + "/" + route, {
        headers: { Origin: url },
        data,
      })
    ).json();
  const proof = await call("challenge", {});
  const { mail } = await call("request", {
    ...proof,
    action: "signup",
    apps: ["diwan"],
    address: "race@example.com",
    trap: "",
    consent: true,
  });
  const replies = await Promise.all(
    [1, 2].map(() =>
      call("confirm", { action: "signup", token: mail.split("#")[1] }),
    ),
  );
  assert.equal(replies.filter((r) => r.error === "expired").length, 1);
  assert.equal(
    db
      .prepare("select count(*) n from jobs where email='race@example.com'")
      .get().n,
    1,
  );
  console.log("Browser passed");
} finally {
  server.close();
  await browser.close();
}
