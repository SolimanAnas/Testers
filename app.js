const $ = (s) => /** @type {any} */ (document.querySelector(s)),
  main = $("main"),
  q = new URLSearchParams(location.search),
  path = location.pathname;
let en = q.get("lang") === "en",
  action = path === "/privacy" ? "withdraw" : "signup";
const t = (ar, eng) => (en ? eng : ar),
  loc = (a) => a[+en],
  apps = await fetch("/catalog").then((r) => r.json()),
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
if (path === "/" || featured)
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
const marks = [
  '<path fill="currentColor" stroke="none" d="M3 22 8 12Q8 3 22 2L19 8 14 10 18 10Q15 16 8 16ZM8 14 18 5 9 11Z"/>',
  '<path stroke-width="3" d="M4 18 9 6 15 18 20 6"/>',
  '<path stroke-width="2.4" d="M3 7h8M7 3v8M14 17h8M18 13v8M4 20 20 4"/>',
];
const button = (id, text) =>
  `<button class="primary" id="${id}">${text}</button>`;
const title = (head, sub) => `<section><h1>${head}</h1><p>${sub}</p></section>`;
const error = '<div role="alert" tabindex="-1"></div>';
function render() {
  const root = document.documentElement;
  root.lang = en ? "en" : "ar";
  root.dir = en ? "ltr" : "rtl";
  $("#switch").innerHTML = globe + t("English", "العربية");
  $("#brand").href = "/?lang=" + root.lang;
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
  main.innerHTML =
    (signup
      ? title(
          featured
            ? t(
                "جرّب " + loc(featured.name) + " قبل إطلاقه على Google Play",
                "Try " + loc(featured.name) + " before launch",
              )
            : t("جرّب تطبيقاتنا قبل الجميع", "Try our apps first"),
          featured
            ? loc(featured.task)
            : t(
                "اختر تطبيقًا أو أكثر وشاركنا رأيك قبل الإطلاق على Google Play.",
                "Pick one or more apps and share feedback before launch on Google Play.",
              ),
        )
      : title(
          t("إدارة بياناتك", "Manage your data"),
          t(
            "نحتفظ بالبريد والموافقات ١٨٠ يومًا من آخر تأكيد. تنتهي الطلبات بعد ١٥ دقيقة.",
            "We keep email and consent for 180 days after confirmation. Requests expire in 15 minutes.",
          ),
        )) +
    `<article><form novalidate>${signup ? `<fieldset><legend>${t("اختر التطبيقات", "Choose your apps")}</legend><div class="tiles">${apps.map((a, i) => `<label class="tile"><input type="checkbox" value="${a.slug}" ${selected.includes(a.slug) ? "checked" : ""} ${a.mode === "closed" ? "disabled" : ""}><i class="${a.slug}">${svg(marks[i], 32)}</i><b>${loc(a.name)}</b><small>${a.mode === "closed" ? t("مغلق", "Closed") : loc(a.copy)}</small></label>`).join("")}</div></fieldset>` : `<p>${t("الانسحاب أو الحذف يزيل كل التسجيلات والدعوات ويوقف الإشعارات المعلقة. قد تبقى نسخ لدى المنظّم. غادر الاختبار عبر Google Play والمجموعة عبر مجموعات Google.", "Both options erase all registrations and invitations and cancel pending alerts. Organizer copies may persist. Choose Leave on the Play test page and Leave group in Google Groups.")}</p><select aria-label="${t("الطلب", "Request")}" id="action"><option value="withdraw">${t("انسحاب شامل", "Withdraw from all")}</option><option value="delete">${t("حذف البيانات", "Delete data")}</option></select>`}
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
          $("#consent").checked = false;
        }),
    );
  } else $("#action").value = action;
  if (signup)
    main.insertAdjacentHTML(
      "beforeend",
      `<aside><h2>${t("تطبيقات متاحة الآن", "Already released")}</h2><div><section><b>${t("زاد المسلم", "Zad-Al-Muslim")}</b><small>${t("القرآن وأدوات يومية", "Quran and daily tools")}</small></section><section><b>SmartCare</b><small>${t("التعلّم السريري", "Clinical learning")}</small></section></div></aside>`,
    );
  $("form").onsubmit = submit;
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
render();
