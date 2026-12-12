// Browser UI validation at 360 / 390 / 768 / 1440 px.
// 1) Unconfigured build -> setup-required state.
// 2) Build pointed at the test-only mock Supabase -> real login flow, every
//    module page, horizontal-overflow checks, console errors, mobile drawer.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
// Playwright is resolved from the environment (preinstalled globally in CI/cloud);
// locally: `npm i -D playwright && npx playwright install chromium`.
const { chromium } = createRequire(import.meta.url)("playwright");
import { CREDENTIALS, startMockSupabase } from "./mock-supabase.mjs";
import { runAudit } from "./audit-phase.mjs";

const ROOT = process.cwd();
const SHOTS = join(ROOT, "e2e/screenshots");
mkdirSync(SHOTS, { recursive: true });
const WIDTHS = [360, 390, 768, 1440];
const PAGES = ["/dashboard", "/ai-workforce", "/lead-research", "/doctors", "/clinics", "/distributors", "/crm-pipeline", "/research-campaigns", "/task-queue", "/knowledge-base", "/reports", "/activity-logs", "/integrations", "/settings"];
const results = [];
const failures = [];
const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

function build(distDir, env) {
  console.log(`\n> next build (${distDir})`);
  // next build appends `<distDir>/types` to tsconfig "include"; restore it afterwards.
  const tsconfig = readFileSync(join(ROOT, "tsconfig.json"), "utf8");
  const r = spawnSync("npx", ["next", "build"], { cwd: ROOT, env: { ...process.env, ...env, NEXT_DIST_DIR: distDir, NEXT_TELEMETRY_DISABLED: "1" }, stdio: "inherit" });
  writeFileSync(join(ROOT, "tsconfig.json"), tsconfig);
  if (r.status !== 0) throw new Error(`build failed for ${distDir}`);
}

