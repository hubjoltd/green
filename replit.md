# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies. The project has been migrated to run on Replit using artifact-managed frontend and API services.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite artifact at `artifacts/milkcrop`, preview path `/`
- **API framework**: Express 5 artifact at `artifacts/api-server`, preview path `/api`
- **Database**: Replit PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Replit Runtime

- Frontend workflow: `artifacts/milkcrop: web`, runs `PORT=3000 BASE_PATH=/ pnpm --filter @workspace/milkcrop run dev`
- API workflow: `artifacts/api-server: API Server`, runs `pnpm --filter @workspace/api-server run dev` and listens on `PORT=8080`
- Vite is configured with `allowedHosts: true`, `host: "0.0.0.0"`, and environment-driven port/base path settings for Replit preview compatibility.
- The development PostgreSQL database schema has been applied using `pnpm --filter @workspace/db run push`.

## Key Commands

- `pnpm install --frozen-lockfile` — install workspace dependencies from the lockfile
- `pnpm --filter @workspace/db run push` — apply DB schema changes to the development database
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/milkcrop run dev` — run frontend locally
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Migration Notes

- Dependencies were installed from the existing lockfile without rewriting the project.
- Duplicate stale workflows from the imported environment were removed so only the Replit artifact services remain active.
- API health verification passed at `/api/healthz` with `{"status":"ok"}`.

## Shopify Theme

- Theme source lives in `shopify-theme/`.
- Uploadable archive is `milkcrop-shopify-theme.zip`.
- The Shopify theme mirrors the React homepage hero slider and can load products, branding logo, and hero banner from the Milk Crop admin/API when `api_server_url` is configured in Shopify theme settings.
- Product source is configurable in Shopify theme settings: `Shopify Admin products` shows products created in Shopify; `Milk Crop admin/API products` shows products from the React admin/API.
- OTP calls normalize API URLs whether the setting is entered as the app domain or `/api` URL.
- Shopify homepage process section now uses an animated Traditional Bilona Method flow with six stages, a dotted journey path, floating icons, steam/churn motion, and a final ghee jar result card.
- Shopify theme updates: homepage "Our Best Sellers" section was removed, "Shop by Category" was renamed to "Best Sellers", the bilona process now uses five bundled process images, product gallery thumbnails sit below the main image with auto-slide, product pages include review display/add-review form, and cart/product quantity responsiveness was improved.
- Shopify homepage no longer includes the customer/Instagram family photo sections; the Shopify lab reports page renders two FSSAI-branded report cards from editable section blocks.
