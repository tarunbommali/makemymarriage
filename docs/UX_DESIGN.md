# Make My Marriage
## UI/UX Design Specification

**Version:** V1.0  
**Status:** Ready for Design & Frontend Implementation  
**Product Type:** Responsive Web Application (Mobile-First for Guests)  
**Primary Market:** Indian Weddings  

---

# 1. Document Overview

## 1.1 Purpose
This document defines the User Experience (UX) and User Interface (UI) design specification for **Make My Marriage V1.0**. It serves as the single source of truth for designers, frontend engineers, and QA to build a cohesive, warm, and intuitive Indian wedding management platform.

## 1.2 Scope
Covers the three wedding surfaces below, plus organizer authentication and onboarding.
1. **Private Wedding Dashboard (`/app/*`)** — Authenticated workspace for Admins and Managers.
2. **Public Wedding Website (`/w/:slug`)** — Shareable, themed wedding site with explicitly public events, private-gallery access guidance, and YouTube livestream.
3. **Token-Protected Guest Experience (`/invite/:token`, `/gallery/:token`)** — Zero-login, mobile-first digital invitation, per-event RSVP, and QR photo upload/gallery.

## 1.3 Design Objectives
* **Zero-Friction Guest Flows:** Guests never sign up, enter passwords, or install an app.
* **Parent-Friendly Usability:** Non-technical parents and elders can comfortably add guests, check off tasks, log expenses, and view RSVPs.
* **Indian Wedding Authenticity:** Native support for multi-event functions (Haldi, Mehendi, Sangeet, Wedding, Reception), INR (`₹`) lakh/crore formatting, and WhatsApp-first sharing (`wa.me`).
* **Clarity Over Complexity:** Replace chaotic WhatsApp groups and Excel sheets with scannable cards, clear primary actions, and zero enterprise bloat.

## 1.4 Design Principles
1. **Wedding First:** Every screen reflects the couple's identity (names, countdown, warmth).
2. **Simple Enough for Parents:** Large tap targets, plain language, clear labels, and forgiving forms.
3. **Mobile-First for Guests, Responsive for Organizers:** Guest links are designed for 360px–430px phones first; organizer dashboards work seamlessly on desktop and mobile.
4. **Progressive Disclosure:** Surface essential summaries first; keep advanced filters, bulk import, and settings cleanly tucked away.

## 1.5 Related Documents
* [PRD](PRD.md) — product requirements and release phases.
* [System Design](SYSTEM_DESIGN.md) — application architecture.
* [Database Design](DATABASE_DESIGN.md) — persistence and domain invariants.
* [API Design](API_DESIGN.md) — REST contracts.
* [Stitch Screens](STITCH_SCREENS.md) — layout and content references for these flows.

---

# 2. Design Strategy

## 2.1 Target Users
* **Organizers (Wedding Members):** Bride, Groom, Parents, Siblings, Cousins, and trusted friends managing the wedding.
* **Guests:** Relatives, elders, friends, and colleagues receiving invitations, submitting RSVPs, and uploading photos.
* **External Helpers:** Extended family or local helpers receiving delegated errands via WhatsApp without creating an account.

## 2.2 User Personas

| Persona | Role | Tech Comfort | Primary Goals | Key Frustrations |
| :--- | :--- | :--- | :--- | :--- |
| **Princi (Bride, 27)** | Admin | High | Set up events, manage guest list, publish wedding website, track vendors & photos. | Juggling 5 WhatsApp groups and losing track of who is invited to which event. |
| **Rajesh (Father, 58)** | Manager | Low–Medium | Track total expenses, check vendor balance due, see catering headcounts. | Complicated software with tiny text, jargon, or too many hidden menus. |
| **Meera Aunty (Guest, 62)** | Guest | Low | Open WhatsApp invite link, see venue/time, confirm 3 people for Wedding & Reception. | Forced signups, passwords, or confusing multi-step forms on mobile. |
| **Rohan (Cousin, 24)** | Guest / Helper | High | Receive a quick task on WhatsApp, scan venue QR code to upload Sangeet photos. | Having to download an app just to upload 10 photos. |

