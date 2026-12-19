import { animate, stagger, inView } from "./vendor/motion.js";
const $ = (s) => /** @type {any} */ (document.querySelector(s)),
  main = $("main"),
  q = new URLSearchParams(location.search),
  path = location.pathname;
const assets = new URL(".", import.meta.url);
const pagesPilot = assets.pathname === "/Testers/";
const signupForm =
  "https://docs.google.com/forms/d/e/1FAIpQLSdmbYJryrzkF9qht0QmTEimTmsWgGbzD1g58VQl4cZaGR6lBQ/viewform?usp=header";
const pilotApps = [
  {
    slug: "diwan",
    name: ["ديوان", "Diwan"],
    copy: ["سجال شعري تفاعلي", "Duel in poetry"],
  },
  {
    slug: "neon-rail",
    name: ["نيون ريل", "Neon Rail"],
    copy: ["تفادَ الحواجز", "Dodge walls at speed"],
  },
  {
    slug: "number-clash",
    name: ["تحدي الأرقام", "Number Clash"],
    copy: ["مبارزة حسابية", "Duel in mental math"],
  },
];
const iconSrc = (slug) =>
  new URL(`icons/${slug}.${slug === "number-clash" ? "svg" : "png"}`, assets)
    .href;
let en = q.get("lang") === "en",
  action = path === "/privacy" ? "withdraw" : "signup";
const t = (ar, eng) => (en ? eng : ar),
  loc = (a) => a[+en],
  apps = pagesPilot ? pilotApps : await fetch("/catalog").then((r) => r.json()),
  featured = apps.find((a) => "/" + a.slug === path);
let selected = featured && featured.mode !== "closed" ? [featured.slug] : [],
  result,
  mail,
  token = location.hash.slice(1);
const post = async (route, extra = {}) =>
  (
    await fetch("/" + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: q.get("utm_source"),
        campaign: q.get("utm_campaign"),
        apps: selected,
        lang: en ? "en" : "ar",
        ...extra,
      }),
    })
  ).json();
if (!pagesPilot && (path === "/" || featured))
  post("visit", { apps: featured ? [featured.slug] : apps.map((a) => a.slug) });
