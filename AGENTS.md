# Make My Marriage V1

## Specifications

- Use [PRD](docs/PRD.md) for scope and release phases, [System Design](docs/SYSTEM_DESIGN.md) for architecture, [Database Design](docs/DATABASE_DESIGN.md) for persistence, and [API Design](docs/API_DESIGN.md) for REST contracts.
- For UI work, consult [UX Design](docs/UX_DESIGN.md) for routes, behavior, and design tokens and [Stitch Screens](docs/STITCH_SCREENS.md) for screen composition and examples.

## Application boundaries

- Use Next.js 16 App Router, TypeScript, Tailwind CSS v4, and the Node.js runtime. Keep pages and HTTP handlers in `src/app`, domain code in `src/modules`, shared server infrastructure in `src/server`, and shared UI in `src/components`. Use `@/*` for `src/*` imports.
- Keep route handlers thin. Resolve access, enforce same-origin for browser mutations, validate external inputs, call a domain service, and return the documented response envelope. Services own business rules and transactions. Repositories own Mongoose queries.
- Use Zod to validate bodies, query parameters, and route parameters, including ObjectIds and date-only values. Pass parsed values to services and use Mongoose for persistence constraints. Keep server-only modules out of client imports and client-shared schemas.

## Tenant isolation and membership

- Resolve `weddingId` and role from the valid `mmm_session` and the user's current membership. Reject client-supplied tenant IDs on private endpoints. Scope every tenant-owned read, write, aggregation, and linked-resource check to the trusted `weddingId`. Query the Wedding root by `_id` equal to that ID and return `404` for records outside the wedding.
- Authorize each private operation on the server. Managers and Admins share planning data. Reserve invitation management, removal, role changes, and the member settings page for Admins. Both roles can read the member list API. Resolve guest access separately from a validated bearer link scoped to its resource.
- Enforce one wedding per user through the unique membership index. Create a wedding and its first Admin atomically. Accept a member invitation and create its membership atomically. Serialize member removal and demotion within the wedding to preserve at least one Admin under concurrency.
- Keep credentials and raw tokens out of logs and public responses. Key rate-limit counters with `SECURITY_HMAC_SECRET`. Run `npm run lint` and `npm run build` after changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
