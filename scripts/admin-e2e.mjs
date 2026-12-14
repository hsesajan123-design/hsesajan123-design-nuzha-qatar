// End-to-end check of admin login + dashboard + manual sync using the real browser.
import { chromium } from "playwright-core";
const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${base}/en/admin`);
console.log("redirected to:", new URL(page.url()).pathname);
await page.fill('input[name=email]', process.env.ADMIN_EMAIL ?? "admin@nuzha.local");
await page.fill('input[name=password]', "wrong-password");
await page.click('main form button');
await page.waitForSelector('form [role=alert]');
console.log("bad login:", await page.textContent('form [role=alert]'));
await page.fill('input[name=password]', process.env.ADMIN_PASSWORD ?? "nuzha-demo-admin");
await page.click('main form button');
await page.waitForURL(/\/en\/admin$/, { timeout: 15000 }).catch(async () => { console.log("login stuck; alert:", await page.locator("form [role=alert]").allTextContents()); await page.screenshot({ path: "/tmp/shots/login.png" }); process.exit(1); });
console.log("logged in:", await page.textContent("h1"));
await page.click('text=Run hotel sync now');
await page.waitForURL(/msg=/);
console.log("flash:", await page.textContent('[role=status]'));
await page.screenshot({ path: "/tmp/shots/admin.png", fullPage: true });
for (const p of ["hotels", "offers", "providers", "sync", "events", "sources", "destinations", "logs", "users"]) {
  const r = await page.goto(`${base}/en/admin/${p}`);
  console.log(p, r.status(), (await page.textContent("h1"))?.trim());
}
await page.goto(`${base}/en/admin/events?filter=all&edit=new`);
await page.fill('input[name=title_en]', "Test Approved Event");
await page.fill('input[name=start_at]', "2027-01-15T19:00");
await page.click('text=Save event');
await page.waitForURL(/msg=Saved/);
console.log("event saved");
if (errors.length) console.log("page errors:", errors);
await browser.close();
