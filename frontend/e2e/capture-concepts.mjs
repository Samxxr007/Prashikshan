import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(frontendDir, "..");
const outDir = path.join(repoRoot, "docs", "design-concepts");

const CONCEPTS = ["civic-ledger", "studio-monolith", "warm-atelier"];
const SURFACES = ["landing", "student", "industry", "admin"];
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, saveShot: true },
  { name: "mobile", width: 390, height: 844, saveShot: true },
  { name: "mobile-360", width: 360, height: 800, saveShot: false },
];

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });

  const port = 4173;
  const baseUrl = `http://127.0.0.1:${port}`;
  const isWin = process.platform === "win32";
  const previewProc = spawn(
    isWin ? "cmd.exe" : "npx",
    isWin
      ? ["/c", "npx", "vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"]
      : ["vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    {
      cwd: frontendDir,
      stdio: "pipe",
    }
  );

  let browser;
  try {
    await waitForServer(`${baseUrl}/design-concepts`);
    browser = await chromium.launch({ headless: true });

    const results = [];
    const errors = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();

      page.on("console", (msg) => {
        if (msg.type() === "error") {
          errors.push(`[console.error][${vp.name}] ${msg.text()}`);
        }
      });
      page.on("pageerror", (err) => {
        errors.push(`[pageerror][${vp.name}] ${err.message}`);
      });

      // Verify interactive switcher route at this viewport
      await page.goto(`${baseUrl}/design-concepts`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const switcherOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      results.push({
        route: "/design-concepts",
        viewport: vp.name,
        ...switcherOverflow,
        ok: switcherOverflow.scrollWidth <= switcherOverflow.innerWidth,
      });

      for (const concept of CONCEPTS) {
        for (const surface of SURFACES) {
          const url = `${baseUrl}/design-concepts?concept=${concept}&surface=${surface}&standalone=1`;
          await page.goto(url, { waitUntil: "networkidle" });
          await page.evaluate(() => document.fonts.ready);

          const metrics = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            h1Count: document.querySelectorAll("h1").length,
          }));

          const fileName = `${concept}--${surface}--${vp.name}.png`;
          if (vp.saveShot) {
            await page.screenshot({
              path: path.join(outDir, fileName),
              fullPage: true,
            });
          }

          results.push({
            concept,
            surface,
            viewport: vp.name,
            fileName: vp.saveShot ? fileName : null,
            ...metrics,
            ok: metrics.scrollWidth <= metrics.innerWidth && metrics.h1Count === 1,
          });
        }
      }

      await context.close();
    }

    console.log(JSON.stringify({ totalChecks: results.length, errors, results }, null, 2));

    const failed = results.filter((r) => !r.ok);
    if (errors.length > 0 || failed.length > 0) {
      throw new Error(
        `Visual/layout audit failed: ${errors.length} errors, ${failed.length} overflow/heading failures`
      );
    }
  } finally {
    if (browser) await browser.close();
    if (previewProc && !previewProc.killed) {
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(previewProc.pid), "/t", "/f"], {
          stdio: "ignore",
        });
      } else {
        previewProc.kill("SIGTERM");
      }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
