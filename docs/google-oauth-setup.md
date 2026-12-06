# Google OAuth setup — dashboard login via Gmail

The AJR dashboard can log in with Gmail (Google OAuth 2.0) instead of the
operator token. **Muse cannot create the Google OAuth client** — that step
needs a human in the Google Cloud Console with the Google account. This
doc is the exact checklist for Rizky.

## 1. Create the OAuth client (Google Cloud Console)

1. Open https://console.cloud.google.com and sign in with the Google
   account that should own the app (the Andromax account).
2. Top bar → project picker → **New Project**. Name it e.g. `AJR`.
   Wait for it to be created, then make sure it is the selected project.
3. Left menu → **APIs & Services → OAuth consent screen**.
   - User type: **External** → Create.
   - App name: `AJR`. User support email: your Gmail. Developer contact
     information: your Gmail. → **Save and Continue** (scopes and test
     users can stay default for now).
   - The app stays in **Testing** mode: only the Google accounts listed
     under **Test users** can log in. Add your Gmail there (Audience →
     Test users → Add users). (Publishing the app removes that limit but
     asks for verification for sensitive scopes — `openid email profile`
     are not sensitive, so publishing is also fine.)
4. Left menu → **APIs & Services → Credentials** → **+ Create Credentials
   → OAuth client ID**.
   - Application type: **Web application**. Name: `AJR dashboard`.
   - **Authorized redirect URIs** → **Add URI**, exactly:
     `https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech/auth/google/callback`
     (no trailing slash, https, the live InstaBox URL).
   - **Create**. Copy the **Client ID** and **Client Secret** that appear.
     They are secrets — never paste them into chat, docs, or code.

## 2. Put the values on the machine

On the InstaBox machine (`dailystand-test`), the server reads them from
environment variables at startup. Restart the sim with them set:

```sh
cd /data/home/imphnen-sim
# create the env file once (mode 600, never committed):
cat > .env.oauth <<'EOF'
GOOGLE_CLIENT_ID=<paste the client ID>
GOOGLE_CLIENT_SECRET=<paste the client secret>
GOOGLE_ALLOWED_EMAILS=rizkyz@gmail.com
EOF
chmod 600 .env.oauth
# restart (stop the old process by PID, then start with the env loaded):
pkill -f 'sim-bundle.mj[s]'; sleep 1
nohup env PORT=3000 $(cat .env.oauth | xargs) bun run sim-bundle.mjs > server.log 2>&1 &
```

Notes:
- `GOOGLE_ALLOWED_EMAILS` is a comma-separated allowlist. If it is
  empty/unset, any Google account may log in (the sim data is rehearsal
  data, but the allowlist is recommended).
- `GOOGLE_REDIRECT_URI` can be set explicitly if the public URL ever
  changes; by default it is `PUBLIC_BASE_URL` + `/auth/google/callback`
  (default base = the InstaBox URL above).
- If the InstaBox machine is ever recreated with a new public URL, the
  **Authorized redirect URI in step 1 must be updated to the new URL**,
  or Google will refuse the login with `redirect_uri_mismatch`.
- The server logs only whether OAuth is configured, never the values.
  `GET /auth/google` with no config shows the setup page instead of
  failing silently.

## 3. Test

1. Open https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech/dashboard
   in a fresh browser (or log out first).
2. Click **Masuk dengan Gmail** → pick the Google account → you land
   back on the dashboard, logged in (header shows the Gmail address).
3. The operator token login still works below the Gmail button.
4. **Keluar** (logout) ends the Gmail session.

## What is verified without credentials

- The OAuth code path is unit-tested with a fake Google (`bun test`:
  auth URL, code exchange, userinfo, allowlist).
- With no credentials set, `/auth/google` renders the setup page and the
  dashboard still offers the Gmail button — verified live after deploy.
- The live Google round-trip (real account login) is blocked until the
  steps above are done; that is the only remaining OAuth item.