async function start(distDir, env, port) {
  const proc = spawn("npx", ["next", "start", "-p", String(port)], { cwd: ROOT, env: { ...process.env, ...env, NEXT_DIST_DIR: distDir, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"], detached: true });
  proc.stop = () => {
    try {
      process.kill(-proc.pid, "SIGTERM");
    } catch {
      /* already exited */
    }
  };
  proc.stderr.on("data", (d) => process.stderr.write(`[next] ${d}`));
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`http://127.0.0.1:${port}/login`, { redirect: "manual" });
      return proc;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error("server did not start");
}

async function visible(locator, timeout = 8000) {
  try {
    await locator.first().waitFor({ state: "visible", timeout });
    return true;
  } catch {
    return false;
  }
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function main() {
  const browser = await chromium.launch();

  // ---------- Phase 1: no credentials ----------
  const ENV_NONE = { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "" };
  build(".next-e2e-unconfigured", ENV_NONE);
  let server = await start(".next-e2e-unconfigured", ENV_NONE, 3101);
  try {
    for (const w of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto("http://127.0.0.1:3101/dashboard");
      record(`setup-required redirect @${w}`, page.url().endsWith("/setup-required"), page.url());
      record(`setup-required content @${w}`, await page.getByText("Supabase is not connected").isVisible());
      const o = await overflow(page);
      record(`setup-required no overflow @${w}`, o <= 0, `${o}px`);
      await page.screenshot({ path: join(SHOTS, `setup-required-${w}.png`), fullPage: true });
      await ctx.close();
    }
  } finally {
    server.stop();
  }

  // ---------- Phase 2: mock Supabase ----------
  const mock = await startMockSupabase({ port: 54321 });
  const ENV_MOCK = { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_ANON_KEY: "e2e-anon-key-not-a-real-secret-0000000000" };
  build(".next-e2e-mock", ENV_MOCK);
  server = await start(".next-e2e-mock", ENV_MOCK, 3102);
  const BASE = "http://127.0.0.1:3102";
  try {
    // Auth gate + login flow
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    page.on("pageerror", (e) => consoleErrors.push(String(e)));

    await page.goto(`${BASE}/settings`);
    record("anonymous /settings -> /login?next", page.url() === `${BASE}/login?next=%2Fsettings`, page.url());
    await page.screenshot({ path: join(SHOTS, "login-390.png"), fullPage: true });

    await page.fill("#email", CREDENTIALS.email);
    await page.fill("#password", "wrong-password-1");
    await page.click("button[type=submit]");
    await page.getByText("Invalid email or password.").waitFor({ timeout: 10000 });
    record("wrong password rejected with generic message", true);

    record("email retained after failed sign-in", (await page.inputValue("#email")) === CREDENTIALS.email);
    await page.fill("#password", CREDENTIALS.password);
    await page.click("button[type=submit]");
    await page.waitForURL(`${BASE}/settings`, { timeout: 15000, waitUntil: "commit" });
    record("login redirects back to requested page", true);

    // Mobile drawer
    await page.goto(`${BASE}/dashboard`);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const drawer = page.getByRole("dialog");
    await drawer.waitFor();
    record("mobile drawer opens", await visible(drawer.getByRole("link", { name: "Distributor Database" })));
    await page.screenshot({ path: join(SHOTS, "drawer-390.png") });
    await drawer.getByRole("link", { name: "Doctor Database" }).click();
    await page.waitForURL(`${BASE}/doctors`);
    record("drawer navigation works and closes", !(await page.getByRole("dialog").isVisible().catch(() => false)));

    // Zero-state dashboard values are genuine zeros
    await page.goto(`${BASE}/dashboard`);
    await visible(page.locator("main").getByTestId("metric-total-leads"));
    record("empty dataset shows 0 total leads", (await page.locator("main").getByTestId("metric-total-leads").innerText()).trim() === "0");
    record("API usage shown as unavailable", await visible(page.locator("main").getByText("Unavailable")));
    const cookies = await ctx.storageState();
    await ctx.close();

    // Every page at every width, with fixture leads for table rendering
    for (const withLeads of [false, true]) {
      mock.setLeads(withLeads);
      for (const w of WIDTHS) {
        const c = await browser.newContext({ viewport: { width: w, height: w >= 1024 ? 900 : 800 }, deviceScaleFactor: 1, storageState: cookies });
        const p = await c.newPage();
        p.on("console", (m) => m.type() === "error" && consoleErrors.push(`${w} ${p.url()}: ${m.text()}`));
        p.on("pageerror", (e) => consoleErrors.push(`${w} ${p.url()}: ${e}`));
        for (const path of PAGES) {
          const resp = await p.goto(`${BASE}${path}`);
          await p.waitForLoadState("networkidle");
          await visible(p.locator("main h1"));
          const status = resp?.status() ?? 0;
          const o = await overflow(p);
          const tag = `${path} @${w}${withLeads ? " (fixture leads)" : ""}`;
          record(`${tag} loads`, status === 200 && p.url() === `${BASE}${path}`, `status ${status}`);
          record(`${tag} no horizontal overflow`, o <= 0, `${o}px`);
          if (withLeads ? ["/dashboard", "/lead-research", "/reports"].includes(path) : ["/dashboard", "/ai-workforce", "/settings", "/crm-pipeline"].includes(path)) {
            await p.screenshot({ path: join(SHOTS, `${path.slice(1)}-${w}${withLeads ? "-data" : ""}.png`), fullPage: true });
          }
        }
        if (w === 1440 && !withLeads) {
          await p.goto(`${BASE}/dashboard`);
          await p.getByRole("button", { name: "Collapse sidebar" }).click();
          await p.waitForTimeout(500); // width transition
          const width = await p.locator("aside").evaluate((el) => el.getBoundingClientRect().width);
          record("desktop sidebar collapses", width < 100, `${width}px`);
          await p.screenshot({ path: join(SHOTS, "dashboard-1440-collapsed.png") });
          await p.getByRole("button", { name: "Expand sidebar" }).click();
        }
        await c.close();
      }
    }
    // Labels for unimplemented modules
    const c2 = await browser.newContext({ storageState: cookies });
    const p2 = await c2.newPage();
    await p2.goto(`${BASE}/crm-pipeline`);
    record("CRM Pipeline labelled not implemented", await visible(p2.getByText("CRM pipeline management is not implemented")), p2.url());
    await p2.goto(`${BASE}/settings#pause`);
    record("Emergency pause labelled not operational", await visible(p2.getByText("The emergency pause is not operational.", { exact: false })));
    await p2.goto(`${BASE}/ai-workforce`);
    await visible(p2.locator("main li p.font-mono"));
    record("12 agents rendered", (await p2.locator("main li p.font-mono").count()) === 12);
    record("no agent shown as enabled", (await p2.getByText(/^Enabled$/).count()) === 0);

    // Sign out
    await p2.goto(`${BASE}/dashboard`);
    await p2.getByRole("button", { name: "Sign out" }).first().click();
    await p2.waitForURL(`${BASE}/login`);
    await p2.goto(`${BASE}/dashboard`);
    record("sign out ends session", p2.url().startsWith(`${BASE}/login`), p2.url());
    await c2.close();

    const relevant = consoleErrors.filter((e) => !/favicon/i.test(e));
    record("no browser console errors", relevant.length === 0, relevant.slice(0, 5).join(" | "));

    // ---------- Phase 3: Module 07A final audit (interactions, states, screenshots) ----------
    await runAudit({ browser, BASE, mock, record, visible, SHOTS });
  } finally {
    server.stop();
    mock.server.close();
    await browser.close();
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\nUI validation: ${passed}/${results.length} checks passed`);
  if (failures.length) {
    console.log("Failures:\n" + failures.map((f) => ` - ${f}`).join("\n"));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