## 2.3 User Needs and Pain Points
* **Blank-Slate Overwhelm:** First-time organizers don't know every task for a Haldi or Mehendi → solved by **optional Starter Task Templates**.
* **Per-Event Headcount Chaos:** Catering requires exact counts per function → solved by **Per-Event RSVP** and **Catering CSV Export**.
* **Hidden Vendor Balances:** Families forget how much advance was paid → solved by **auto-calculated Paid vs. Balance Due** on every vendor card.
* **WhatsApp Reality:** Indian families live on WhatsApp → solved by **one-tap WhatsApp buttons** for invites, reminders, and task delegation.

## 2.4 Design Goals
* Complete wedding onboarding (Signup → Create Wedding → First Event) in under 3 minutes.
* Complete a guest per-event RSVP in under 30 seconds on a mobile device.
* Achieve 100% clarity on financial totals using Indian numbering (`₹12,45,000`).

---

# 3. Information Architecture

## 3.1 Application Sitemap
```text
Make My Marriage
├── Product landing page (/)
├── Documentation hub and Markdown files (/docs, /docs/<file>.md)
├── Public Auth (/login, /signup, /forgot-password, /reset-password)
├── Member Invite Acceptance (/member-invite/:token)
├── Onboarding (/onboarding/create-wedding)
├── Private Dashboard (/app)
│   ├── Dashboard (/app/dashboard)
│   ├── Events (/app/events, /app/events/:id)
│   ├── Tasks (/app/tasks)
│   ├── Guests (/app/guests, /app/guests/import)
│   ├── Expenses (/app/expenses)
│   ├── Vendors (/app/vendors, /app/vendors/discover, /app/vendors/:id)
│   ├── Wedding Website (/app/website)
│   ├── Photos (/app/photos, /app/photos/qr)
│   ├── Live Stream (/app/livestream)
│   └── Settings (/app/settings, /app/settings/members [Admin Only])
├── Public Wedding Website (/w/:slug)
└── Token-Protected Guest Pages
    ├── Digital Invitation & Per-Event RSVP (/invite/:token)
    └── Private Photo Gallery & Upload (/gallery/:token)
```

## 3.2 Navigation Structure
* **Desktop Sidebar (240px):** Persistent left navigation with Wedding Identity Header (Couple Names + Countdown) at the top, grouped links in the middle, and User Profile / Logout at the bottom.
* **Mobile Organizer Nav:** Sticky top header with Wedding Name + Hamburger Drawer, plus a 5-item bottom bar for high-frequency modules (**Dashboard, Events, Tasks, Guests, More**).
* **Guest Pages:** Zero dashboard navigation. Clean, full-bleed mobile layout with subtle footer branding.

## 3.3 Page Hierarchy
* **Level 1 (Top-Level Modules):** Dashboard, Events, Tasks, Guests, Expenses, Vendors, Website, Photos, Live Stream, Settings.
* **Level 2 (Sub-Views / Tabs):** Guests → Bulk Import; Vendors → Discover Vendors; Photos → QR Code; Settings → Wedding Members.
* **Level 3 (Modals / Drawers):** Create/Edit Event, Create/Edit Task, Create/Edit Guest, Manual RSVP Override, Add Expense, Photo Lightbox.

## 3.4 Module Organization
Modules are grouped by wedding lifecycle in the sidebar:
1. **Overview:** Dashboard
2. **Planning:** Events, Tasks
3. **People:** Guests
4. **Operations:** Expenses, Vendors
5. **Celebration:** Wedding Website, Photos, Live Stream
6. **Workspace:** Settings

---

# 4. User Experience (UX)

## 4.1 User Journeys
1. **Organizer Onboarding:** Signup → Create Wedding (Names, Date, City) → Dashboard → Add First Event (opt-in Starter Tasks) → Invite Family Members.
2. **Guest Invitation & RSVP:** Add/Import Guests → Click "Share on WhatsApp" (or Bulk Email) → Guest taps link → Views invited events → Selects Yes/No + Headcount per event → Submits → Dashboard catering counts update.
3. **Vendor & Expense Flow:** Discover Vendor → "Add to My Vendors" → Set Agreed Cost → Log Advance Expense linked to Vendor → Vendor card automatically shows Paid & Balance Due.
4. **Venue Photo Sharing:** Organizer prints QR Code → Guest scans at Sangeet → Selects photos & event album → Direct upload to R2 → Photos appear immediately in gallery.

## 4.2 User Flow Diagrams

