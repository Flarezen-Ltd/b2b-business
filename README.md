# MetroVPS B2B Portal

Frontend for the **Whitelabel B2B API**: a reseller console and a whitelabel customer portal in one
Next.js 16 app (React 19, Tailwind CSS v4, TanStack Query, shadcn/ui, Motion, react-hook-form + zod).

## What it does

| Area                                | Routes                                                                                                                | API                                                                                      |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Landing (per domain)                | `/`                                                                                                                   | `get-site`, `get-branding`, `provider/get-platform-branding`                             |
| Reseller console (platform domain)  | `/{register,login,forgot-password,dashboard,company,brand,packages,customers,services,sales,wallet,invoices,account}` | owner auth, company, documents, review, domain, branding, funds, packages, orders, sales |
| Customer portal (reseller's domain) | `/{register,login,forgot-password,dashboard,packages,services,wallet,invoices,account}`                               | `reseller/auth/*`, wallet, packages, servers                                             |
| Uploaded files                      | `/media/*`                                                                                                            | logos and KYB documents                                                                  |

The host decides which app a path belongs to, never the URL: `src/proxy.ts` asks `get-site` and rewrites
to `app/provider` or `app/customer`. A host the API does not know gets a "Site not found" page. Old
`/provider/...` and `/customer/...` links redirect to the new paths.

## Wallet

A deposit is `pending` until it is approved: a reseller's by MetroVPS staff (in the API's admin), a
customer's by their reseller on **Funds & wallet → Customer deposits**. Money is handled in whole
minor units (`lib/utils/money.ts`), and each payment is sent with its own `tran_id`, so retrying it
cannot create a second deposit. The API returns the latest 100 transactions.

## Packages

A reseller enables packages from the MetroVPS catalog under their own names and prices; customers see
only those. The reseller's cost is the list price minus a discount that grows with their approved
deposits. Customers deploy and
manage servers from these packages, paying from their wallet.

## Run

```bash
cp .env.example .env.local
npm install
npm run dev          # localhost:3000 redirects to PLATFORM_HOST
npm run build && npm run start
npm run typecheck && npm run lint
```

Scripts use `--webpack` because some Windows machines block the native SWC/Turbopack binary.

The reseller console is served on `PLATFORM_HOST`. To try a customer portal locally,
open it by its own name, e.g. `http://dash.example.localhost:3000`: that is the `name` of the CNAME
record in **DNS records** (`get-brand` → `domain.records`), and it is what gets sent as
`X-Forwarded-Host`. The record's `value` is only the DNS target. `TENANT_HOST_OVERRIDE`, when set,
replaces the domain for customer requests.

## Seeing API traffic locally

With `npm run dev`, the terminal prints every API call: URL, request headers (including
`X-Forwarded-Host`), status, response headers and JSON body. Passwords, codes and tokens are masked.
In the browser's Network tab, `/bff/*` responses also carry `X-Debug-Api-Url`,
`X-Debug-Forwarded-Host` and `X-Debug-Api-Status`. Production builds do none of this.

## Deploying

The API runs on `api.b2b-dash.metrovps.art` behind its own Caddy. This app has a separate Caddy that
serves the platform domain **and** every verified customer domain; everything goes to the app, which
calls the API itself (`/bff/*` for data, `/media/*` for uploaded files) and sends the domain the
browser used in `X-Forwarded-Host`.

`docker-compose.yml` runs the app (`portal`, not exposed) and Caddy (ports 80/443) using the
[`Caddyfile`](Caddyfile):

- `b2b-dash.metrovps.art` gets its certificate at startup.
- Any other domain gets one on its first visit (on-demand TLS), but only if
  `GET https://api.b2b-dash.metrovps.art/api/check-domain?domain=<host>` returns 200, i.e. the domain
  is a verified customer domain. Unknown domains fail the TLS handshake.
- Plain HTTP on any domain redirects to HTTPS.

**DNS:** point `b2b-dash.metrovps.art` and `portals.metrovps.art` (A records) at this server.
Resellers add a CNAME from their domain to `portals.metrovps.art` (shown in **DNS records**).

**On the server, once:** clone this repository to `~/b2b-business`, then in that folder:

