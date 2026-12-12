// TEST-ONLY stand-in for the Supabase Auth + PostgREST HTTP API.
// Used solely by e2e/run-ui-validation.mjs so the real application auth flow
// (password sign-in -> cookie session -> getUser -> REST reads) can be exercised
// in a browser without a live Supabase project. Never used by the app itself.
import http from "node:http";
import { randomUUID } from "node:crypto";

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER_ID = "00000000-0000-4000-8000-0000000000a1";
const VIEWER_ID = "00000000-0000-4000-8000-0000000000a3";
export const CREDENTIALS = { email: "founder@e2e.test", password: "e2e-password-123" };
export const VIEWER_CREDENTIALS = { email: "viewer@e2e.test", password: "e2e-viewer-pass-123" };
const ACCOUNTS = [
  { ...CREDENTIALS, id: USER_ID },
  { ...VIEWER_CREDENTIALS, id: VIEWER_ID },
];

function jwt(account) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: account.id, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now, email: account.email, n: Math.random() })}.e2e-signature`;
}
const toUser = (a) => ({ id: a.id, aud: "authenticated", role: "authenticated", email: a.email, app_metadata: {}, user_metadata: {}, created_at: "2026-12-01T00:00:00Z" });
let validTokens = new Map(); // token -> account

const AGENTS = [
  ["GRO-01", "Lead Research Executive", "Research", 1, "eligible"],
  ["GRO-02", "Data Verification Executive", "Research", 1, "eligible"],
  ["GRO-03", "Lead Qualification Executive", "Sales Operations", 1, "eligible"],
  ["GRO-04", "Client Outreach Executive", "Sales", 2, "locked"],
  ["GRO-05", "AI Sales Executive", "Sales", 2, "locked"],
  ["GRO-06", "Doctor Relationship Manager", "Partnerships", 3, "locked"],
  ["GRO-07", "Distributor Development Manager", "Partnerships", 3, "locked"],
  ["GRO-08", "Follow-up Executive", "Sales", 2, "locked"],
  ["GRO-09", "Sales Conversion Manager", "Sales", 3, "locked"],
  ["GRO-10", "Customer Retention Manager", "Customer Success", 4, "locked"],
  ["GRO-11", "Digital Marketing Manager", "Marketing", 4, "locked"],
  ["GRO-12", "AI Business Manager", "Management", 1, "eligible"],
].map(([id, title, department, activation_phase, phase_status]) => ({
  id, title, department, activation_phase, phase_status,
  description: `${title} (seed identity).`,
  configuration_status: "not_configured", operational_status: "disabled", runtime_implemented: false, founder_approved_at: null,
}));

const fixtureLeads = (withLeads) =>
  withLeads
    ? [
        { id: "11111111-1111-4111-8111-111111111111", lead_type: "clinic", organization_name: "E2E Fixture Ayurveda Wellness Centre", contact_name: "E2E Contact", designation: "Manager", specialization: "Panchakarma", business_email: "clinic@e2e.test", business_phone: "+91 20 0000 0000", website: null, city: "Pune", state: "Maharashtra", status: "new", pipeline_stage: "none", data_basis: "public_business_listing", created_at: "2026-12-10T10:00:00Z" },
        { id: "22222222-2222-4222-8222-222222222222", lead_type: "doctor", organization_name: null, contact_name: "E2E Fixture Doctor", designation: "Vaidya", specialization: "Kayachikitsa", business_email: null, business_phone: null, website: null, city: "Kochi", state: "Kerala", status: "verified", pipeline_stage: "none", data_basis: "professional_referral", created_at: "2026-12-09T10:00:00Z" },
        { id: "33333333-3333-4333-8333-333333333333", lead_type: "distributor", organization_name: "E2E Fixture Distributors Pvt Ltd", contact_name: null, designation: null, specialization: "Herbal products", business_email: "sales@e2e.test", business_phone: null, website: "https://e2e.test", city: "Jaipur", state: "Rajasthan", status: "qualified", pipeline_stage: "prospect", data_basis: "trade_event", created_at: "2026-12-08T10:00:00Z" },
      ]
    : [];

function tables(withLeads) {
  return {
    profiles: [
      { id: USER_ID, email: CREDENTIALS.email, full_name: "E2E Founder", role: "super_admin", is_active: true, timezone: "Asia/Kolkata", created_at: "2026-12-01T00:00:00Z" },
      { id: VIEWER_ID, email: VIEWER_CREDENTIALS.email, full_name: "E2E Viewer", role: "viewer", is_active: true, timezone: "Asia/Kolkata", created_at: "2026-12-02T00:00:00Z" },
    ],
    agents: AGENTS,
    leads: fixtureLeads(withLeads),
    research_campaigns: [],
    tasks: [],
    activity_logs: [],
    company_knowledge: [],
    operational_budgets: [],
    integration_settings: [
      { id: "i1", provider: "ai_model_provider", display_name: "AI Model Provider", category: "ai_model", status: "not_configured", is_enabled: false, last_checked_at: null, notes: "Planned for Module 07B+." },
      { id: "i2", provider: "places_directory", display_name: "Business Places Directory", category: "data_source", status: "not_configured", is_enabled: false, last_checked_at: null, notes: "Planned." },
      { id: "i3", provider: "whatsapp_business", display_name: "WhatsApp Business", category: "communication", status: "not_configured", is_enabled: false, last_checked_at: null, notes: "Locked in 07A." },
      { id: "i4", provider: "email_delivery", display_name: "Email Delivery", category: "communication", status: "not_configured", is_enabled: false, last_checked_at: null, notes: "Locked in 07A." },
    ],
    system_settings: [
      { key: "company_profile", value: { company_name: "GRO AYURVEDA", website: "https://groayurveda.com", industry: "Ayurveda", country: "India", support_email: null, address: null }, updated_at: "2026-12-01T00:00:00Z" },
      { key: "timezone", value: "Asia/Kolkata", updated_at: "2026-12-01T00:00:00Z" },
      { key: "research_preferences", value: { target_lead_types: ["doctor", "clinic", "distributor"], target_regions: [], require_manual_verification: true, min_qualification_score: 60, daily_research_limit: 0 }, updated_at: "2026-12-01T00:00:00Z" },
      { key: "emergency_pause", value: { requested: false, reason: null, requested_at: null, enforced_by_runtime: false }, updated_at: "2026-12-01T00:00:00Z" },
    ],
  };
}

function applyFilters(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (k === "or") {
      // Supports the `col.ilike.%term%,col2.ilike.%term%` form used by lead search.
      const conds = v.replace(/^\(|\)$/g, "").split(",").map((c) => c.match(/^(\w+)\.ilike\.(.*)$/)).filter(Boolean);
      if (conds.length) {
        out = out.filter((r) => conds.some(([, col, pat]) => String(r[col] ?? "").toLowerCase().includes(pat.replace(/[%*]/g, "").toLowerCase())));
      }
      continue;
    }
    if (["select", "order", "limit", "offset"].includes(k)) continue;
    if (v.startsWith("eq.")) out = out.filter((r) => String(r[k]) === v.slice(3));
    else if (v.startsWith("neq.")) out = out.filter((r) => String(r[k]) !== v.slice(4));
    else if (v.startsWith("in.(")) {
      const set = v.slice(4, -1).split(",").map((s) => s.replace(/"/g, ""));
      out = out.filter((r) => set.includes(String(r[k])));
    }
  }
  return out;
}

export function startMockSupabase({ port = 54321, withLeads = false } = {}) {
  const db = tables(withLeads);
  const requests = [];
  const writes = [];
  const control = { failTables: new Set(), delayMs: 0 };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => setTimeout(handle, req.url.startsWith("/rest/") ? control.delayMs : 0));
    function handle() {
      const url = new URL(req.url, `http://127.0.0.1:${port}`);
      requests.push(`${req.method} ${url.pathname}${url.search}`);
      const send = (status, data, headers = {}) => {
        res.writeHead(status, { "content-type": "application/json", ...headers });
        res.end(data === undefined ? "" : JSON.stringify(data));
      };

      if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") {
        const creds = JSON.parse(body || "{}");
        const account = ACCOUNTS.find((a) => a.email === creds.email && a.password === creds.password);
        if (!account) return send(400, { error: "invalid_grant", error_description: "Invalid login credentials", code: "invalid_credentials" });
        const access_token = jwt(account);
        validTokens.set(access_token, account);
        return send(200, { access_token, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: `e2e-refresh-${account.id}`, user: toUser(account) });
      }
      if (url.pathname === "/auth/v1/user") {
        const token = (req.headers.authorization || "").replace(/^Bearer /, "");
        return validTokens.has(token) ? send(200, toUser(validTokens.get(token))) : send(401, { code: 401, msg: "invalid JWT" });
      }
      if (url.pathname === "/auth/v1/logout") {
        validTokens.delete((req.headers.authorization || "").replace(/^Bearer /, ""));
        return send(204);
      }
      const m = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/);
      if (m) {
        const table = m[1];
        if (control.failTables.has(table) || control.failTables.has("*")) return send(503, { code: "PGRST000", message: "E2E simulated database outage" });
        const token = (req.headers.authorization || "").replace(/^Bearer /, "");
        if (!validTokens.has(token)) return send(401, { code: "42501", message: "permission denied" });
        db[table] = db[table] ?? [];
        const wantsObject = (req.headers.accept || "").includes("vnd.pgrst.object");
        const reply = (status, rows) => {
          const headers = { "content-range": `${rows.length ? `0-${rows.length - 1}` : "*"}/${rows.length}` };
          if (wantsObject) return rows[0] ? send(status, rows[0], headers) : send(406, { code: "PGRST116", message: "no rows" });
          return send(status, req.method === "HEAD" ? undefined : rows, headers);
        };
        if (req.method === "HEAD" || req.method === "GET") {
          let rows = applyFilters(db[table], url.searchParams);
          if (table === "activity_logs") rows = rows.map((r) => ({ ...r, profiles: db.profiles.find((p) => p.id === r.actor_user_id) ?? null })).sort((a, b) => b.created_at.localeCompare(a.created_at));
          return reply(200, rows);
        }
        const payload = JSON.parse(body || "{}");
        if (req.method === "POST") {
          const items = (Array.isArray(payload) ? payload : [payload]).map((r) => ({ id: table === "activity_logs" ? db[table].length + 1 : randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...r }));
          if (table === "leads" && items.some((i) => i.business_email && db.leads.some((l) => l.business_email === i.business_email))) return send(409, { code: "23505", message: "duplicate key value violates unique constraint" });
          db[table].push(...items);
          writes.push({ method: "POST", table, items });
          return reply(201, items);
        }
        if (req.method === "PATCH") {
          const rows = applyFilters(db[table], url.searchParams);
          rows.forEach((r) => Object.assign(r, payload, { updated_at: new Date().toISOString() }));
          writes.push({ method: "PATCH", table, filter: url.search, payload });
          return reply(200, rows);
        }
        return send(405, { message: "method not mocked" });
      }
      send(404, { message: "not mocked" });
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve({ server, requests, writes, db, control, setLeads: (on) => (db.leads = fixtureLeads(on)) })));
}
