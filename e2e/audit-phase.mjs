// Module 07A final audit: exercises every implemented button/form/setting,
// role restrictions, loading/empty/error states, and captures the screenshot
// gallery (deviceScaleFactor 2) in e2e/screenshots/audit/.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { CREDENTIALS, VIEWER_CREDENTIALS } from "./mock-supabase.mjs";

const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const SMALL = { viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };

export async function runAudit({ browser, BASE, mock, record, visible, SHOTS }) {
  const OUT = join(SHOTS, "audit");
  mkdirSync(OUT, { recursive: true });
  const shot = (page, name, opts = {}) => page.screenshot({ path: join(OUT, `${name}.png`), ...opts });
  const consoleErrors = [];

  async function login(options, creds = CREDENTIALS) {
    const ctx = await browser.newContext(options);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => consoleErrors.push(`${page.url()}: ${e}`));
    await page.goto(`${BASE}/login`);
    await page.fill("#email", creds.email);
    await page.fill("#password", creds.password);
    await page.click("button[type=submit]");
    await page.waitForURL(`${BASE}/dashboard`, { waitUntil: "commit", timeout: 15000 });
    await visible(page.locator("main h1"));
    return { ctx, page };
  }
  const go = async (page, path) => {
    await page.goto(`${BASE}${path}`);
    await page.waitForLoadState("networkidle");
    await visible(page.locator("main h1"));
  };
  const writesTo = (table, method) => mock.writes.filter((w) => w.table === table && (!method || w.method === method)).length;

  mock.setLeads(false);

  // ---------- Login page screenshot ----------
  {
    const ctx = await browser.newContext(MOBILE);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/login`);
    await shot(page, "01-login-mobile");
    await ctx.close();
  }

  // ---------- Empty-state screenshots (genuinely empty dataset) ----------
  const { ctx, page } = await login(MOBILE);
  await shot(page, "02-dashboard-mobile-empty", { fullPage: true });
  record("audit: empty dashboard shows zeros", (await page.locator("main").getByTestId("metric-total-leads").innerText()).trim() === "0");
  record("audit: unset budget shown as 'Not set', not ₹0", await visible(page.locator("main").getByText("Not set")));
  await go(page, "/doctors");
  record("audit: empty doctor database shows empty state", await visible(page.getByText("No leads recorded yet")));
  await shot(page, "03-empty-state-doctors-mobile", { fullPage: true });

  // ---------- Mobile navigation ----------
  await go(page, "/dashboard");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await visible(page.getByRole("dialog"));
  await page.waitForTimeout(300);
  await shot(page, "04-mobile-navigation");
  const navLabels = await page.getByRole("dialog").getByRole("link").allInnerTexts();
  record("audit: drawer lists all 14 modules", navLabels.length === 14, `${navLabels.length}`);
  await page.keyboard.press("Escape");
  record("audit: drawer closes with Escape", !(await page.getByRole("dialog").isVisible().catch(() => false)));

  // ---------- Lead form: validation, persistence, save, duplicate ----------
  await go(page, "/doctors");
  await page.getByRole("button", { name: "Add lead manually" }).click();
  await page.fill("#contact_name", "Dr. Audit Test");
  await page.getByRole("button", { name: "Save lead" }).click();
  record("audit: lead form validation messages", await visible(page.getByText("Select how this business information was obtained")));
  record("audit: lead form keeps input after validation error", (await page.inputValue("#contact_name")) === "Dr. Audit Test");
  await shot(page, "05-form-validation-error-mobile", { fullPage: true });
  await page.selectOption("#data_basis", "professional_referral");
  await page.fill("#business_email", "audit-doctor@e2e.test");
  await page.fill("#city", "Nagpur");
  await page.check("input[name=confirm_business_only]");
  const leadPosts = writesTo("leads", "POST");
  await page.evaluate(() => { window.__auditMarker = 1; });
  await page.getByRole("button", { name: "Save lead" }).click();
  record("audit: lead saved", await visible(page.getByText("Lead saved.")));
  record("audit: lead insert reached database", writesTo("leads", "POST") === leadPosts + 1);
  record("audit: new lead appears in list", await visible(page.locator("main").getByText("Dr. Audit Test")));
  record("audit: save refreshed in place (no full page reload)", await page.evaluate(() => window.__auditMarker === 1));
  record("audit: form reset after success", (await page.inputValue("#contact_name")) === "");
  await page.fill("#contact_name", "Duplicate");
  await page.fill("#business_email", "audit-doctor@e2e.test");
  await page.selectOption("#data_basis", "professional_referral");
  await page.check("input[name=confirm_business_only]");
  await page.getByRole("button", { name: "Save lead" }).click();
  record("audit: duplicate business email rejected", await visible(page.getByText("A lead with this business email already exists.")));

  // Status update + search
  await go(page, "/doctors");
  const card = page.locator("main ul li").filter({ hasText: "Dr. Audit Test" }).first();
  await card.locator("select[name=status]").selectOption("verified");
  const patches = writesTo("leads", "PATCH");
  await card.getByRole("button", { name: "Update" }).click();
  await page.waitForTimeout(1500);
  record("audit: lead status update persisted", writesTo("leads", "PATCH") === patches + 1 && mock.db.leads.some((l) => l.contact_name === "Dr. Audit Test" && l.status === "verified"));
  await go(page, "/doctors?q=zzzz");
  record("audit: search with no match shows filtered empty state", await visible(page.getByText("No leads match these filters")));

  // ---------- Campaigns ----------
  await go(page, "/research-campaigns");
  await page.getByRole("button", { name: "New campaign" }).click();
  await page.fill("#name", "Audit Pune Clinics");
  await page.fill("#target_regions", "Pune, Maharashtra");
  await page.getByRole("button", { name: "Save draft" }).click();
  record("audit: campaign draft saved", await visible(page.getByText("Draft campaign saved.")));
  await go(page, "/research-campaigns");
  await page.locator("main li").filter({ hasText: "Audit Pune Clinics" }).getByRole("button", { name: "Approve" }).click();
  await page.waitForTimeout(1500);
  record("audit: founder approval sets approved + approved_at", mock.db.research_campaigns.some((c) => c.name === "Audit Pune Clinics" && c.status === "approved" && c.approved_at));
  await go(page, "/research-campaigns");
  await page.locator("main li").filter({ hasText: "Audit Pune Clinics" }).getByRole("button", { name: "Cancel" }).click();
  await page.waitForTimeout(1500);
  record("audit: campaign cancel works", mock.db.research_campaigns.some((c) => c.name === "Audit Pune Clinics" && c.status === "cancelled"));

  // ---------- Tasks ----------
  await go(page, "/task-queue");
  await page.getByRole("button", { name: "New task" }).click();
  await page.fill("#title", "Audit manual verification task");
  await page.selectOption("#priority", "high");
  await page.getByRole("button", { name: "Add task" }).click();
  record("audit: task created", await visible(page.getByText("Task added to the queue.")));
  await go(page, "/task-queue");
  const taskRow = page.locator("main li").filter({ hasText: "Audit manual verification task" });
  await taskRow.locator("select[name=status]").selectOption("in_progress");
  await taskRow.getByRole("button", { name: "Update" }).click();
  await page.waitForTimeout(1500);
  record("audit: task status update sets started_at", mock.db.tasks.some((t) => t.status === "in_progress" && t.started_at));

  // ---------- Knowledge base ----------
  await go(page, "/knowledge-base");
  await page.getByRole("button", { name: "New entry" }).click();
  await page.fill("#title", "Audit knowledge entry");
  await page.fill("#content", "Placeholder entry created by the automated audit. Not business content.");
  await page.getByRole("button", { name: "Save draft" }).click();
  record("audit: knowledge draft saved", await visible(page.getByText("Draft entry saved.")));
  await go(page, "/knowledge-base");
  await page.locator("main li").filter({ hasText: "Audit knowledge entry" }).getByRole("button", { name: "Approve" }).click();
  await page.waitForTimeout(1500);
  record("audit: knowledge approval", mock.db.company_knowledge.some((k) => k.status === "approved" && k.approved_at));

  // ---------- Settings ----------
  await go(page, "/settings");
  await page.fill("#full_name", "E2E Founder Audited");
  await page.getByRole("button", { name: "Save profile" }).click();
  record("audit: user profile saved", await visible(page.getByText("Profile updated.")));
  await page.fill("#support_email", "not-an-email");
  await page.getByRole("button", { name: "Save company profile" }).click();
  record("audit: company profile validation", await visible(page.getByText("Enter a valid email")));
  await page.fill("#support_email", "");
  await page.getByRole("button", { name: "Save company profile" }).click();
  record("audit: company profile saved", await visible(page.getByText("Company profile saved.")));
  await page.fill("#min_qualification_score", "65");
  await page.getByRole("button", { name: "Save preferences" }).click();
  record("audit: research preferences saved", await visible(page.getByText("Research preferences saved.")));
  record("audit: research preferences persisted", mock.db.system_settings.find((s) => s.key === "research_preferences")?.value.min_qualification_score === 65);
  await page.fill("#limit_amount_monthly", "5000");
  await page.locator("form").filter({ has: page.locator("#limit_amount_monthly") }).getByRole("button", { name: "Save" }).click();
  record("audit: monthly budget saved", await visible(page.getByText("Global monthly budget saved.")));
  await page.getByRole("button", { name: "Request emergency pause" }).click();
  record("audit: emergency pause request recorded", await visible(page.getByText("Emergency pause requested. No runtime exists yet to enforce it.")));
  record("audit: pause never claims enforcement", mock.db.system_settings.find((s) => s.key === "emergency_pause")?.value.enforced_by_runtime === false);
  await go(page, "/dashboard");
  record("audit: dashboard reflects budget", await visible(page.locator("main").getByText("₹5,000.00")));
  record("audit: dashboard shows pause as not enforced", await visible(page.locator("main").getByText("Requested (not enforced)")));
  await go(page, "/settings");
  await page.getByRole("button", { name: "Clear pause request" }).click();
  record("audit: emergency pause cleared", await visible(page.getByText("Emergency pause request cleared.")));
  const viewerRow = page.locator("#users li").filter({ hasText: "viewer@e2e.test" });
  await viewerRow.locator("select[name=role]").selectOption("admin");
  await viewerRow.getByRole("button", { name: "Set role" }).click();
  await page.waitForTimeout(1500);
  record("audit: super admin can change another user's role", mock.db.profiles.find((p) => p.email === VIEWER_CREDENTIALS.email)?.role === "admin");
  mock.db.profiles.find((p) => p.email === VIEWER_CREDENTIALS.email).role = "viewer"; // restore for viewer tests
  record("audit: own role is not editable", (await page.locator("#users li").filter({ hasText: "(you)" }).locator("select").count()) === 0);
  await go(page, "/settings");
  await shot(page, "08-settings-mobile", { fullPage: true });

  // ---------- Activity log reflects actions ----------
  await go(page, "/activity-logs");
  const logCount = mock.db.activity_logs.length;
  record("audit: actions recorded in activity log", logCount >= 12, `${logCount} entries`);
  record("audit: activity log page lists entries", await visible(page.locator("main").getByText("lead.created")));
  await shot(page, "11-activity-logs-mobile", { fullPage: true });

  // ---------- AI Workforce + agent detail + integrations (mobile) ----------
  await go(page, "/ai-workforce");
  await shot(page, "06-ai-workforce-mobile", { fullPage: true });
  const gro01 = page.locator("main li").filter({ hasText: "GRO-01" }).first();
  await gro01.screenshot({ path: join(OUT, "07-agent-detail-GRO-01.png") });
  const gro05 = page.locator("main li").filter({ hasText: "GRO-05" }).first();
  await gro05.screenshot({ path: join(OUT, "07b-agent-detail-GRO-05-locked.png") });
  const disabledBadges = await page.locator("main li").getByText("Disabled", { exact: true }).count();
  record("audit: all 12 agents show Disabled", disabledBadges === 12, `${disabledBadges}`);
  record("audit: 4 eligible, 8 locked", (await page.locator("main").getByText(/Phase 01 · Eligible/).count()) === 4 && (await page.locator("main").getByText(/· Locked/).count()) === 8);
  record("audit: no enable control exists for agents", (await page.locator("main").getByRole("button").count()) === 0);
  await go(page, "/integrations");
  await shot(page, "09-api-integrations-mobile", { fullPage: true });
  record("audit: no integration shown as connected except Supabase", (await page.locator("main li").getByText("Connected").count()) === 0);
  await ctx.close();

  // ---------- 360px pass over audited pages ----------
  {
    const { ctx: c, page: p } = await login(SMALL);
    for (const path of ["/dashboard", "/doctors", "/settings", "/ai-workforce", "/integrations", "/research-campaigns", "/task-queue", "/knowledge-base"]) {
      await go(p, path);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      record(`audit: ${path} @360 with data has no overflow`, o <= 0, `${o}px`);
    }
    await shot(p, "02b-dashboard-360-with-data", { fullPage: true });
    await c.close();
  }

  // ---------- Desktop screenshots ----------
  {
    mock.setLeads(true);
    const { ctx: c, page: p } = await login(DESKTOP);
    await go(p, "/dashboard");
    await shot(p, "10-dashboard-desktop");
    await go(p, "/ai-workforce");
    await shot(p, "06b-ai-workforce-desktop", { fullPage: true });
    await go(p, "/settings");
    await shot(p, "08b-settings-desktop");
    await go(p, "/integrations");
    await shot(p, "09b-api-integrations-desktop");
    await go(p, "/doctors");
    await shot(p, "12-doctor-database-desktop");

    // ---------- Loading state ----------
    await go(p, "/dashboard");
    mock.control.delayMs = 3000;
    await p.getByRole("link", { name: "Reports and Analytics" }).click();
    record("audit: pending indicator shown on nav link during slow navigation", await visible(p.getByRole("status", { name: "Loading page" }), 2500));
    await shot(p, "13-loading-state-desktop");
    await p.waitForURL(`${BASE}/reports`, { timeout: 15000 });
    mock.control.delayMs = 0;

    // ---------- Error states: partial outage ----------
    mock.control.failTables = new Set(["leads", "research_campaigns", "activity_logs"]);
    await go(p, "/dashboard");
    const total = (await p.locator("main").getByTestId("metric-total-leads").innerText()).trim();
    record("audit: outage shows Unavailable, never a number", total.includes("Unavailable") && !/\d/.test(total), total);
    await shot(p, "14-error-state-dashboard-outage");
    await go(p, "/doctors");
    record("audit: lead table outage shows error state", await visible(p.getByText("Could not load data")));
    // ---------- Error state: auth lookup unavailable ----------
    mock.control.failTables = new Set(["profiles"]);
    await p.goto(`${BASE}/dashboard`);
    record("audit: profile lookup outage shows service-unavailable, not 'access not provisioned'", await visible(p.getByText("Service temporarily unavailable")));
    await shot(p, "15-error-state-auth-unavailable");
    mock.control.failTables = new Set();
    await c.close();
  }

  // ---------- Viewer role restrictions ----------
  {
    mock.setLeads(true);
    const { ctx: c, page: p } = await login(MOBILE, VIEWER_CREDENTIALS);
    await go(p, "/doctors");
    record("viewer: no add-lead button", (await p.getByRole("button", { name: "Add lead manually" }).count()) === 0);
    record("viewer: no status update controls", (await p.locator('main select[aria-label="Lead status"]').count()) === 0 && (await p.locator("main").getByRole("button", { name: "Update" }).count()) === 0);
    await go(p, "/research-campaigns");
    record("viewer: no campaign controls", (await p.getByRole("button", { name: /New campaign|Approve|Cancel/ }).count()) === 0);
    await p.goto(`${BASE}/integrations`);
    await p.waitForURL(/dashboard\?denied=1/, { timeout: 10000 }).catch(() => {});
    record("viewer: /integrations redirected with access denied", p.url().includes("/dashboard?denied=1") && (await visible(p.getByText("Access denied"))), p.url());
    await go(p, "/settings");
    record("viewer: company profile read-only", await p.locator("#company_name").isDisabled());
    record("viewer: no users/roles section", (await p.locator("#users").count()) === 0);
    record("viewer: no emergency pause control", (await p.getByRole("button", { name: /emergency pause/i }).count()) === 0);
    await c.close();
  }

  record("audit: no uncaught page errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
}
