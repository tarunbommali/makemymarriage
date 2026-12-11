# Local setup and configuration

## Run the landing page

Install Node.js 24 or newer and run these commands from the repository root:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000. On macOS and Linux, use `npm` in place of `npm.cmd`. The landing page, sample RSVP, theme previews, sample print card, and documentation work without a database or provider credentials.

## Connect MongoDB

Copy the checked-in example into a local environment file at the repository root:

```powershell
Copy-Item .env.example .env.local
```

On macOS and Linux, run `cp .env.example .env.local`.

Set `MONGODB_URI` to a MongoDB Atlas or local replica-set connection string that includes the database name. Signup and password reset require MongoDB transactions. Restart the development server after changing the environment file.

Request `GET /api/health` at http://localhost:3000/api/health. The endpoint pings MongoDB and returns HTTP `200` with `{"data":{"status":"ok","database":"connected"}}` when ready. A missing or invalid URI or an unreachable database returns HTTP `503` with the error code `DATABASE_UNAVAILABLE`.

## Environment variables

| Variable | When to set it | Expected value |
| --- | --- | --- |
| `MONGODB_URI` | For authentication and database readiness | Replica-set MongoDB URI including the database name |
| `NEXT_PUBLIC_APP_URL` | For auth requests and reset links | The browser-facing origin, such as `http://localhost:3000`, without a path, query, or fragment |
| `RESEND_API_KEY` | For password resets and member invitations | Server-side Resend API key |
| `EMAIL_FROM` | For password resets and member invitations | Sender on a verified domain, such as `Make My Marriage <weddings@example.com>` |
| `SECURITY_HMAC_SECRET` | For auth rate limits | A unique secret generated from at least 32 random bytes |

Keep credentials in the ignored `.env.local` file or your host's secret settings. Use the deployed HTTPS origin in production. During development with an empty `RESEND_API_KEY`, reset requests still return the generic success message and the server skips email delivery without logging the reset link. Later integrations are tracked in [System Design](SYSTEM_DESIGN.md#4-foundation-and-later-integrations).

## Optional design tooling

The VS Code workspace declares a Stitch MCP server in `.vscode/mcp.json`. If you use Stitch, supply your Google Stitch API key as the `X-Goog-Api-Key` header through your local editor setup. The checked-in file contains a placeholder. Keep the real key out of version control. The app itself has no Stitch runtime dependency.

## Verify and run a production build

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run start
```

Stop the development server first if it occupies port 3000. See the [PRD](PRD.md#16-product-release-strategy) for the V1 release phases.

For local email QA, use a disposable `@example.test` account and a loopback app origin. In development with an empty Resend key, the app writes the latest link to `.make-my-marriage/qa-mail` under the Windows user temp directory or the home directory on other platforms. The filename is the SHA-256 hex digest of `JSON.stringify([origin, lowercaseEmail])` for a password reset or `JSON.stringify([origin, lowercaseEmail, "member-invitation"])` for a member invitation, followed by `.txt`. Treat these files as private and remove them after testing.
