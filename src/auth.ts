// Auth upgrade (2026-12-06): API keys for /api/v1 + Google OAuth (Gmail)
// dashboard login + sessions. No secret values are ever logged or returned
// except at creation time (API key plaintext, shown once).
//
// API key format: `ajr_` + 32 hex chars (128-bit random). Only the SHA-256
// hash is stored. Clients send it as `Authorization: Bearer ajr_...`.
// Scopes: 'read' (GET only) or 'submit' (read + write). The operator token
// (SIM_API_TOKEN) keeps working alongside keys during the transition.
// A key can also be env-seeded at startup via AJR_BOOTSTRAP_API_KEY.
//
// Google OAuth 2.0 (authorization-code flow): client ID/secret come from
// env only (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET, never in code or
// files). See docs/google-oauth-setup.md for the Console steps Rizky must
// do — the server cannot create the OAuth client itself.

import { createHash, randomBytes } from "node:crypto";
import { type Ctx, nowIso, newId, audit } from "./store.ts";

export type ApiScope = "read" | "submit";

export interface ApiKeyMeta {
  id: string;
  prefix: string;
  label: string;
  team_id: string;
  scope: ApiScope;
  created_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
}

export const API_KEY_PREFIX = "ajr_";
export const SESSION_COOKIE = "ajr_session";
export const SESSION_TTL_SECONDS = 30 * 24 * 3600; // 30 days

export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function newApiKeyPlaintext(): string {
  return `${API_KEY_PREFIX}${randomBytes(16).toString("hex")}`;
}

export function createApiKey(
  ctx: Ctx,
  opts: { label: string; scope: ApiScope; teamId: string; expiresAt?: string | null },
): { meta: ApiKeyMeta; key: string } {
  const key = newApiKeyPlaintext();
  const id = newId();
  const created = nowIso();
  ctx.db.query(
    "INSERT INTO ajr_api_keys (id, key_hash, prefix, label, team_id, scope, created_at, expires_at, revoked_at, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(id, hashApiKey(key), key.slice(0, 12), opts.label, opts.teamId, opts.scope, created, opts.expiresAt ?? null, null, null);
  audit(ctx, "admin", "apikey.create", "api_key", id, { label: opts.label, scope: opts.scope, team_id: opts.teamId });
  return {
    meta: { id, prefix: key.slice(0, 12), label: opts.label, team_id: opts.teamId, scope: opts.scope, created_at: created, expires_at: opts.expiresAt ?? null, revoked_at: null, last_used_at: null },
    key,
  };
}

export function verifyApiKey(ctx: Ctx, key: string): { ok: true; meta: ApiKeyMeta } | { ok: false } {
  if (!key.startsWith(API_KEY_PREFIX)) return { ok: false };
  const row = ctx.db.query("SELECT * FROM ajr_api_keys WHERE key_hash = ?").get(hashApiKey(key)) as
    | (ApiKeyMeta & { key_hash: string })
    | null;
  if (!row) return { ok: false };
  if (row.revoked_at) return { ok: false };
  if (row.expires_at && Date.parse(row.expires_at) <= Date.now()) return { ok: false };
  const usedAt = nowIso();
  ctx.db.query("UPDATE ajr_api_keys SET last_used_at = ? WHERE id = ?").run(usedAt, row.id);
  const { key_hash: _h, ...meta } = row;
  return { ok: true, meta: { ...meta, last_used_at: usedAt } };
}

export function listApiKeys(ctx: Ctx): ApiKeyMeta[] {
  return ctx.db.query(
    "SELECT id, prefix, label, team_id, scope, created_at, expires_at, revoked_at, last_used_at FROM ajr_api_keys ORDER BY created_at DESC",
  ).all() as ApiKeyMeta[];
}

export function revokeApiKey(ctx: Ctx, id: string): boolean {
  const row = ctx.db.query("SELECT id FROM ajr_api_keys WHERE id = ?").get(id) as { id: string } | null;
  if (!row) return false;
  ctx.db.query("UPDATE ajr_api_keys SET revoked_at = ? WHERE id = ?").run(nowIso(), id);
  audit(ctx, "admin", "apikey.revoke", "api_key", id, {});
  return true;
}

// Env-seeded bootstrap key: if AJR_BOOTSTRAP_API_KEY is set and no key with
// that hash exists yet, store it (scope submit, label "bootstrap"). The
// value itself is never logged; Rizky reads it back from the machine file
// where it was placed, or creates keys via the operator endpoint instead.
export function ensureBootstrapKey(ctx: Ctx, teamId: string): boolean {
  const raw = process.env.AJR_BOOTSTRAP_API_KEY ?? "";
  if (!raw || !raw.startsWith(API_KEY_PREFIX)) return false;
  const existing = ctx.db.query("SELECT id FROM ajr_api_keys WHERE key_hash = ?").get(hashApiKey(raw)) as { id: string } | null;
  if (existing) return false;
  ctx.db.query(
    "INSERT INTO ajr_api_keys (id, key_hash, prefix, label, team_id, scope, created_at, expires_at, revoked_at, last_used_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(newId(), hashApiKey(raw), raw.slice(0, 12), "bootstrap", teamId, "submit", nowIso(), null, null, null);
  return true;
}

// ---------- sessions (Gmail login) ----------

export function createSession(ctx: Ctx, email: string): { id: string; expiresAt: string } {
  const id = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  ctx.db.query("INSERT INTO sessions (id, user_email, created_at, expires_at) VALUES (?, ?, ?, ?)").run(id, email, nowIso(), expiresAt);
  return { id, expiresAt };
}

export function validateSession(ctx: Ctx, id: string): string | null {
  const row = ctx.db.query("SELECT user_email, expires_at FROM sessions WHERE id = ?").get(id) as { user_email: string; expires_at: string } | null;
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    ctx.db.query("DELETE FROM sessions WHERE id = ?").run(id);
    return null;
  }
  return row.user_email;
}

export function deleteSession(ctx: Ctx, id: string) {
  ctx.db.query("DELETE FROM sessions WHERE id = ?").run(id);
}

export function upsertGoogleUser(ctx: Ctx, u: { google_sub: string; email: string; name: string; picture: string }): void {
  const now = nowIso();
  ctx.db.query(
    "INSERT INTO users (google_sub, email, name, picture, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture, last_login_at = excluded.last_login_at",
  ).run(u.google_sub, u.email, u.name, u.picture, now, now);
}

// ---------- Google OAuth 2.0 ----------

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  allowedEmails: string[]; // empty = any Google account may log in
}