### Per-Event Guest RSVP Flow
```text
WhatsApp / Email Link (/invite/:token)
        ↓
[Valid Token?] ──No──→ Generic "Invitation Unavailable" Screen
        │Yes
        ↓
Display Floral Hero + Couple Details + Invited Events Only
        ↓
For Each Event: Toggle [Attending / Not Attending]
        │
        ├── Attending → Stepper [1 .. maxGuests]
        └── Not Attending → Count = 0
        ↓
Click "Confirm RSVP" → POST /api/public/invitations/:token/rsvp
        │
        ├── 200 OK → Confirmation Card + "Edit Response" Option
        ├── 400 PARTY_SIZE_CHANGED → Refresh Max Guests + Keep Draft
        └── 409 CONFLICT → Prompt Refresh + Keep Draft
```

## 4.3 Navigation Workflows
* Clicking any Dashboard Summary Card (e.g., *Tasks: 32/48*, *Expenses: ₹12,45,000*) navigates directly to that module.
* Breadcrumbs appear on Level 2+ pages (e.g., `Vendors / Pixel Photography`).

## 4.4 Interaction Patterns
* **Right-side drawers** keep the current page visible behind forms, confirmations, and previews on desktop. The drawer fills the screen on mobile.
* **Inline Quick Actions** on list rows (e.g., checkbox to complete a task, one-tap WhatsApp icon on guest/task rows).
* **Optimistic Feedback** with rollback on failure for task status toggles.

## 4.5 Form Design and Validation
* **Client-side validation** mirrors Zod schemas (inline error messages below fields on blur/submit).
* **Indian Defaults:** Currency inputs display `₹` prefix and live Indian comma formatting (`1,50,000`); phone inputs accept `+91` cleanly.
* **Unsaved Changes Guard:** Warn before closing a drawer or navigating away from an active photo upload batch.

## 4.6 Error Handling
* **Field Errors:** Inline red text + red border directly beneath the invalid input.
* **API / Network Errors:** Non-intrusive toast notification with a **Retry** action where applicable.
* **Destructive Warnings:** Ask for explicit confirmation before archiving an event with invited guests or deleting a photo or guest. Use the shared drawer when the confirmation opens as an overlay.

## 4.7 Empty, Loading and Success States
* **Empty States:** Warm illustration + 1-line explanation + clear primary CTA (e.g., *"No events yet. Add your Haldi, Mehendi, or Wedding to get started."* → `[+ Add Event]`).
* **Loading States:** Skeleton loaders matching card/table geometry (no jarring full-page spinners).
* **Success States:** Brief green toast (3–4s auto-dismiss) confirming the action.

## 4.8 Accessibility Requirements
* WCAG 2.1 Level AA compliance across all organizer and guest screens.
* Minimum 44×44px touch targets on mobile.

---

# 5. Screen Specifications

### Public landing page and documentation (`/`, `/docs`)

The landing page presents planned V1 features alongside a sample wedding workspace, a local RSVP preview, three website theme previews, and a printable sample photo card. The header and footer link to `/docs`. The documentation hub provides a quick start, a link to the [setup guide](CONFIGURATION.md), and view and download links for the repository specifications. Add signup and login actions when those account flows ship.

### SCR-01: Authentication (`/login`, `/signup`, `/forgot-password`, `/reset-password`)
* **Purpose:** Account creation, login, and password recovery for Wedding Members.
* **Roles:** Unauthenticated users.
* **Layout:** Centered card (max-width 420px) on a subtle warm festive background.
* **UI Elements:** Logo, Name (signup), Email, Password (with show/hide toggle), Primary CTA button, secondary links.
* **Validation:** Valid email format. New passwords require at least eight characters and at most 72 UTF-8 bytes. Login errors use the generic message `"Invalid email or password."`.
* **Navigation Outcomes:** Redirects to `/app/dashboard` (if `hasWedding: true`) or `/onboarding/create-wedding` (if `false`).

### SCR-02: Create Wedding Onboarding (`/onboarding/create-wedding`)
* **Purpose:** First-time workspace setup.
* **Roles:** Authenticated user without a wedding.
* **UI Elements:** Bride Name, Groom Name, Wedding Date picker (`YYYY-MM-DD`), City, Timezone (default `Asia/Kolkata`), optional Title & Description, `[Create Wedding Workspace]` CTA.
* **Validation:** Bride name, groom name, date, and city required.
* **Navigation Outcomes:** Atomically creates wedding + Admin membership → redirects to `/app/dashboard`.
* **Session expired:** Keep the setup form mounted and preserve the draft in the open tab. Ask the user to log back in with the same account in a new tab, then recheck when they return. Enable saving once that account is active again. Refreshing or closing the setup tab discards the draft.