```bash
cp .env.example .env            # set the production values (see the comments)
docker compose up -d --build
docker compose ps               # portal: healthy, caddy: running
docker compose logs -f caddy    # certificates being obtained

# after changing the Caddyfile (a reload misses it when git has replaced the file)
docker compose restart caddy
```

Keep the `caddy_data` volume: it holds the certificates, and losing it can hit Let's Encrypt's rate
limits.

**Automatic deployment:** every push or merge to `staging` runs `.github/workflows/cd.yml`, which
connects to the server over SSH, pulls `staging` in `~/b2b-business`, and builds and starts the
containers there. It needs these GitHub repository secrets:

| Secret            | Value                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| `SSH_HOST`        | server host name or IP                                                       |
| `SSH_USER`        | server user that owns `~/b2b-business`                                       |
| `SSH_PRIVATE_KEY` | key without a passphrase; its public key is in that user's `authorized_keys` |
| `SSH_KNOWN_HOSTS` | output of `ssh-keyscan <SSH_HOST>`                                           |

That user must be able to run `docker` without `sudo` and `git pull` without a password (use a
read-only GitHub deploy key). Don't edit tracked files on the server: the pull can fail. There is no
automatic rollback; to undo a release, revert its merge on `staging`.

**The API decides what a host is.** `provider/*` only works for the host the API has configured as its
platform host; any other value gets 403. Check which one it accepts:

```bash
curl -H "X-Forwarded-Host: dash.metrovps.localhost:3000" https://api.b2b-dash.metrovps.art/api/get-site
# {"success":true,"message":"","data":{"area":"reseller"}}
```

`PLATFORM_HOST` (used only on localhost) must match it. On a real domain the app sends the domain the
browser used, so before going live the API's platform host has to be changed to that domain:

```bash
# on the API server
docker compose exec web python manage.py seed_provider --host b2b-dash.metrovps.art
```

`TRUST_PROXY=true` assumes your proxy sets `X-Forwarded-Host` / `X-Forwarded-For`. Set it to
`false` if the app is exposed directly.

## Branches and CI

| Branch    | Purpose                                 |
| --------- | --------------------------------------- |
| `dev`     | shared branch where new code is written |
| `staging` | testing before release                  |
| `main`    | released code                           |

Commit new work to `dev`. When it is ready, open a pull request from `dev` into `staging`, and once it
is tested there, one from `staging` into `main`. Keep all three branches: don't press **Delete branch**
after merging. Before starting new work, run `git pull origin staging` on `dev`.

**CI** (`.github/workflows/ci.yml`) runs on every push to `dev` and every pull request: format, lint, types and build.
**CD** (`.github/workflows/cd.yml`) deploys to the server when `staging` changes; the Docker image is
built there (see [Deploying](#deploying)).

## Structure

```
src/
  app/            routes: (auth) and (portal) groups; bff/ = server-side API proxy
  proxy.ts        host-based routing, nonce CSP, optimistic route guard
  features/       screens and query hooks by domain: auth, account, provider, wallet, packages, servers
  components/     ui (shadcn), shared building blocks, layouts, providers
  hooks/          mutation and UI helpers
  lib/api         browser client, endpoints, errors, query keys
  lib/server      env, route allow-list, cookies, rate limit, upstream, site branding
  config/nav.ts   sidebar entries
```

Adding an endpoint: allow it in `lib/server/routes.ts`, add it to `lib/api/endpoints.ts`, type it in
`types/api.ts`.

## Security

- The browser only calls `/bff/*`. JWTs live in `httpOnly`, `SameSite=Lax`, `__Host-` cookies and are
  stripped from responses.
- An expired access token is renewed by the BFF with `refresh-token` and the request is repeated; the
  browser never calls that endpoint. The session ends when the refresh token is rejected.
- Only documented method + path pairs are proxied.
- CSRF: custom header plus same-origin check. Rate limiting (in memory, per instance), body size
  limit, upstream timeout, no redirects followed.
- Nonce-based CSP, HSTS, `X-Frame-Options`, `nosniff`, COOP/CORP.

## API reference

Docs: `https://api.b2b-dash.metrovps.art/api/docs` (schema at `/api/schema`). Account endpoints live
under `provider/auth/*` for resellers and `reseller/auth/*` for their customers: register, OTP,
login, logout, profile (with avatar), change password, forgot/reset password and token refresh.
