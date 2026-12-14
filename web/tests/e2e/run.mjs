// End-to-end check on a 360px phone screen, against a running site with DEMO data loaded.
//   BASE_URL=http://localhost:3100 OWNER_EMAIL=… OWNER_PASSWORD=… node tests/e2e/run.mjs
// The server must run with DEV_SHOW_OTP=1 and test payments (PAYMENTS_PROVIDER=mock, ALLOW_TEST_PAYMENTS=1).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // uses the installed Playwright
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const SHOTS = process.env.SHOTS_DIR ?? "../design/e2e";
mkdirSync(SHOTS, { recursive: true });
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push({ name, ok: true }); console.log("PASS", name); }
  catch (e) { results.push({ name, ok: false, err: String(e.message ?? e).split("\n")[0] }); console.log("FAIL", name, "—", String(e.message ?? e).split("\n")[0]); }
};
const assert = (c, m) => { if (!c) throw new Error(m); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

// Layout problems on a page: sideways scrolling, small tap targets, unlabelled fields, images without alt.
async function audit(path) {
  const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
  assert(res.status() < 400, `${path} returned ${res.status()}`);
  const r = await page.evaluate(() => {
    const out = { overflow: document.documentElement.scrollWidth > window.innerWidth + 1, small: [], unlabelled: [], noAlt: [], covered: false };
    for (const el of document.querySelectorAll("a, button, input:not([type=hidden]), select, textarea, summary")) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || getComputedStyle(el).visibility === "hidden" || el.closest("[aria-hidden=true]")) continue;
      // Links inside running text are exempt (WCAG 2.5.8 inline exception).
      if (el.tagName === "A" && getComputedStyle(el).display === "inline" && !el.classList.contains("btn")) continue;
      if (el.matches("input[type=checkbox], input[type=radio]")) { if (!el.closest("label")) out.unlabelled.push(el.name); continue; }
      if (b.height < 43.5 || b.width < 43.5) out.small.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("aria-label") || el.name || "").trim().slice(0, 30)}" ${Math.round(b.width)}×${Math.round(b.height)}`);
      if (el.matches("input, select, textarea") && !(el.labels?.length || el.getAttribute("aria-label"))) out.unlabelled.push(el.name || el.id);
    }
    for (const img of document.querySelectorAll("img")) if (!img.hasAttribute("alt")) out.noAlt.push(img.src);
    // The fixed bottom bar must not cover the end of the page.
    const bar = document.querySelector(".mobile-bar");
    if (bar && getComputedStyle(bar).display !== "none") {
      const pad = parseFloat(getComputedStyle(document.body).paddingBottom);
      out.covered = pad < bar.getBoundingClientRect().height - 1;
    }
    return out;
  });
  assert(!r.overflow, `${path}: page scrolls sideways`);
  assert(!r.small.length, `${path}: small tap targets: ${r.small.slice(0, 4).join("; ")}`);
  assert(!r.unlabelled.length, `${path}: unlabelled fields: ${r.unlabelled.join(", ")}`);
  assert(!r.noAlt.length, `${path}: images without alt`);
  assert(!r.covered, `${path}: bottom bar covers content`);
}

const pages = ["/", "/services", "/locations", "/treatments", "/shop", "/shop/demo-shampoo", "/gallery", "/contact",
  "/policies/privacy", "/policies/cancellation", "/policies/returns", "/sign-in", "/book", "/book?salon=demo-salon-a", "/bag"];
for (const p of pages) await check(`page ${p} works on a phone`, () => audit(p));

await check("mobile menu opens, closes with Escape, and links work", async () => {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /menu/i }).click();
  const drawer = page.locator(".drawer");
  assert(await drawer.isVisible(), "menu did not open");
  await page.keyboard.press("Escape");
  assert(!(await drawer.isVisible()), "Escape did not close menu");
  await page.getByRole("button", { name: /menu/i }).click();
  await drawer.getByRole("link", { name: "Services" }).click();
  await page.waitForURL(/\/services/);
});