### SCR-03: Wedding Dashboard (`/app/dashboard`)
* **Purpose:** At-a-glance wedding command center.
* **Release:** Phase 1 provides the protected shell with wedding identity and links to available workflows. Summaries and actions arrive as their modules ship.
* **Roles:** Admin, Manager.
* **Layout:** Countdown Hero Banner → 6 Summary KPI Cards (2×3 grid on desktop, 2-col on mobile) → Two-column bottom section (*Upcoming Events* & *Upcoming/Overdue Tasks*).
* **UI Elements:** Days-to-Go badge, Events count, Tasks (`32 / 48`), Guests & RSVP breakdown, Total Expenses (`₹12,45,000`), Vendors count, quick-action buttons (`+ Add Guest`, `+ Add Expense`).
* **Edge Cases:** New wedding shows a 3-step "Quick Start Checklist" card (Add Event, Add Guests, Invite Family).

### SCR-04: Events List & Form (`/app/events`)
* **Purpose:** Manage all wedding functions.
* **Roles:** Admin, Manager.
* **UI Elements:** Chronological event cards (date badge, time, venue, dress code, invited guest count), `[+ Add Event]` button, "Show Archived" toggle.
* **Create/Edit Drawer:** Preset chips (Roka, Haldi, Mehendi, Sangeet, Wedding, Reception, Custom), Name, Start/End DateTime, Venue, Address, Map URL, and Dress Code. Starter-task controls arrive with task templates.
* **Validation:** `endsAt > startsAt`. Archiving an event with invited guests triggers a confirmation dialog.

### SCR-05: Tasks (`/app/tasks`)
* **Purpose:** Track and delegate wedding tasks.
* **Roles:** Admin, Manager.
* **UI Elements:** View tabs (`All Tasks`, `My Tasks`, `Completed`), Filter bar (Status, Event, Assignee, Priority), Task rows with completion checkbox, priority pill, due date (red if overdue), assignee avatar, and **WhatsApp Share Icon** (`wa.me` delegation).
* **Edge Cases:** Removed member displays as *"Former member"*; archived event displays muted badge.

### SCR-06: Guests, Bulk Import & Catering Export (`/app/guests`)
* **Purpose:** Manage guest list, invitations, per-event RSVPs, and catering counts.
* **Roles:** Admin, Manager.
* **UI Elements:** Top RSVP Summary Strip (Total Groups, Pending, Attending, Per-Event Headcounts), Search bar, Filters (RSVP Status, Event, Sent Status), Action buttons (`+ Add Guest`, `Import CSV/Excel`, `Export Catering CSV`, `Bulk Email`), Guest Table.
* **Row Actions:** `Share on WhatsApp` (Invite/Reminder), `Copy Invite Link`, `Send Email`, `Override RSVP`, `Edit`, `Delete`.
* **Import Screen (`/app/guests/import`):** Downloadable sample template, drag-and-drop CSV/XLSX uploader, validation preview showing valid rows, skipped duplicates, and row errors.

### SCR-07: Expenses (`/app/expenses`)
* **Purpose:** Record and review wedding spending.
* **Roles:** Admin, Manager.
* **UI Elements:** Total Expense Hero Card (`₹17,42,500`) + Horizontal Category Breakdown Bars, Filter bar (Category, Event, Vendor, Date Range), Expense Table, `[+ Add Expense]` drawer.
* **Validation:** Amount > 0 (stored in paise, displayed in INR).

### SCR-08: My Vendors & Vendor Discovery (`/app/vendors`, `/app/vendors/discover`)
* **Purpose:** Track booked vendors with automatic balances and discover local vendors.
* **Roles:** Admin, Manager.
* **My Vendors UI:** Vendor cards showing Category, Contact, Linked Events, and a **3-metric Financial Bar**: `Agreed: ₹2,00,000 | Paid: ₹50,000 | Balance Due: ₹1,50,000`.
* **Vendor Discovery UI:** Category selector, City/Location input (defaults to Wedding city), Search button, Google Places result cards (Name, Rating, Address) with one-click `[+ Add to My Vendors]`.
* **Edge Cases:** Google Places failure shows a friendly banner (*"Vendor discovery is temporarily unavailable"*) without affecting My Vendors.

