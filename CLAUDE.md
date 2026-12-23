# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Stack

Next.js 16 (App Router, webpack), React 19, TypeScript, Tailwind v4, shadcn/ui (new-york, neutral, CSS variables), TanStack Query, react-hook-form + zod, sonner, Motion (`motion/react`, only for `MotionConfig`), lucide icons. Fonts: Manrope and Geist Mono for the app, Inter and Outfit (`font-display`) for the landing page only, all bundled in `src/app/fonts` so the build never needs Google Fonts. The app (console, portals, sign-in) is plain shadcn; the landing page keeps the classic look (gradient buttons, spotlight cards) and is separate: its tokens and fonts are under `.landing` in `globals.css` and its button and spotlight are in `features/landing`. Dark by default. The backend is the Django API in `../backend`. This is the main frontend; `../frontend` is an older, secondary one.

## Commands

```bash
npm run dev          # next dev --webpack on :3000 (open http://dash.metrovps.localhost:3000)
npm run build        # production build; the real check that everything compiles
npm run typecheck    # tsc --noEmit (run `npx next typegen` first if route types are missing; after moving a route, stale `.next/types` errors clear on the next build)
npm run lint         # eslint
npx prettier --check src
npx knip             # unused files, exports and dependencies
```

No test suite. Only one `next dev` can run per project, so check against the dev server already running on :3000 instead of starting another.

## How a request is routed

- **The host decides the app; the URL never names it.** `/login`, `/dashboard`, `/wallet`… are the reseller console on the platform host (`PLATFORM_HOST`) and a customer portal on any reseller's host. `src/proxy.ts` asks the API's `get-site` (via `lib/server/site-route.ts`, cached a minute per host) and rewrites `/x` to `src/app/provider/x` (`area: "reseller"`) or `src/app/customer/x` (`area: "portal"`). `/` is the landing page for both.
- Plain `localhost` redirects to `PLATFORM_HOST`. A host the API doesn't know gets the neutral `/unknown-site` page; API down gives a 503. Old `/provider/...` and `/customer/...` links 308 to the clean path. A portal's slug host 308s to its verified custom domain.
- Links in code are always the clean path (`/dashboard`, never `/provider/dashboard`). `ROLE_HOME` / `ROLE_LOGIN` in `lib/auth/roles.ts`.
- Locally, portals are `{slug}.portals.metrovps.localhost:3000` and must exist in the backend `API_BASE_URL` points at. `TENANT_HOST_OVERRIDE` makes every request act as one portal domain.

## Talking to the API

- The browser never calls the API. It calls the BFF at `/bff/...` (`app/bff/[...path]/route.ts`), which only forwards paths allowed in `lib/server/routes.ts` (query parameters only when the rule lists them in `query`), checks CSRF (`X-Requested-With`), rate-limits, and keeps JWTs in httpOnly cookies per role. Adding an endpoint means adding a rule there and a function in `lib/api/endpoints.ts`.
- The API learns which site is asking from `X-Forwarded-Host` (`lib/server/upstream.ts`). Media goes through `app/media/[...path]`.
- Client code uses `lib/api/client.ts` (unwraps the `{success, message, data}` envelope into `ApiError`). Query keys live in `lib/api/keys.ts`; hooks live in each feature's `queries.ts`. Mutations go through `hooks/use-app-mutation.ts` (sonner toasts for success and errors; `silent` when the form shows errors inline).
- The endpoints and shapes follow the API docs at `https://api.b2b-dash.metrovps.art/api/docs` (schemas at `/api/schema/provider` and `/api/schema/reseller`); check them when an endpoint changes. `check-domain` is for Caddy's TLS, not this app.
- Server-side site context: `lib/server/site.ts` `getSite()` (area, name, logos, favicon, brand colour), exposed to client components by `BrandProvider` / `useBrand()`.

## Screens worth knowing

