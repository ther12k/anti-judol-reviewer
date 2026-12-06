// Auth tests — API keys, sessions, Google OAuth helpers.
// Run with: bun test. Uses a temp SQLite DB per file; never touches the
// live DB. No secret values are printed (only prefixes / booleans).
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, seed, type Ctx } from "../src/store.ts";
import {
  createApiKey, verifyApiKey, listApiKeys, revokeApiKey, ensureBootstrapKey,
  createSession, validateSession, deleteSession, upsertGoogleUser,
  googleConfig, buildGoogleAuthUrl, exchangeCodeForTokens, fetchGoogleUserinfo,
  emailAllowed, API_KEY_PREFIX,
} from "../src/auth.ts";

let dir = "";
let ctx: Ctx;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "ajr-auth-test-"));
  ctx = openStore(dir);
  seed(ctx);
});

afterEach(() => {
  ctx.db.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("API keys", () => {
  test("create + verify: plaintext shown once, hash stored, scope kept", () => {
    const { meta, key } = createApiKey(ctx, { label: "test-app", scope: "submit", teamId: "ther12k" });
    expect(key.startsWith(API_KEY_PREFIX)).toBe(true);
    expect(key.length).toBe(36); // ajr_ + 32 hex
    const v = verifyApiKey(ctx, key);
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.meta.scope).toBe("submit");
      expect(v.meta.label).toBe("test-app");
      expect(v.meta.last_used_at).not.toBeNull();
    }
  });
  test("unknown key fails; non-ajr bearer fails", () => {
    expect(verifyApiKey(ctx, `${API_KEY_PREFIX}${"0".repeat(32)}`).ok).toBe(false);
    expect(verifyApiKey(ctx, "Bearer something-else").ok).toBe(false);
    expect(verifyApiKey(ctx, "").ok).toBe(false);
  });
  test("revoked key fails; expired key fails", () => {
    const { key } = createApiKey(ctx, { label: "rev", scope: "read", teamId: "ther12k" });
    expect(verifyApiKey(ctx, key).ok).toBe(true);
    const id = listApiKeys(ctx).find((k) => k.label === "rev")!.id;
    expect(revokeApiKey(ctx, id)).toBe(true);
    expect(verifyApiKey(ctx, key).ok).toBe(false);
    expect(revokeApiKey(ctx, "no-such-id")).toBe(false);

    const past = new Date(Date.now() - 1000).toISOString();
    const exp = createApiKey(ctx, { label: "exp", scope: "read", teamId: "ther12k", expiresAt: past });
    expect(verifyApiKey(ctx, exp.key).ok).toBe(false);
  });
  test("list hides the hash and the plaintext", () => {
    createApiKey(ctx, { label: "listed", scope: "read", teamId: "ther12k" });
    const rows = listApiKeys(ctx);
    expect(rows.length).toBe(1);
    const row = rows[0] as Record<string, unknown>;
    expect("key_hash" in row).toBe(false);
    expect("key" in row).toBe(false);
    expect(String(row.prefix).startsWith(API_KEY_PREFIX)).toBe(true);
  });
  test("bootstrap key: env-seeded once, idempotent, ignored when malformed", () => {
    const prev = process.env.AJR_BOOTSTRAP_API_KEY;
    try {
      process.env.AJR_BOOTSTRAP_API_KEY = `${API_KEY_PREFIX}${"a".repeat(32)}`;
      expect(ensureBootstrapKey(ctx, "ther12k")).toBe(true);
      expect(verifyApiKey(ctx, process.env.AJR_BOOTSTRAP_API_KEY).ok).toBe(true);
      expect(ensureBootstrapKey(ctx, "ther12k")).toBe(false); // already present
      process.env.AJR_BOOTSTRAP_API_KEY = "not-a-key";
      expect(ensureBootstrapKey(ctx, "ther12k")).toBe(false);
      delete process.env.AJR_BOOTSTRAP_API_KEY;
      expect(ensureBootstrapKey(ctx, "ther12k")).toBe(false);
    } finally {
      if (prev === undefined) delete process.env.AJR_BOOTSTRAP_API_KEY;
      else process.env.AJR_BOOTSTRAP_API_KEY = prev;
    }
  });
});

