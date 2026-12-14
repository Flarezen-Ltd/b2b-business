# MetroVPS B2B Portal

Frontend for the **Whitelabel B2B API**: a reseller console and a whitelabel customer portal in one
Next.js 16 app (React 19, Tailwind CSS v4, TanStack Query, Redux Toolkit, react-hook-form + zod).

## What it does

| Area                                | Routes                                                                       | API                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Landing (per domain)                | `/`                                                                          | `get-site`, `get-branding`, `provider/get-platform-branding` |
| Reseller console (platform domain)  | `/provider/{register,login,forgot-password,dashboard,company,brand,account}` | owner auth, company, documents, review, domain, branding     |
| Customer portal (reseller's domain) | `/customer/{register,login,forgot-password,dashboard,account}`               | `reseller/auth/*`                                            |
| Uploaded files                      | `/media/*`                                                                   | logos and KYB documents                                      |

## Run

```bash
cp .env.example .env.local
npm install
npm run dev          # http://localhost:3000
npm run build && npm run start
npm run typecheck && npm run lint
```

Scripts use `--webpack` because some Windows machines block the native SWC/Turbopack binary.

On `localhost` the reseller console acts as the platform domain. To try a customer portal locally,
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

```caddyfile
{
    on_demand_tls {
        ask https://api.b2b-dash.metrovps.art/api/check-domain
    }
}

b2b-dash.metrovps.art {
    reverse_proxy portal:3000
}

https:// {
    tls {
        on_demand
    }
    reverse_proxy portal:3000
}
```

**The API decides what a host is.** `provider/*` only works for the host the API has configured as its
platform host; any other value gets 403. Check which one it accepts:

```bash
curl -H "X-Forwarded-Host: dash.metrovps.localhost:3000" https://api.b2b-dash.metrovps.art/api/get-site
# {"success":true,"message":"","data":{"area":"reseller"}}
```

`PLATFORM_HOST` (used only on localhost) must match it. On a real domain the app sends the domain the
browser used, so before going live the API's platform host has to be changed to that domain.

`TRUST_PROXY=true` assumes your proxy sets `X-Forwarded-Host` / `X-Forwarded-For`. Set it to
`false` if the app is exposed directly.

## Branches and CI/CD

| Branch    | Purpose                | A push here deploys to |
| --------- | ---------------------- | ---------------------- |
| `main`    | released code          | `production`           |
| `staging` | testing before release | `staging`              |

Work on a branch cut from `staging`, open a pull request into `staging`, and once it is tested there
open a pull request from `staging` into `main`.

- **CI** (`.github/workflows/ci.yml`) runs on every pull request: format, lint, types, build and a
  Docker image build.
- **CD** (`.github/workflows/cd.yml`) runs on a push to `staging` or `main`: the same checks, then the
  image is pushed to `ghcr.io`, then `scripts/deploy.sh` runs on the server.

Deployment is skipped until a server is configured. In **Settings → Environments**, create `staging`
and `production` and give each:

| Kind     | Name                  | Value                                              |
| -------- | --------------------- | -------------------------------------------------- |
| variable | `DEPLOY_HOST`         | server address                                     |
| variable | `DEPLOY_USER`         | SSH user that may run `docker`                     |
| variable | `APP_PORT` (optional) | local port, default 3001 staging / 3000 production |
| secret   | `DEPLOY_SSH_KEY`      | private key for that user                          |
| secret   | `DEPLOY_KNOWN_HOSTS`  | output of `ssh-keyscan <server>`                   |

On the server, put the settings from `.env.example` in `~/b2b-staging.env` or
`~/b2b-production.env`. The container listens on `127.0.0.1` only; point the reverse proxy at it.

## Structure

```
src/
  app/            routes: (auth) and (portal) groups; bff/ = server-side API proxy
  proxy.ts        nonce CSP + optimistic route guard
  features/       screens by domain: auth, account, provider, landing
  components/     ui primitives, layouts, providers
  hooks/          queries, mutation helper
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