### SCR-09: Wedding Website Config & Public Site (`/app/website`, `/w/:slug`)
* **Purpose:** Configure and publish the public wedding website.
* **Roles:** Admin, Manager (config); Public (viewing).
* **Config UI:** Live URL bar with `Copy Link` & `Open Site`, Publish toggle, Welcome Message editor, 3 visual Theme Selector Cards (**Classic Indian**, **Minimal Elegant**, **Modern Celebration**).
* **Public Site (`/w/:slug`):** Hero banner, Welcome section, timeline of active events marked public with map links, private-gallery access guidance when sharing is enabled, and YouTube embed when enabled. Returns `404` if unpublished.

### SCR-10: Private Photo Gallery & QR Code (`/app/photos`, `/app/photos/qr`, `/gallery/:token`)
* **Purpose:** Browse, upload, download, and share wedding photos via QR code.
* **Roles:** Admin and Manager can manage photos. Guests with a valid gallery link can view photos and can upload when guest uploads are enabled.
* **Gallery UI:** Event album filter pills (`All`, `Haldi`, `Wedding`, `Other / Wedding Memories`), Responsive Masonry/Grid with infinite scroll (cursor pagination), Upload button (max 20 files/batch, JPEG/PNG/WebP ≤ 10 MiB, sequential progress bar), Lightbox viewer with Direct Download & Delete (organizers only).
* **QR Code Screen (`/app/photos/qr`):** Printable wedding card preview (*"Share the Memories 📸"*), Download PNG/PDF button, Copy Gallery Link, Toggle Guest Uploads.

### SCR-11: Live Stream (`/app/livestream`)
* **Purpose:** Embed a YouTube wedding livestream.
* **Roles:** Admin, Manager.
* **UI Elements:** YouTube Live URL input, Enable/Disable toggle, Live embedded preview player, Remove button.

### SCR-12: Settings & Wedding Members (`/app/settings`, `/app/settings/members`)
* **Purpose:** Workspace configuration and member role administration.
* **Roles:** Admin & Manager (Wedding Details, Gallery/Website/Livestream toggles); **Admin Only** (Wedding Members tab).
* **Members UI:** Member list with role dropdown (`ADMIN` / `MANAGER`), Remove button (disabled with tooltip on the final remaining Admin), `[+ Invite Member]` drawer (Email + Role), Pending Invitations table with `Revoke` action.

### SCR-13: Public Digital Invitation & Per-Event RSVP (`/invite/:token`)
* **Purpose:** Zero-login mobile invitation and per-event RSVP submission.
* **Roles:** Guest (token-protected).
* **Layout:** Standalone mobile-first page (max-width 560px centered). Decorative floral header, Couple Names & Date, Personalized Greeting (*"Dear Rajesh Sharma"*), Invited Events Itinerary cards, Per-Event RSVP Form (Yes/No toggle + Guest Count stepper capped at `maxGuests` for each event), `[Confirm RSVP]` CTA.
* **Edge Cases:** Invalid/deleted token renders a generic *"Invitation Unavailable"* screen. Retains unsaved draft on retryable errors.

---

# 6. User Interface (UI)

## 6.1 Design Direction
**"Warm Festive Modernism"** — Clean, airy SaaS usability infused with subtle Indian wedding warmth (deep marigold/saffron accents, royal maroon primary, warm ivory canvas, and crisp typography). Avoids cluttered glitter or heavy dark-mode enterprise aesthetics.

## 6.2 Visual Design Principles
* High contrast text on warm neutral surfaces for effortless readability by parents.
* Generous whitespace and clear visual hierarchy (1 primary CTA per screen).
* Status communicated via both color **and** text/icons (never color alone).