- **Services** (`/services`, `/services/[id]`) is the page name in both apps for what the API calls VMs/servers; code keeps the `server` name (`features/servers/`, `serverApi`). The reseller console used to call it Orders and both apps used `/servers`; `next.config.ts` 308s old `/servers/...` links. Sales & profit still talks about orders and renewals, which are charges, not services.
- `ServerDetail` serves both apps: `useServerRole()` picks `/api/provider/...` or `/api/reseller/...` (also for `list-os-images` when rebuilding). Owners get the customer card, cost and margin, plus suspend and terminate in `DangerZone` (always last on the page). Power buttons follow the live state (no "boot" while running).
- **Polling** is never faster than 10 s: server status, setup progress, KYB review and document scans. Wallet data refetches every 30 s.
- **Invoices** (`/invoices`, `features/wallet/invoice*.tsx`): customers see theirs grouped by month; owners get a period picker (`components/shared/period-picker.tsx`, shared with Sales), totals, CSV export and "To your customers" / "From {platform}" tabs. Any row opens `InvoiceDialog` (a modal: lines, server specs, billing details, void reason). The API has no PDF download: `get-invoice` returns the lines, issuer, branding and payment, and `lib/utils/invoice-print.ts` prints them (browser print dialog, "Save as PDF") from a hidden iframe. KYB documents are still saved with `requestFile()` (fetch + Blob), never a bare `<a download>`, so an error shows a toast instead of saving a JSON file. `InvoiceLink` opens a receipt from wallet transaction and deposit rows (`invoice_id`); `InvoicesCard` (`id="invoices"`) embeds a short list on a service (`?vm=`) and a customer (`?customer=`), and Sales rows link to `/services/<id>#invoices`.
- **Billing details** print on invoices: owners edit address, phone and BIN on Company & KYB (`BillingCard`), customers their billing address in Account. Files are saved with `lib/utils/files.ts` (`saveBlob`, `saveCsv` with formula-safe cells).
- **Customers** (`/customers`): owners create a customer without a password; the API sends an SMS and email invitation (`/accept-invite?uid=…&token=…`, one use, 3 days). Until it is accepted the customer shows "Invite pending" with a **Resend invite** button (`resend-invite`). The portal's `/accept-invite` page (public, `AcceptInviteForm`) sets the password, then the customer signs in and confirms their phone by SMS.
- **Customer portal billing** has three pages under Billing: `/wallet` (balance, add funds, deposits, the latest 5 transactions), `/transactions` (the full history with totals and the balance chart; `features/wallet/transactions-view.tsx`) and `/invoices`. The reseller console keeps everything in one tabbed `/wallet`.
- **Customer lifecycle**: on `/customers/[id]` owners suspend (login blocked, services off), close (refused with a balance or pending deposit; cancelled services stay cancelled) or reactivate; a pending invite can be deleted instead (`delete-invite`).
- **Auto-renew**: every service has `auto_renew` (on by default, chosen in the deploy dialog, switched on the service page by customers and owners via `set-auto-renew`). Off, it is suspended at its due date with no charge.
- **Activity log** (`/activity`, reseller console): audit events, emails and texts sent to the owner's customers (`list-audit-logs`, `list-email-logs`, `list-sms-logs`, latest 500 each); an email opens in a sheet with its HTML in a sandboxed iframe.
- **KYB documents**: each document has a `scan_status`; only `clean` ones get a download button (`/bff/provider/download-document/<id>`), and the list polls while a scan is pending.
- **Dashboards**: `AttentionList` (what needs the person, or "Nothing needs you right now"), a `StatStrip` of figures, `RenewalTimeline` (`features/servers/renewals.tsx`, the next 30 days and whether the wallet covers them) and services. Until a company is approved the reseller gets `SetupView` instead. Both service pages and both dashboards list servers with `ServiceList`, which stacks on phones.
- **Balance**: the sidebar shows the wallet balance on every screen (`sidebar-balance.tsx`); the header shows it when the sidebar is collapsed and on phones.
- **Getting around**: sidebar groups come from `NAV`; `short` puts a page in the phone tab bar (`mobile-nav.tsx`), `inMenu` moves it to the account menu. `QuickSearch` (Ctrl K) finds pages, services and customers. `/wallet?add=1` opens Add funds from anywhere, including the wallet itself.

## White-label rules

- A portal must never show platform (MetroVPS) branding: no name, logo, icon or wording. The root layout falls back to neutral metadata when `area` is null.
- The reseller's brand colour re-themes everything through `brandStyle()` in `app/layout.tsx` (sets `--brand`, `--brand-1`, `--brand-2` and `--brand-fg`, which `--primary`, `--ring`, `--sidebar-primary` and `--chart-1` follow). Use theme tokens (`bg-primary`, `text-muted-foreground`, `bg-card`…), never hard-coded brand colours.
- Portal logos are square (`components/shared/logo.tsx`); the platform's own logo is the wide file in `public/brand`.

## Layout

- `src/app/` thin route files that render a feature view. `(auth)` and `(portal)` route groups under `provider/` and `customer/`; each has a `loading.tsx` skeleton.
- `src/features/<area>/` the screens and their `queries.ts`.
- `src/components/ui/` shadcn components, added with `npx shadcn@latest add <name>`. The CLI writes `import { cn } from "cn"` and adds a bogus `cn` package: change the import to `@/lib/utils/cn` and `npm uninstall cn` after every add. `button.tsx` has local additions (`loading`, `destructive-soft`, default `type="button"`).
- `src/components/shared/` app building blocks on top of shadcn: form fields, `StatCard` (always inside a `StatStrip`), `PageHeader`, skeletons (`loading.tsx`, `page-skeleton.tsx`), `FileField`, `StickyToolbar` (a list's search and filters, which stays under the 64 px header while the list scrolls; its list wrapper uses `scroll-mt-16`), `ModalDialog`, `ConfirmDialog`, status badges.
- `src/components/layout/` sidebar, app shell, auth shell. Navigation and sidebar groups come from `src/config/nav.ts`.

## UI/UX first

- Every change is judged by how it looks and feels to the user, not only by whether it works. Before finishing, check spacing, alignment, hierarchy (the number or action that matters stands out), empty, loading and error states, mobile at 360 px, and keyboard focus.
- Maintain the theme: build from theme tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border`, `primary`, `success`, `warning`, `destructive`) so light mode, dark mode and every reseller's brand colour keep working. No raw hex or Tailwind palette colours (`bg-blue-600`, `text-gray-500`) in app UI.
- Check every screen you touch in both light and dark, and with a non-default brand colour.
- Stay consistent with what exists: reuse `components/shared` and shadcn pieces and the same radii, paddings and type scale instead of one-off styles.

## Conventions

- Almost no comments; only a short why for something surprising.
- Use shadcn components and theme tokens; loading states are skeletons shaped like the content, not spinners.
- Animations are subtle CSS transitions; `MotionConfig reducedMotion="user"` is set globally. Pages appear in place, with no entrance animation (only the landing page has them); `PageSkeleton` (`page-skeleton.tsx`) picks a skeleton in the shape of the page being opened.
- Keep `src/proxy.ts`'s nonce CSP intact; inline styles are allowed, inline scripts are not.
