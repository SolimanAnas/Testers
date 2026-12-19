# Soliman Beta Hub

Private local prototype for recruiting Google Play testers. Use fictional addresses only. Anyone at the demo can confirm any address via the mock inbox, including deletion requests. Never expose this build to a network.

## Preview

| Arabic                                                                        | English                                                                |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| ![Arabic signup page with right-to-left app selection](screenshots/ar390.png) | ![English signup page with the three beta apps](screenshots/en390.png) |

[View the desktop screenshot](screenshots/home.png)

## Google Forms pilot

The GitHub Pages landing page keeps the bilingual animated hero and app cards. Its signup button opens the Google Form. GitHub Pages does not submit or store email addresses, run the mock server, or control verification. The private local demo below is unchanged.

## Run

From this folder with Node 24.22 or later, run `npm start`. No runtime packages are required. Open http://127.0.0.1:3000/ or http://127.0.0.1:3000/diwan?utm_source=youtube&utm_campaign=duel . The literal loopback host is required. For overrides copy .env.example to .env and run `node --env-file=.env server.mjs`.

Try tester@example.com, select Diwan and Neon Rail and give consent. Open the simulated email and confirm explicitly. The mock link uses a fragment, expires in 15 minutes and can be used once. Choose Number Clash for the manual list flow. Use /privacy to erase a signup. Withdrawal removes every selection and future invitation consent. To opt back into selected apps, sign up again.

The landing hero is animated with Motion, the framework-agnostic build of Framer Motion, vendored in vendor/motion.js (see vendor/README.md). It pauses while off screen and stays still when the device asks for reduced motion.

Campaign pages are /diwan, /neon-rail and /number-clash. Enrollment modes are illustrative. Zad-Al-Muslim and SmartCare are released apps displayed separately without signup or external links.

The catalog in server.mjs contains example destinations. Edit the localized copy, icons and mode (group, approval, list, upcoming, closed). Missing group destinations fall back to waitlisting. The client displays simulated URLs only. Campaign sources are direct, youtube and instagram. Campaigns are none, duel and launch. Metrics count picker visits per displayed app, requests including resends, newly verified selections and simulated clicks separately. They cannot measure installs, membership or opt-ins.

## Verification record

Run `npm ci` for development tools. Chromium at /usr/bin/chromium is required for browser tests. Run the browser suite in an isolated test environment because it disables Chromium sandboxing.

- Six unit tests passed with `npm test`. Fixtures live in test.mjs and browser.mjs. Both use in-memory databases.
- `npm run lint`, `npm run types` (non-strict JavaScript checks) and Prettier checks passed. `npm run build` creates the dependency-free runnable dist folder. Run from inside dist with node server.mjs.
- `npm run browser` passed against dist on loopback port 3037. Includes concurrent HTTP requests, campaign selection, consent, simulated feedback, enrollment modes and RTL/LTR screenshots at 320, 360, 390, 430, 768 and 1440 pixels. short.png simulates reduced height with a long address. Physical keyboards, real mobile devices, other browsers, provider integration and external enrollment remain untested.

## Storage and operations

migration.sql initializes SQLite on startup. Keep the database outside release folders using an absolute DB path. The single-process worker polls every ten seconds. Mock success discards the job without transmission. FAIL_BOT=1 simulates an outage. Retry delays are 30, 60, 120 and 240 seconds. Restart normally to recover before exhaustion. Inspect only event and tries for jobs where due IS NULL. After resolving the cause reset tries and set due to 0 for the affected event only.

Pending requests expire after 15 minutes, rate counters after an hour and tester records after 180 days from latest confirmation. Cleanup runs on requests and worker ticks. Cascading deletes remove selections and jobs. Metrics contain aggregate counts only. There are no automated backups or external copies in this demo. Logical deletion does not guarantee forensic erasure. Use encrypted storage. For a live pilot, expire encrypted backups within 30 days and reapply erasures before restoring. Clear private bot messages within 24 hours and on deletion where possible. Telegram notifications, exports and screenshots may persist. Disclose this before collecting addresses.

## Before any live pilot

1. Obtain permission, verified destinations and a privacy contact. Review consent text, retention and eligibility. Replace the local challenge with server-side Turnstile verification including host and action checks. The demo timestamp proof and honeypot can be automated. Use durable shared rate limits, HTTPS, strict origin checks and redact bodies, tokens and addresses from diagnostics.
2. Implement a real sender. Verify the sending domain with SPF and DKIM, store its API key server-side, generate localized messages from the requested language and use a fixed trusted origin. Remove the browser mail link and return neutral replies. Verify deliverability, replay handling and deletion with controlled accounts.
3. Create a bot with BotFather. Start a private conversation from the owner account. Verify the private chat ID from a test update. Store the token and single destination as server secrets. Replace mock acknowledgement with plain-text sendMessage, check Telegram success before removal, honor retry_after and surface permanent errors. Add job claims for multiple workers and recheck suppression before delivery. Never accept a chat ID from browsers. Keep outbound delivery disabled in previews.
4. Create a dedicated Google Group. Restrict member visibility and posting to managers. Choose self-join or approval and match the mode. Associate its address with the correct Play Console closed track under Testers. Publish the authorized test release and verify group, opt-in, store and feedback links with a separate eligible account. Replace simulated clicks only after validating actual destinations. For lists, add verified addresses manually and send access links only after access is confirmed. Check participation in Play Console. Leaving the portal does not leave Play or the group.
5. Roll back by stopping intake and the worker, disabling provider access and restoring the previous release with its compatible database. Reconcile erasures and delivered events before restarting. For local reset stop the process and choose a new DB path.

## Original app icons

- [diwan.png](https://github.com/SolimanAnas/Diwan/blob/0f7910e8f78bd4977df3c170ba0598e3c18de998/apps/web/public/brand/icon-192.png) from Diwan
- [number-clash.svg](https://github.com/SolimanAnas/Math/blob/50a9441796fd6beb97c945172d0f139bafee784f/icons/icon.svg) from Math
- [neon-rail.png](https://github.com/SolimanAnas/Neon/blob/d83531dfa51202127037434b9d80e771045ed881/icons/icon-192.png) from Neon
- [zad-al-muslim.png](https://github.com/SolimanAnas/Tasbee7/blob/3d1ef37f7811730fb668416f6c8f8dff75db06e0/icons/icon-192.png) from Tasbee7
- [smartcare.png](https://github.com/SolimanAnas/SmartCare/blob/dda95a12aa0b015d5b65143d0338b0518b180747/icons/icon-192x192.png) from SmartCare

### Installable web app

On Android, open the [live Beta Hub](https://solimananas.github.io/Testers/) directly in Chrome, then use its menu to install. The public app launches under `/Testers/`; it links to the Google Form for signups and to the released apps separately. Signup requires a connection. The service worker only saves the public offline notice and its stylesheet; it does not cache application pages, form submissions, email addresses, verification tokens, or server responses.