## 6.3 Color Palette

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-primary` | `#8F2635` (Deep Maroon) | Primary buttons, active nav, key accents |
| `--color-primary-hover` | `#7D1526` | Primary button hover state |
| `--color-secondary` | `#C95C6A` (Warm Rose) | Secondary highlights |
| `--color-accent` | `#C9A24D` (Muted Gold) | Decorative rules and accents |
| `--color-bg-canvas` | `#FFFDF8` (Warm Ivory) | Page background |
| `--color-bg-surface` | `#FFFFFF` | Cards, drawers, modals, tables |
| `--color-bg-muted` | `#FAF5EC` (Soft Cream) | Sidebar and alternate sections |
| `--color-bg-selected` | `#F8E8EA` (Soft Rose) | Active states and subtle highlights |
| `--color-text-primary` | `#241C1D` | Headings, primary body text |
| `--color-text-secondary` | `#6E6263` | Labels, helper text, metadata |
| `--color-border` | `#E9DEDA` | Card borders, dividers, inputs |
| `--color-success` | `#3F8063` | Attending RSVP, completed task, paid |
| `--color-warning` | `#C98A35` | Pending RSVP, due soon |
| `--color-error` | `#B94A48` | Overdue task, form errors, destructive actions |
| `--color-whatsapp` | `#25D366` | Dedicated WhatsApp share/delegate buttons |

## 6.4 Typography
* **Display / Wedding Headings:** `Playfair Display` (Serif) — used for couple names, wedding website hero, and digital invitation titles.
* **UI / Body Font:** `Inter` (Sans-Serif) — crisp legibility for tables, forms, and INR figures (`tabular-nums`).

| Scale | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| Display | 32px / 40px | 700 | Couple names, Invitation hero |
| H1 | 24px / 32px | 600 | Page titles |
| H2 | 18px / 26px | 600 | Section headers, Drawer titles |
| Body | 15px / 22px | 400 | Default UI text (slightly larger for parent readability) |
| Small / Label | 13px / 18px | 500 | Form labels, table headers, badges |

## 6.5 Spacing System
Strict **4px base unit** (`4, 8, 12, 16, 20, 24, 32, 40, 48px`).
* Card internal padding: `20px` (desktop), `16px` (mobile).
* Section vertical gap: `24px`.

## 6.6 Grid and Layout
* **Dashboard Container:** Max-width `1280px` centered inside the main content pane.
* **Grid:** 12-column desktop grid (`24px` gutter), 8-column tablet (`16px` gutter), 4-column mobile (`16px` gutter).

## 6.7 Border and Radius
* Cards & Modals: `12px` (`rounded-xl`)
* Buttons & Inputs: `8px` (`rounded-lg`)
* Pills & Badges: `9999px` (`rounded-full`)

## 6.8 Shadows and Elevation
* `shadow-sm`: Subtle resting state for cards.
* `shadow-md`: Dropdowns, popovers, sticky mobile bars.
* `shadow-xl`: Modals, slide-over drawers, photo lightbox.

## 6.9 Iconography
**Lucide React** (1.5px–2px stroke, 18px–20px default size) for clean, consistent UI icons, paired with a dedicated WhatsApp SVG icon for `wa.me` actions.

## 6.10 Illustrations and Imagery
* Local lightweight floral SVG motifs for `/invite/:token` and the Classic Indian website theme.
* Warm minimal line illustrations for Empty States (Events, Guests, Photos).

---

# 7. Design System

## 7.1 Design Tokens
Expose colors, typography, spacing, and radii through Tailwind CSS v4 `@theme` tokens in `src/app/globals.css`. Use the palette above as the contract for code and Stitch designs.

## 7.2 Core Components & Variants
* **Buttons:** `Primary` (Maroon), `Secondary` (Outlined), `Ghost` (Text), `Destructive` (Red), `WhatsApp` (Green `#25D366`). States: Default, Hover, Active, Disabled, Loading (inline spinner).
* **Input Fields:** Text, Email, Phone, Password (toggle), Date/Time, INR Currency (`₹` prefix), Textarea. States: Default, Focus (2px Maroon ring), Error (Red border + helper text), Disabled.
* **Dropdowns / Selects:** Native-friendly select for simple lists; searchable combobox for linking Events/Vendors.
* **Cards:** KPI Summary Card, Event Card, Vendor Financial Card, Theme Preview Card.
* **Tables:** Responsive data tables with sticky headers, zebra-free clean row dividers, and mobile card-stack fallback.
* **Navigation Components:** Desktop Sidebar, Mobile Bottom Bar, Slide-out Drawer, Breadcrumbs.
* **Drawers:** Use the shared full-height right drawer with a maximum width of `36rem` and a full-width mobile layout. Keep the header visible, let the body scroll, and use consistent close, primary action, and cancel controls.
* **Toasts:** Top-right (desktop) / Bottom-center above nav (mobile) for `Success`, `Error`, and `Info` feedback.
* **Tabs & Accordions:** Underline tabs for Tasks (`All`, `My Tasks`, `Completed`) and Settings; Accordions for mobile event itineraries.
* **Reusable Domain Components:** `INRFormatter`, `WhatsAppShareButton`, `RSVPStatusBadge`, `WeddingCountdownBanner`, `PhotoUploadProgressBar`.