export function googleConfig(): GoogleConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  if (!clientId || !clientSecret) return null;
  const base = process.env.PUBLIC_BASE_URL ?? "https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech";
  return {
    clientId,
    clientSecret,
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? `${base.replace(/\/$/, "")}/auth/google/callback`,
    allowedEmails: (process.env.GOOGLE_ALLOWED_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  };
}

export function buildGoogleAuthUrl(cfg: GoogleConfig, state: string): string {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", cfg.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email profile");
  u.searchParams.set("state", state);
  u.searchParams.set("access_type", "online");
  u.searchParams.set("prompt", "select_account");
  return u.toString();
}

export function newOAuthState(): string {
  return randomBytes(16).toString("hex");
}

export interface GoogleTokens {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface GoogleUserinfo {
  sub: string;
  email: string;
  name: string;
  picture: string;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export async function exchangeCodeForTokens(
  cfg: GoogleConfig,
  code: string,
  fetchFn: FetchFn = fetch,
): Promise<GoogleTokens> {
  const res = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      redirect_uri: cfg.redirectUri,
      grant_type: "authorization_code",
    }).toString(),
  });
  if (!res.ok) throw new Error(`token exchange failed: HTTP ${res.status}`);
  return (await res.json()) as GoogleTokens;
}

export async function fetchGoogleUserinfo(accessToken: string, fetchFn: FetchFn = fetch): Promise<GoogleUserinfo> {
  const res = await fetchFn("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`userinfo failed: HTTP ${res.status}`);
  const u = (await res.json()) as { sub?: string; email?: string; name?: string; picture?: string };
  if (!u.sub || !u.email) throw new Error("userinfo missing sub/email");
  return { sub: u.sub, email: u.email, name: u.name ?? "", picture: u.picture ?? "" };
}

export function emailAllowed(cfg: GoogleConfig, email: string): boolean {
  if (cfg.allowedEmails.length === 0) return true;
  return cfg.allowedEmails.includes(email.toLowerCase());
}