const svg = (body, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const globe = svg(
  '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12H22"/>',
  17,
);
const envelope = svg(
  '<rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/>',
);
const appIcon = (slug) =>
  `<img class="app-icon" alt="" src="${iconSrc(slug)}">`;
const button = (id, text) =>
  `<button class="primary" id="${id}">${text}</button>`;
const title = (head, sub) => `<section><h1>${head}</h1><p>${sub}</p></section>`;
const error = '<div role="alert" tabindex="-1"></div>';
function render() {
  stopHero();
  const root = document.documentElement;
  root.lang = en ? "en" : "ar";
  root.dir = en ? "ltr" : "rtl";
  $("#switch").innerHTML = globe + t("English", "العربية");
  $("#brand").href = new URL("?lang=" + root.lang, assets).href;
  if (pagesPilot) {
    $("footer").textContent = t(
      "تُجمع التسجيلات عبر نماذج Google.",
      "Signups are collected through Google Forms.",
    );
    main.innerHTML = `<article id="apps"><h2>${t("التطبيقات المتاحة للاختبار", "Apps you can test")}</h2><div class="tiles">${apps.map((a) => `<div class="tile">${appIcon(a.slug)}<b>${loc(a.name)}</b><small>${loc(a.copy)}</small></div>`).join("")}</div><p>${t("اختر التطبيقات في نموذج Google باستخدام الحساب الذي تستخدمه في متجر Play.", "Choose your apps in the Google Form using your Google Play account.")}</p><a class="primary" id="pilot-signup" href="${signupForm}">${t("افتح نموذج التسجيل", "Open signup form")}</a></article>`;
    addReleasedApps();
    showHero();
    return;
  }
  $("footer").innerHTML =
    `<a href="/privacy?lang=${root.lang}">${t("الخصوصية والانسحاب وحذف البيانات", "Privacy, withdrawal & deletion")}</a> · ${t("نسخة محلية تجريبية", "Local demo")}</br><button id="copy">${t("انسخ الرابط وافتحه في Chrome", "Copy link to open in Chrome")}</button>`;
  if (path === "/verify") $("#copy").remove();
  else
    $("#copy").onclick = async (e) => {
      const b = e.currentTarget;
      await navigator.clipboard.writeText(location.href);
      b.textContent = t("تم النسخ", "Copied");
    };
  if (result) {
    main.innerHTML =
      title(
        result.action === "signup"
          ? t("تم تأكيد بريدك", "Email verified")
          : t("تم تنفيذ الطلب", "Request completed"),
        result.action === "signup"
          ? t(
              "استخدم حساب Google نفسه في كل خطوة. التسجيل هنا لا يضمّك إلى اختبار Play.",
              "Use the same Google account throughout. You still need to join the Play test.",
            )
          : t(
              "حُذفت بيانات التسجيل إن وُجدت. غادر الاختبار والمجموعة بشكل منفصل.",
              "Any registration was removed. Leave Play and the group separately.",
            ),
      ) +
      result.apps.map(instructions).join("") +
      '<p id="demo" role="status"></p>';
    main.querySelectorAll("[data-kind]").forEach(
      (b) =>
        (b.onclick = async () => {
          const r = await post("click", {
            apps: [b.dataset.app],
            kind: b.dataset.kind,
            source: result.source,
            campaign: result.campaign,
          });
          $("#demo").textContent =
            t("رابط تجريبي فقط — ", "Simulation only — ") + (r.url || "");
        }),
    );
    return;
  }
  if (path === "/verify") {
    const op = q.get("action");
    main.innerHTML =
      title(
        t("تأكيد الطلب", "Confirm request"),
        t("الرابط صالح لمدة ١٥ دقيقة.", "Your link is valid for 15 minutes."),
      ) +
      "<article>" +
      button(
        "confirm",
        op === "delete"
          ? t("احذف كل بياناتي", "Delete all my data")
          : op === "withdraw"
            ? t("انسحب من جميع الاختبارات", "Withdraw from all tests")
            : t("أكّد التسجيل", "Confirm signup"),
      ) +
      error +
      "</article>";
    $("#confirm").onclick = async () => {
      const r = await post("confirm", { token, action: op });
      if (!r.action) return fail("expired");
      result = r;
      history.replaceState(null, "", location.pathname + location.search);
      render();
    };
    return;
  }
  if (mail) {
    main.innerHTML =
      title(
        action === "signup"
          ? t("راجع بريدك لتأكيد التسجيل", "Check your inbox")
          : t("راجع بريدك", "Check your inbox"),
        action === "signup"
          ? t(
              "بعد التأكيد، اتبع خطوات الانضمام إلى الاختبار على Google Play.",
              "After confirming, follow the steps to join on Google Play.",
            )
          : t("أكّد طلبك عبر البريد.", "Confirm your privacy request by email."),
      ) +
      `<article><p>${t("بريد محاكى فقط. لم تُرسل رسالة.", "Simulated inbox. No email was sent.")}</p><a class="primary" href="${mail}">${t("افتح رابط التأكيد", "Open verification link")}</a><button id="retry">${t("أعد الإرسال", "Resend")}</button> <button id="edit">${t("تعديل البريد", "Edit email")}</button>${error}</article>`;
    $("#retry").onclick = submit;
    $("#edit").onclick = () => {
      mail = null;
      render();
      $("#email").focus();
    };
    return;
  }
  const signup = action === "signup";
  if (signup) showHero();
  main.innerHTML =
    (signup
      ? ""
      : title(
          t("إدارة بياناتك", "Manage your data"),
          t(
            "نحتفظ بالبريد والموافقات ١٨٠ يومًا من آخر تأكيد. تنتهي الطلبات بعد ١٥ دقيقة.",
            "We keep email and consent for 180 days after confirmation. Requests expire in 15 minutes.",
          ),
        )) +
    `<article id="apps"><form novalidate>${signup ? `<fieldset><legend>${t("اختر التطبيقات", "Choose your apps")}</legend><div class="tiles">${apps.map((a) => `<label class="tile"><input type="checkbox" value="${a.slug}" ${selected.includes(a.slug) ? "checked" : ""} ${a.mode === "closed" ? "disabled" : ""}>${appIcon(a.slug)}<b>${loc(a.name)}</b><small>${a.mode === "closed" ? t("مغلق", "Closed") : loc(a.copy)}</small></label>`).join("")}</div></fieldset>` : `<p>${t("الانسحاب أو الحذف يزيل كل التسجيلات والدعوات ويوقف الإشعارات المعلقة. قد تبقى نسخ لدى المنظّم. غادر الاختبار عبر Google Play والمجموعة عبر مجموعات Google.", "Both options erase all registrations and invitations and cancel pending alerts. Organizer copies may persist. Choose Leave on the Play test page and Leave group in Google Groups.")}</p><select aria-label="${t("الطلب", "Request")}" id="action"><option value="withdraw">${t("انسحاب شامل", "Withdraw from all")}</option><option value="delete">${t("حذف البيانات", "Delete data")}</option></select>`}
<label for="email">${t("البريد الإلكتروني الذي تستخدمه في Google Play", "Your Google Play email")}</label><div class="email">${envelope}<input id="email" type="email" dir="ltr" autocomplete="email" placeholder="you@example.com" required></div><input hidden name="website">
${signup ? `<label><input type="checkbox" id="consent" required>${t("أوافق على إرسال بريدي إلى منظّم الاختبار عبر بوت تيليجرام خاص لتلقّي دعوات اختبار التطبيقات التي اخترتها وتحديثاتها.", "Share my email with the organizer via a private Telegram bot for selected test invitations and updates.")}</label><label><input type="checkbox" id="future">${t("أرسل لي دعوات لتجربة تطبيقات مستقبلية (اختياري)", "Invite me to future apps (optional)")}</label>` : ""}
${error}${button("send", t("أرسل رابط التأكيد", "Send verification link") + svg('<path d="M3 12H21M14 5L21 12 14 19"/>'))}</form></article>`;
  $("#email").value = draft.address;
  if (signup) {
    for (const k of ["consent", "future"]) $("#" + k).checked = draft[k];
    main.querySelectorAll(".tile input").forEach(
      (c) =>
        (c.onchange = () => {
          selected = Array.from(
            main.querySelectorAll(".tile input:checked"),
            (el) => el.value,
          );
          syncFloaters();
          $("#consent").checked = false;
        }),
    );
  } else $("#action").value = action;
  if (signup) addReleasedApps();
  $("form").onsubmit = submit;
  if (signup) syncFloaters();
}
function addReleasedApps() {
  const released = [
    {
      slug: "zad-al-muslim",
      name: ["زاد المسلم", "Zad Al-Muslim"],
      copy: ["القرآن وأدوات يومية", "Quran and daily tools"],
      store:
        "https://play.google.com/store/apps/details?id=io.github.solimananas.twa",
      website: "https://solimananas.github.io/Tasbee7/",
    },
    {
      slug: "diwan",
      name: ["ديوان", "Diwan"],
      copy: ["مكتبة الشعر العربي", "Arabic poetry library"],
      store:
        "https://play.google.com/store/apps/details?id=com.diwanlibrary.twa",
      closed: true,
      website: "https://diwanlibrary.com/",
    },
    {
      slug: "smartcare",
      name: ["سمارت كير", "SmartCare"],
      copy: ["التعلّم السريري", "Clinical learning"],
      store:
        "https://play.google.com/store/apps/details?id=io.github.solimananas.smartcare",
      website: "https://solimananas.github.io/SmartCare/",
    },
  ];
  const external = svg('<path d="M8 16 16 8M8 8h8v8"/>', 15);
  const visit = (url, label, name, kind, note = "") =>
    `<a class="released-link ${kind}" href="${url}" aria-label="${name}: ${label}${note}">${label}${external}</a>`;
  main.insertAdjacentHTML(
    "beforeend",
    `<aside id="released" aria-labelledby="released-heading">
      <h2 id="released-heading">${t("التطبيقات وروابطها", "App links")}</h2>
      <ul class="released-list">${released
        .map((app) => {
          const name = loc(app.name);
          const closed = t("اختبار مغلق", "Closed test");
          return `<li class="released-row">
            ${appIcon(app.slug)}
            <div class="released-copy">
              <div class="released-name"><b>${name}</b>${app.closed ? `<span class="released-status">${closed}</span>` : ""}</div>
              <small>${app.closed ? t("يتطلب حساب Google معتمدًا للاختبار.", "Requires an approved tester account.") : loc(app.copy)}</small>
            </div>
            <div class="released-links">
              ${app.store ? visit(app.store, "Google Play", name, "released-play", app.closed ? ` (${closed})` : "") : ""}
              ${visit(app.website, t("الموقع", "Website"), name, "released-web")}
            </div>
          </li>`;
        })
        .join("")}</ul>
    </aside>`,
  );
}
const draft = { address: "", consent: false, future: false, trap: "" };
function save() {
  if (!$("#email")) return;
  action = $("#action")?.value || action;
  Object.assign(draft, {
    address: $("#email").value,
    consent: !!$("#consent")?.checked,
    future: !!$("#future")?.checked,
    trap: $("[name=website]").value,
  });
}
function fail(key) {
  const el = $("[role=alert]");
  el.textContent =
    {
      expired: t(
        "الرابط منتهي أو مستخدم. اطلب رابطًا جديدًا.",
        "Expired or used link. Request another.",
      ),
      email: t("تحقق من عنوان البريد.", "Check your email address."),
      limit: t("حاول بعد ساعة.", "Try again in an hour."),
    }[key] ||
    t("اختر تطبيقًا ووافق على المشاركة.", "Select an app and give consent.");
  el.focus();
}
async function submit(e) {
  e.preventDefault();
  save();
  const r = await post("request", {
    ...draft,
    action,
    ...(await post("challenge")),
  });
  if (!r.mail) return fail(r.error);
  mail = r.mail;
  render();
  window.scrollTo(0, 0);
}
$("#switch").onclick = () => {
  save();
  en = !en;
  q.set("lang", en ? "en" : "ar");
  history.replaceState(null, "", path + "?" + q + location.hash);
  render();
};
function instructions(a) {
  const labels = {
    group: t("المجموعة", "Group"),
    opt: t("الانضمام في Play", "Opt in"),
    store: t("التثبيت", "Install"),
    feedback: t("شارك رأيك", "Feedback"),
  };
  return `<article><h2>${loc(a.name)}</h2><p>${{ group: t("انضم للمجموعة ثم عد هنا وانضم للاختبار وثبّت التطبيق.", "Join the group, return here, opt in and install."), approval: t("اطلب العضوية وانتظر الموافقة قبل الانضمام والتثبيت.", "Request membership and wait for approval before opting in and installing."), list: t("سيضيف المنظّم بريدك يدويًا في Play Console ويرسل الرابط بعد تأكيد الوصول.", "The organizer will add your email in Play Console and send a link once access is confirmed."), closed: t("مغلق", "Closed"), upcoming: t("أنت على قائمة الانتظار. سنراسلك عند فتح الاختبار.", "Waitlisted. Expect an invitation when testing opens.") }[a.mode]}</p><p>${loc(a.task)}</p>${a.actions.map((k) => `<button data-app="${a.slug}" data-kind="${k}">${labels[k]}</button>`).join(" ")}</article>`;
}
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const heroBox = $("#hero");
let heroCleanup = [];
function stopHero() {
  heroCleanup.forEach((stop) => stop());
  heroCleanup = [];
  heroBox.replaceChildren();
}
// Two families of flowing curves drawn behind the headline.
const curves = (flip) =>
  Array.from({ length: 7 }, (_, i) => {
    const y = 50 + i * 32,
      k = flip ? -1 : 1;
    return `<path pathLength="1" stroke-dasharray="0.34 0.66" stroke-width="${(0.8 + i * 0.15).toFixed(2)}" d="M-80 ${y + 120 * k}C220 ${y - 140 * k} 520 ${y + 200 * k} 800 ${y - 20 * k}S1240 ${y - 160 * k} 1520 ${y + 60 * k}"/>`;
  }).join("");
// Floating app cards mirror the app tiles: same apps, order, icons, names and selection.
function syncFloaters() {
  heroBox
    .querySelectorAll(".floater")
    .forEach((f) =>
      f.setAttribute("aria-pressed", String(selected.includes(f.dataset.app))),
    );
}
function showHero() {
  const live = apps.filter((a) => a.mode !== "closed"),
    names = (featured ? [featured] : live).map((a) => loc(a.name)),
    words = (text) =>
      text
        .split(" ")
        .map((w) => `<span class="w reveal">${w}</span>`)
        .join(" "),
    check = svg('<path d="M5 12.5 10 17 19 7"/>', 15),
    sentence = featured
      ? t(
          "جرّب " + names[0] + " قبل إطلاقه على Google Play",
          "Try " + names[0] + " before launch",
        )
      : t("جرّب ", "Try ") +
        new Intl.ListFormat(en ? "en" : "ar").format(names) +
        t(" قبل الجميع", " before everyone");
  heroBox.innerHTML = `<section class="hero">
<svg class="hero-paths" aria-hidden="true" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="hp1" x2="1"><stop stop-color="#818cf8"/><stop offset=".5" stop-color="#c084fc"/><stop offset="1" stop-color="#22d3ee"/></linearGradient><linearGradient id="hp2" x2="1"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#f0abfc"/></linearGradient></defs><g stroke="url(#hp1)" fill="none">${curves(false)}</g><g stroke="url(#hp2)" fill="none">${curves(true)}</g></svg>
<div class="hero-inner">
<div class="floaters">${apps
    .map(
      (a) =>
        `<button type="button" class="floater" data-app="${a.slug}" ${pagesPilot ? "" : 'aria-pressed="false"'} ${a.mode === "closed" ? "disabled" : ""}><span class="float-bob"><span class="float-card"><img class="float-icon" alt="" src="${iconSrc(a.slug)}"><span class="float-name">${loc(a.name)}</span></span></span></button>`,
    )
    .join("")}</div>
<button class="pill reveal" data-go="apps"><span class="chip">${t("تجريبي", "Beta")}</span>${t("نبحث عن مختبرين الآن", "Now recruiting testers")}${svg('<path d="M9 6l6 6-6 6"/>', 14)}</button>
<h1><span class="sr">${sentence}</span><span aria-hidden="true">${words(t("جرّب", "Try"))} <span class="rotator reveal">${names.map((n, i) => `<span class="rot${i ? "" : " on"}">${n}</span>`).join("")}</span> ${words(featured ? t("قبل إطلاقه", "before launch") : t("قبل الجميع", "before everyone"))}</span></h1>
<p class="lead reveal">${
    featured
      ? loc(featured.task)
      : t(
          "اختر تطبيقًا أو أكثر وشاركنا رأيك قبل الإطلاق على Google Play.",
          "Pick one or more apps and share feedback before launch on Google Play.",
        )
  }</p>
<div class="ctas reveal"><button class="cta" data-go="apps">${t("اختر تطبيقاتك", "Choose your apps")}${svg('<path d="M3 12H21M14 5L21 12 14 19"/>', 18)}</button><button class="ghost" data-go="released">${t("التطبيقات وروابطها", "App links")}</button></div>
<ul class="trust reveal"><li>${check}${t("مجاني", "Free")}</li><li>${check}${t("اختبار مغلق على Google Play", "Google Play closed test")}</li><li>${check}${t("انسحب متى شئت", "Leave anytime")}</li></ul>
</div></section>`;
  const hero = heroBox.firstElementChild;
  hero.querySelectorAll("[data-go]").forEach(
    (b) =>
      (b.onclick = () => {
        const target = $("#" + b.dataset.go);
        target.scrollIntoView({
          behavior: reduceMotion.matches ? "auto" : "smooth",
        });
        if (b.dataset.go === "apps")
          target
            .querySelector(
              pagesPilot ? "#pilot-signup" : "input:not(:disabled)",
            )
            ?.focus({
              preventScroll: true,
            });
      }),
  );
  hero.querySelectorAll(".floater").forEach(
    (f) =>
      (f.onclick = () => {
        if (pagesPilot) hero.querySelector(".cta").click();
        else $(`.tile input[value="${f.dataset.app}"]`)?.click();
      }),
  );
  if (!reduceMotion.matches) animateHero(hero, names.length);
}
// The entrance plays once per visit; a language switch swaps text in place.
let heroIntro = true;
function animateHero(hero, count) {
  const ease = [0.22, 1, 0.36, 1],
    loops = [],
    tilt = [-5, 0, 5],
    intro = heroIntro;
  heroIntro = false;
  if (intro) {
    hero.classList.add("animate");
    // Opacity and transform only: blur filters flicker on Android GPUs.
    animate(
      hero.querySelectorAll(".reveal"),
      { opacity: [0, 1], y: [16, 0] },
      { duration: 0.7, ease, delay: stagger(0.07, { startDelay: 0.25 }) },
    );
  }
  hero.querySelectorAll(".floater").forEach((f, i) => {
    if (intro)
      animate(
        f.querySelector(".float-card"),
        {
          opacity: [0, 1],
          scale: [0.6, 1],
          rotate: [tilt[i % 3] - 12, tilt[i % 3]],
        },
        { type: "spring", stiffness: 180, damping: 16, delay: 0.1 + i * 0.08 },
      );
    loops.push(
      animate(
        f.firstElementChild,
        { y: [0, -8, 0] },
        {
          duration: 4.2 + i * 0.6,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.8 + i * 0.3,
        },
      ),
    );
  });
  // The flowing lines repaint every frame, so they only move on desktop.
  if (finePointer.matches)
    hero
      .querySelectorAll(".hero-paths path")
      .forEach((path, i) =>
        loops.push(
          animate(
            path,
            { strokeDashoffset: [1, -1] },
            { duration: 16 + (i % 5) * 3.5, repeat: Infinity, ease: "linear" },
          ),
        ),
      );
  const rots = Array.from(hero.querySelectorAll(".rot"));
  rots.forEach((r, i) => (r.style.opacity = i ? "0" : "1"));
  let current = 0;
  // Crossfade in one grid cell so the headline never shows an empty slot.
  const timer = setInterval(() => {
    if (count < 2) return;
    const next = (current + 1) % count;
    animate(
      rots[current],
      { opacity: 0, y: "-0.35em" },
      { duration: 0.4, ease },
    );
    animate(
      rots[next],
      { opacity: [0, 1], y: ["0.35em", "0em"] },
      { duration: 0.5, ease, delay: 0.12 },
    );
    current = next;
  }, 2800);
  const pause = inView(hero, () => {
    loops.forEach((a) => a.play());
    return () => loops.forEach((a) => a.pause());
  });
  heroCleanup.push(() => {
    window.clearInterval(timer);
    pause();
    loops.forEach((a) => a.stop());
  });
  if (!finePointer.matches) return;
  const floaters = hero.querySelectorAll(".floater"),
    move = (e) => {
      const r = hero.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      hero.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      hero.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      floaters.forEach((f, i) =>
        animate(
          f,
          { x: (x - 0.5) * (10 + i * 6), y: (y - 0.5) * (8 + i * 4) },
          { type: "spring", stiffness: 90, damping: 18 },
        ),
      );
    };
  hero.addEventListener("pointermove", move);
  heroCleanup.push(() => hero.removeEventListener("pointermove", move));
}
render();