---

# 8. Responsive Design

## 8.1 Breakpoints
* **Mobile:** `< 640px` (Primary target for Guests and on-the-go Organizers)
* **Tablet:** `640px – 1023px`
* **Desktop:** `≥ 1024px` (Primary target for bulk setup, CSV import, and financial review)

## 8.2 Adaptive Layouts
* **Desktop:** Persistent 240px left sidebar + multi-column KPI/table views.
* **Tablet:** Collapsible sidebar drawer + 2-column card grids.
* **Mobile:** Top bar + 5-tab bottom navigation; data tables (Guests, Expenses, Tasks) transform into scannable stacked cards with large tap targets.

---

# 9. Interaction Specifications

* **Click & Hover:** Subtle background tint on table rows and cards; cursor pointer on all interactive elements.
* **Keyboard Interactions:** `Esc` closes modals/drawers/lightbox; `Enter` submits forms; Arrow keys navigate photos inside the Lightbox.
* **Drag and Drop:** Supported for CSV/Excel Guest Import and Photo Gallery upload zones (with click-to-browse fallback).
* **Confirmation Dialogs:** Required for Archive Event, Delete Guest, Delete Photo, Remove Member, and Revoke Invitation.
* **Updates & Refresh:** No WebSockets in V1; UI refetches cleanly after mutations and refreshes public invitation data on window focus.
* **Animations:** Fast, subtle transitions (`150ms–200ms ease-out`) for drawers, modals, and toasts; respects `prefers-reduced-motion`.

---

# 10. Roles and Permission-Based UI

| Feature / Screen | Admin | Manager | Guest |
| :--- | :--- | :--- | :--- |
| **Dashboard, Events, Tasks, Guests, Expenses, Vendors** | Full Access | Full Access | Hidden |
| **Website, Livestream, Gallery, Photos** | Full Access | Full Access | Public / Token View Only |
| **Settings → Wedding Details / Gallery / Website** | Full Access | Full Access | Hidden |
| **Settings → Wedding Members** | Full Management | **Hidden / Restricted** | Hidden |
| **Invite / Remove / Change Role** | Enabled (except Last Admin) | Hidden | Hidden |

* **Restricted Access States:** If a Manager navigates directly to `/app/settings/members`, display a clean *"Admin Access Required"* notice with a button back to Settings.
* **Shared Workspace Behavior:** All Admins and Managers view the exact same wedding data; concurrent edit conflicts (`409 CONFLICT`) prompt a one-click reload.

---

# 11. Accessibility Standards

* **WCAG Target:** WCAG 2.1 Level AA.
* **Color Contrast:** Minimum `4.5:1` for normal text and `3:1` for large text/UI components using the shared palette.
* **Keyboard Navigation:** Logical tab order across all forms, tables, and drawers; visible `2px` focus rings.
* **Screen Readers:** Semantic HTML (`<nav>`, `<main>`, `<button>`), `aria-label` on icon-only buttons (WhatsApp, Edit, Delete), `aria-live="polite"` on toasts and upload progress.
* **Focus Management:** Opening a modal/drawer traps focus inside; closing returns focus to the triggering button.

---

# 12. UX Writing and Content Guidelines

* **Tone:** Warm, clear, respectful, and jargon-free (suitable for both a 26-year-old bride and a 60-year-old parent).
* **Labels & Buttons:** Use clear verb + noun labels (`Add Event`, `Share on WhatsApp`, `Confirm RSVP`, `Export Catering List`).
* **Error Messages:** Plain English explaining what happened and how to fix it (e.g., *"You can select up to 4 guests for this invitation"* instead of *"Validation failed: maxGuests"*).
* **Confirmation Messages:** Explicit impact statement (e.g., *"Archive Mehendi? Existing tasks and photos will be kept, but it will no longer appear on new invitations."*).
* **Empty State Messages:** Encouraging and action-oriented (e.g., *"No expenses logged yet. Add your first booking advance to start tracking."*).

---

# 13. Screen State Specifications