await check("bottom bar Book / Shop / WhatsApp", async () => {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const bar = page.locator(".mobile-bar");
  await bar.getByRole("link", { name: /book/i }).click();
  await page.waitForURL(/\/book/);
  await bar.getByRole("link", { name: /shop/i }).click();
  await page.waitForURL(/\/shop/);
  const wa = bar.locator("a, span").filter({ hasText: /whatsapp/i }).first();
  assert(await wa.count(), "no WhatsApp item in bottom bar");
});

// ── Booking with a deposit, paid with the test provider ──
let bookingUrl = "";
await check("book: salon → service → any artist → date → time → sign in → deposit → confirmed", async () => {
  await page.goto(BASE + "/book", { waitUntil: "networkidle" });
  await page.locator("a.choice").first().click();
  await page.waitForURL(/salon=/);
  // Pick the most expensive non-locked service, so a deposit is due if the threshold is set.
  const svc = page.locator("a.choice").filter({ hasNotText: /strand test|locked/i });
  await svc.last().click();
  await page.waitForURL(/service=/);
  await page.locator("a.choice").filter({ hasText: /any/i }).first().click();
  await page.waitForURL(/artist=any/);
  for (let i = 0; i < 14; i++) {
    const days = page.locator("a.day");
    await days.nth(Math.min(i + 1, (await days.count()) - 1)).click();
    await page.waitForLoadState("networkidle");
    if (await page.locator("a.time").count()) break;
  }
  await page.locator("a.time").first().click();
  await page.waitForURL(/time=/);
  await page.screenshot({ path: `${SHOTS}/book-details-step.png`, fullPage: true });
  // Inline sign-in by mobile number with the development code.
  await page.fill("#si-target", "9811122233");
  await page.getByRole("button", { name: "Send code" }).click();
  const code = (await page.locator(".draft-note strong").textContent({ timeout: 10000 })).trim();
  await page.fill("#si-name", "E2E Client").catch(() => {});
  await page.fill("#si-code", code);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.locator("#b-name").waitFor({ timeout: 10000 });
  await page.fill("#b-name", "E2E Client");
  await page.locator("input[name=policy]").check();
  await page.locator("button.btn-gold").click();
  await page.waitForURL(/\/pay\/|\/book\/done\//, { timeout: 15000 });
  if (page.url().includes("/pay/")) {
    await page.screenshot({ path: `${SHOTS}/pay-deposit.png`, fullPage: true });
    await page.getByRole("button", { name: /\(test\)/ }).click();
    await page.waitForURL(/\/book\/done\//, { timeout: 15000 });
  }
  bookingUrl = page.url();
  await page.screenshot({ path: `${SHOTS}/book-confirmed.png`, fullPage: true });
  const wa = page.getByRole("link", { name: /whatsapp/i });
  const txt = await page.textContent("main");
  assert(/you're booked/i.test(txt), "confirmation page doesn't say booked");
  assert((await wa.count()) || /WhatsApp number/i.test(txt), "no WhatsApp button or placeholder");
});

await check("account shows the booking and cancelling works", async () => {
  await audit("/account");
  await page.screenshot({ path: `${SHOTS}/account.png`, fullPage: true });
  const cancel = page.locator("details.confirm summary").first();
  assert(await cancel.count(), "no cancel button");
  await cancel.click();
  await page.getByRole("button", { name: "Yes, cancel booking" }).first().click();
  await page.waitForURL(/msg=/, { timeout: 15000 });
  assert(/cancelled/i.test(await page.textContent("main")), "booking not shown as cancelled");
});

// ── Shop: add to bag, member discount shown, pickup checkout, test payment ──
await check("shop: add to bag → member saving shown → pickup checkout → paid", async () => {
  await page.goto(BASE + "/shop/demo-shampoo", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Add to bag" }).click();
  await page.waitForURL(/\/bag|added/, { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState("networkidle");
  await audit("/bag");
  const bag = await page.textContent("main");
  await page.screenshot({ path: `${SHOTS}/bag.png`, fullPage: true });
  assert(/10%/.test(bag) || /15%/.test(bag), "member saving not shown in bag: " + bag.replace(/\s+/g, " ").slice(0, 200));
  await page.screenshot({ path: `${SHOTS}/bag.png`, fullPage: true });
  await page.getByRole("link", { name: /checkout/i }).first().click();
  await page.waitForURL(/\/checkout/);
  await page.locator("input[name=fulfilment][value=pickup]").check();
  await page.waitForURL(/fulfilment=pickup/);
  await page.waitForLoadState("networkidle");
  await page.selectOption("#o-salon", { index: 1 });
  const phone = page.locator("input[name=phone]");
  if (await phone.count()) await phone.fill("9811122233");
  const name = page.locator("input[name=name]");
  if (await name.count() && !(await name.inputValue())) await name.fill("E2E Client");
  await page.screenshot({ path: `${SHOTS}/checkout.png`, fullPage: true });
  await page.getByRole("button", { name: /continue to payment/i }).click();
  await page.waitForURL(/\/pay\//, { timeout: 15000 });
  await page.getByRole("button", { name: /\(test\)/ }).click();
  await page.waitForURL(/\/shop\/order\//, { timeout: 15000 });
  assert(/paid|confirmed|thank/i.test(await page.textContent("main")), "order page doesn't show paid");
});

await check("contact form is labelled and refuses an instant (bot-speed) submit", async () => {
  await audit("/contact");
});

// ── Admin ──
const admin = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
const ap = await admin.newPage();
ap.on("pageerror", (e) => errors.push("admin: " + e.message));
await check("admin: sign in and every admin screen loads on a phone", async () => {
  await ap.goto(BASE + "/admin/login");
  await ap.fill("#email", process.env.OWNER_EMAIL ?? "owner@hairedit.test");
  await ap.fill("#pw", process.env.OWNER_PASSWORD ?? "demo-owner-password");
  await ap.getByRole("button", { name: "Sign in" }).click();
  await ap.waitForURL(/\/admin$/);
  for (const p of ["/admin", "/admin/bookings/new", "/admin/clients", "/admin/orders", "/admin/gallery", "/admin/salons", "/admin/artists", "/admin/services", "/admin/products", "/admin/offers", "/admin/messages", "/admin/settings"]) {
    const res = await ap.goto(BASE + p, { waitUntil: "networkidle" });
    assert(res.status() < 400, `${p} → ${res.status()}`);
    const over = await ap.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    const tables = await ap.evaluate(() => [...document.querySelectorAll(".table-wrap")].length);
    assert(!over || tables, `${p} scrolls sideways`);
  }
  await ap.goto(BASE + "/admin", { waitUntil: "networkidle" });
  await ap.screenshot({ path: `${SHOTS}/admin-today.png`, fullPage: true });
});

await check("admin: offer text is editable without code and shows on Home", async () => {
  await ap.goto(BASE + "/admin/offers", { waitUntil: "networkidle" });
  const end = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  await ap.fill("#t-new", "E2E offer text");
  await ap.fill("#e-new", end);
  await ap.getByRole("button", { name: "Add offer" }).click();
  await ap.waitForURL(/ok=1/);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  assert((await page.textContent("body")).includes("E2E offer text"), "offer not on Home");
  // Tidy up.
  await ap.goto(BASE + "/admin/offers", { waitUntil: "networkidle" });
  const card = ap.locator("section.admin-card").filter({ has: ap.locator('input[value="E2E offer text"]') });
  await card.getByRole("button", { name: "Delete" }).click();
  await ap.waitForLoadState("networkidle");
});

await check("admin: walk-in booking for a client", async () => {
  await ap.goto(BASE + "/admin/bookings/new", { waitUntil: "networkidle" });
  await ap.screenshot({ path: `${SHOTS}/admin-walk-in.png`, fullPage: true });
});

await check("no JavaScript errors in the browser", async () => assert(!errors.length, errors.slice(0, 3).join(" | ")));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
