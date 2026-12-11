# Make My Marriage — Project Status

**Last updated** 2026-12-11

This document records implementation milestones and the checks performed for each increment. The [PRD](PRD.md) defines V1 scope and release phases. The [System Design](SYSTEM_DESIGN.md), [Database Design](DATABASE_DESIGN.md), and [API Design](API_DESIGN.md) define the architecture and contracts.

## Current position

Phase 1 (Foundation) is in progress. The repository contains the public landing page, account authentication and password reset, a protected account page, the documentation hub, and a MongoDB readiness endpoint. The next Phase 1 increment is wedding creation and settings, followed by member management and the protected wedding dashboard.

| Milestone | Status |
| --- | --- |
| Application scaffold and documentation | Implemented |
| Public landing page | Implemented with sample wedding data |
| MongoDB readiness endpoint | Implemented |
| Account authentication and protected account page | Implemented |
| Password reset | Implemented with a Resend integration and a local QA option |
| Wedding creation, settings, and dashboard | Planned for Phase 1 |
| Wedding membership, invitations, and roles | Planned for Phase 1 |
| Production deployment and acceptance | Unverified |

## 1. Application scaffold and documentation

- Next.js App Router, TypeScript, Tailwind CSS, and shared server helpers for environment validation, HTTP responses, and MongoDB connections.
- The `/docs` hub lists the setup guide, product and technical specifications, UX and Stitch references, and this status record.
- Development and production setup are documented in the [configuration guide](CONFIGURATION.md).

## 2. Public landing page

- The homepage at `/` links signed-out visitors to signup or login and signed-in visitors to their account.
- The dashboard, events, RSVP form, website themes, and printable photo card use sample data. RSVP interactions stay in the browser, and the photo card is a static download.
- The privacy policy, terms of service, and support routes currently show placeholder messages.

## 3. MongoDB readiness

- `GET /api/health` pings the configured database. It returns `200` when the ping succeeds and `503` when MongoDB is unavailable.
- A replica-set MongoDB deployment is required for the account transactions. See the [configuration guide](CONFIGURATION.md#connect-mongodb) for setup and readiness checks.

## 4. Account authentication and password reset

- Signup, login, logout, and current-user APIs are implemented. `/account` is the protected landing page after sign-in, and `/welcome` serves the same page.
- Authentication uses bcrypt password hashes, MongoDB-backed sessions, and an HttpOnly `mmm_session` cookie. Auth mutations validate request bodies and enforce the configured browser origin. Rate-limited operations use HMAC-keyed counters.
- Forgot-password and reset-password screens and APIs are implemented. Reset links expire after 30 minutes. A successful reset updates the password, invalidates outstanding reset links, and revokes existing sessions in one transaction.
- Reset emails use Resend. The configuration guide documents a local QA outbox for disposable accounts on a loopback origin.
- Login and current-user APIs can read existing wedding context. Creating a wedding and managing its membership still require the Phase 1 wedding workflows.

## Verification

- The status is based on the routes, modules, and configuration present in the repository on 2026-12-11.
- Live MongoDB-backed account flows, Resend delivery, manual feature acceptance, and production deployment remain unverified in this update.

## Upcoming development

1. Implement wedding creation and settings, including atomic creation of the wedding and its first Admin membership.
2. Add wedding-member invitations and administration, including the last-Admin guard, and connect the protected wedding dashboard.
3. Continue through the [PRD release phases](PRD.md#16-product-release-strategy) for planning, guests and per-event RSVP, expenses and vendors, wedding website and livestream, gallery and guest uploads, QR sharing, and production readiness.

## Updating this document

- Update the date, current position, and milestone table when a major feature changes.
- Record the implemented scope, checks actually performed, and remaining work. Date significant follow-ups so earlier milestones remain traceable.
- Record deployment and manual acceptance once verified. Keep credentials, raw tokens, and private connection strings out of this document.
