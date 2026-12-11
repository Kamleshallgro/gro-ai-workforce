import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const getUser = vi.fn();
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser } }),
}));

const ORIGINAL = { ...process.env };

async function run(path: string) {
  const { updateSession } = await import("@/lib/supabase/middleware");
  return updateSession(new NextRequest(new URL(path, "http://localhost:3000")));
}

describe("middleware session gate", () => {
  beforeEach(() => {
    vi.resetModules();
    getUser.mockReset();
  });
  afterEach(() => {
    process.env = { ...ORIGINAL };
  });

  it("sends every route to /setup-required when Supabase is not configured", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const res = await run("/dashboard");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/setup-required");
    expect(getUser).not.toHaveBeenCalled();
  });

  describe("when configured", () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abcdefgh.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJ" + "x".repeat(60);
    });

    it("redirects anonymous users from protected routes to /login with next", async () => {
      getUser.mockResolvedValue({ data: { user: null } });
      const res = await run("/settings");
      expect(res.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fsettings");
    });

    it("lets anonymous users reach /login", async () => {
      getUser.mockResolvedValue({ data: { user: null } });
      const res = await run("/login");
      expect(res.headers.get("location")).toBeNull();
    });

    it("sends signed-in users from /login to /dashboard", async () => {
      getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
      const res = await run("/login");
      expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
    });

    it("lets signed-in users through to protected routes", async () => {
      getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
      const res = await run("/doctors");
      expect(res.headers.get("location")).toBeNull();
    });

    it("hides /setup-required once configured", async () => {
      const res = await run("/setup-required");
      expect(res.headers.get("location")).toBe("http://localhost:3000/login");
    });
  });
});