describe("sessions", () => {
  test("create + validate + delete", () => {
    const s = createSession(ctx, "rizkyz@gmail.com");
    expect(validateSession(ctx, s.id)).toBe("rizkyz@gmail.com");
    expect(validateSession(ctx, "nope")).toBeNull();
    deleteSession(ctx, s.id);
    expect(validateSession(ctx, s.id)).toBeNull();
  });
  test("expired session is rejected and cleaned up", () => {
    const past = new Date(Date.now() - 1000).toISOString();
    ctx.db.query("INSERT INTO sessions (id, user_email, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
      "expired-session-id", "rizkyz@gmail.com", past, past,
    );
    expect(validateSession(ctx, "expired-session-id")).toBeNull();
    const gone = ctx.db.query("SELECT id FROM sessions WHERE id = ?").get("expired-session-id");
    expect(gone).toBeNull();
  });
  test("upsert Google user records first and repeat logins", () => {
    upsertGoogleUser(ctx, { google_sub: "sub-1", email: "rizkyz@gmail.com", name: "Rizky", picture: "" });
    upsertGoogleUser(ctx, { google_sub: "sub-1", email: "rizkyz@gmail.com", name: "Rizky Z", picture: "https://x/p.jpg" });
    const row = ctx.db.query("SELECT * FROM users WHERE google_sub = ?").get("sub-1") as Record<string, unknown>;
    expect(row.name).toBe("Rizky Z");
    expect(row.picture).toBe("https://x/p.jpg");
  });
});

describe("Google OAuth helpers", () => {
  const cfg = {
    clientId: "test-client-id.apps.googleusercontent.com",
    clientSecret: "test-secret",
    redirectUri: "https://example.test/auth/google/callback",
    allowedEmails: ["rizkyz@gmail.com"],
  };
  test("auth URL carries client, redirect, code flow, scope, state", () => {
    const u = new URL(buildGoogleAuthUrl(cfg, "state-123"));
    expect(u.hostname).toBe("accounts.google.com");
    expect(u.searchParams.get("client_id")).toBe(cfg.clientId);
    expect(u.searchParams.get("redirect_uri")).toBe(cfg.redirectUri);
    expect(u.searchParams.get("response_type")).toBe("code");
    expect(u.searchParams.get("scope")).toContain("openid");
    expect(u.searchParams.get("scope")).toContain("email");
    expect(u.searchParams.get("state")).toBe("state-123");
  });
  test("googleConfig is null without env, present with env", () => {
    const prevId = process.env.GOOGLE_CLIENT_ID;
    const prevSecret = process.env.GOOGLE_CLIENT_SECRET;
    try {
      delete process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_SECRET;
      expect(googleConfig()).toBeNull();
      process.env.GOOGLE_CLIENT_ID = cfg.clientId;
      process.env.GOOGLE_CLIENT_SECRET = cfg.clientSecret;
      const c = googleConfig();
      expect(c?.clientId).toBe(cfg.clientId);
      expect(c?.redirectUri).toContain("/auth/google/callback");
    } finally {
      if (prevId === undefined) delete process.env.GOOGLE_CLIENT_ID; else process.env.GOOGLE_CLIENT_ID = prevId;
      if (prevSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET; else process.env.GOOGLE_CLIENT_SECRET = prevSecret;
    }
  });
  test("token exchange posts the code grant (fake fetch)", async () => {
    let seenUrl = "";
    let seenBody = "";
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      seenUrl = url;
      seenBody = String(init?.body ?? "");
      return new Response(JSON.stringify({ access_token: "at-1", token_type: "Bearer", expires_in: 3600 }), { status: 200 });
    }) as typeof fetch;
    const t = await exchangeCodeForTokens(cfg, "code-abc", fakeFetch);
    expect(t.access_token).toBe("at-1");
    expect(seenUrl).toBe("https://oauth2.googleapis.com/token");
    expect(seenBody).toContain("grant_type=authorization_code");
    expect(seenBody).toContain("code=code-abc");
    // The client secret is sent in the POST body to Google by design.
    expect(seenBody).toContain(`client_secret=${encodeURIComponent("test-secret")}`);
  });
  test("token exchange failure throws", async () => {
    const badFetch = (async () => new Response("bad", { status: 400 })) as typeof fetch;
    await expect(exchangeCodeForTokens(cfg, "code-abc", badFetch)).rejects.toThrow();
  });
  test("userinfo parses sub/email (fake fetch)", async () => {
    const fakeFetch = (async () => new Response(JSON.stringify({ sub: "sub-9", email: "rizkyz@gmail.com", name: "Rizky", picture: "" }), { status: 200 })) as typeof fetch;
    const u = await fetchGoogleUserinfo("at-1", fakeFetch);
    expect(u.sub).toBe("sub-9");
    expect(u.email).toBe("rizkyz@gmail.com");
  });
  test("email allowlist enforced; empty list allows all", () => {
    expect(emailAllowed(cfg, "rizkyz@gmail.com")).toBe(true);
    expect(emailAllowed(cfg, "RIZKYZ@GMAIL.COM")).toBe(true);
    expect(emailAllowed(cfg, "someone-else@gmail.com")).toBe(false);
    expect(emailAllowed({ ...cfg, allowedEmails: [] }, "anyone@example.com")).toBe(true);
  });
});