Every data-driven screen must explicitly implement:
1. **Default State:** Populated with live wedding data.
2. **Loading State:** Geometry-matched skeleton cards/rows.
3. **Empty State:** Illustration + helpful prompt + Primary CTA.
4. **Error State:** Friendly retry card when API fails (`5xx` / network error).
5. **Success State:** Confirmation toast or inline confirmation banner (e.g., RSVP Confirmed).
6. **Disabled State:** Muted styling (`opacity-50`, `cursor-not-allowed`) with tooltip explaining why (e.g., Last Admin cannot be removed).
7. **Offline State:** Top sticky banner (*"You appear to be offline. Changes will not be saved until reconnected."*).
8. **Permission Denied State:** Clean lock illustration for Manager accessing Admin-only Member settings.

---

# 14. Design Deliverables

1. **User Flow Diagrams:** Onboarding, Per-Event RSVP, Bulk CSV Import, Staged Photo Upload.
2. **Sitemap & Information Architecture:** Complete route map across all 3 surfaces.
3. **Wireframes:** Low-fidelity layouts for Dashboard, Guests, Vendors, and Mobile Invitation.
4. **High-Fidelity Designs:** Desktop (1440px) and Mobile (390px) frames for all 13 screens + 3 Wedding Website Themes.
5. **Interactive Prototypes:** Clickable Figma prototypes for Organizer Onboarding and Guest Per-Event RSVP.
6. **Design System Library:** Figma Variables (Colors, Typography, Spacing) + Component Library with all states.
7. **Design Assets:** Exported SVGs (Logo, Floral Motifs, Empty State Illustrations, WhatsApp Icon).
8. **Figma Links:** *[Placeholder — Insert Figma Project URL upon creation]*

---

# 15. Developer Handoff

* **Component Mapping:** Use **Next.js 16 App Router**, **Tailwind CSS v4**, accessible primitives, and Lucide icons.
* **Typography & Numbering:** Use `font-variant-numeric: tabular-nums` on all expense tables, vendor balances, and RSVP counts; format all INR amounts using `Intl.NumberFormat('en-IN')`.
* **API Integration Dependencies:**
  * Dashboard → `GET /api/dashboard`
  * Events + Starter Tasks → `POST /api/events` (`includeStarterTasks`)
  * Guests + CSV + Catering → `GET/POST /api/guests`, `POST /api/guests/import`, `GET /api/guests/export/catering`
  * Public Per-Event RSVP → `GET /api/public/invitations/:token`, `POST /api/public/invitations/:token/rsvp`
  * Photos → `POST /api/photos/upload-url` → Direct R2 PUT → `POST /api/photos`
* **Client-Side WhatsApp Helper:** Centralize `buildWhatsAppUrl(phone, message)` utility for Guest Invites, RSVP Reminders, and Task Delegation.

---

# 16. Design Validation

* **Usability Testing:** Test with 3–5 real users including at least 2 parents (age 50+) on mobile devices for RSVP and task/expense entry.
* **Accessibility Testing:** Run Lighthouse Accessibility audit (target ≥ 95) and keyboard-only navigation check across all forms.
* **Responsive Testing:** Verify on 360px (budget Android), 390px (iPhone), 768px (iPad), and 1440px (Desktop).
* **Design Acceptance Criteria:**
  * Zero horizontal scroll on 360px mobile screens.
  * Guest completes per-event RSVP in ≤ 30 seconds without guidance.
  * All INR figures display in Indian lakh/crore format (`₹12,45,000`).

---

# 17. Open Questions and Design Decisions

* **Pending Decisions:** Final selection of floral SVG artwork for the 3 Wedding Website themes (`Classic Indian`, `Minimal Elegant`, `Modern Celebration`).
* **Design Constraints:** No real-time WebSocket updates in V1; no image cropping/editing before photo upload; no dark mode in V1.
* **Assumptions:** Organizers have WhatsApp installed on mobile/desktop for `wa.me` sharing; guests have modern mobile browsers for QR scanning.
* **Known Limitations:** Photo gallery browsing loads originals (up to 10 MiB) until thumbnail derivatives are added post-V1; browser refresh clears in-memory pending upload batches.

---

# 18. Document Revision History

| Version | Date | Author | Changes |
| :--- | :--- | :--- | :--- |
| **V1.0** | 2026-12-10 | Make My Marriage Team | Initial complete 18-section UI/UX Design Specification aligned with V1 PRD, System Design, Database Design, and REST API Design. |
