// Usage: node scripts/screenshot.mjs <url> <out.png> [width] [height]
import { chromium } from "playwright-core";
const [url, out, w = "1366", h = "900"] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.screenshot({ path: out, fullPage: true });
if (errors.length) console.log("Console errors:\n" + errors.join("\n"));
await browser.close();
