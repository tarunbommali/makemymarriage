# Make My Marriage
## Product Requirements Document (PRD)

**Version:** V1.0  
**Status:** V1 Product Baseline  
**Product Type:** Responsive Web Application (Mobile-First for Guests)  
**Primary Market:** Indian Weddings  

---

# 1. Product Overview

This document defines V1 scope and release order. See [System Design](SYSTEM_DESIGN.md) for architecture, [Database Design](DATABASE_DESIGN.md) for persistence, [API Design](API_DESIGN.md) for contracts, and [UX Design](UX_DESIGN.md) for flows. [Stitch Screens](STITCH_SCREENS.md) supplies visual references for that scope.

## 1.1 Product Name

**Make My Marriage**

## 1.2 Product Vision

Make My Marriage is a collaborative digital wedding management platform that helps couples and their families plan, coordinate, and preserve an Indian wedding from one central workspace.

Indian weddings involve multiple events, dozens of tasks, many family members, hundreds of guests, vendors, expenses, invitations, photos, and several moving pieces.

Most families currently manage this using a fragmented combination of:

- WhatsApp groups
- Excel sheets
- Paper notes and diaries
- Phone calls
- Google Docs
- Different vendor conversations
- Scattered photo folders

Make My Marriage brings these activities together inside one structured wedding workspace.

The product should feel like:

> **The operating system for managing an Indian wedding.**

---

# 2. Problem Statement

Planning an Indian wedding is collaborative by nature but highly fragmented in execution.

A typical Indian wedding may involve:

- Bride and groom
- Parents, siblings, cousins, and trusted friends
- Multiple wedding functions (Roka, Haldi, Mehendi, Sangeet, Wedding, Reception)
- Hundreds of guests invited to different combinations of events
- Multiple vendors with varying agreed costs and partial payments
- Dozens of expenses across categories
- Invitations, per-event RSVPs, and reminders
- Wedding photos and livestream requirements
- Constant day-to-day coordination

There is usually no single source of truth:

- One family member tracks guests in Excel while another tracks expenses in Notes.
- Tasks get buried in noisy WhatsApp groups with no clear owner or due date.
- Vendor quotes, contacts, and remaining balances are scattered across individual phones.
- Catering headcounts per event become guesswork because guests attend different functions.
- Invitations are shared manually without tracking who has responded.
- Wedding photos remain trapped across hundreds of guest devices after the celebration.

Make My Marriage solves this by providing one central wedding workspace for the organizing family, paired with a zero-friction, no-login mobile experience for guests.

---

# 3. Target Users

## 3.1 Primary Users

The primary users are:

- Bride
- Groom
- Parents
- Siblings
- Close family members
- Trusted friends helping organize the wedding

These users create accounts and access the wedding management dashboard. They are collectively called **Wedding Members**.

## 3.2 Secondary Users

- **Wedding Guests:** Relatives, friends, and colleagues who receive digital invitations, submit RSVPs, view the wedding website/livestream, and view or upload photos without creating accounts.
- **External Helpers:** Extended relatives or local helpers who may not create an account on the platform, but receive delegated tasks via WhatsApp from Wedding Members.

---

# 4. User Types

There are only three user types in V1.

## 4.1 Admin

Admin has full access to the entire wedding workspace.

Admin can:

- Manage wedding information
- Create and manage events
- Create, assign, and delegate tasks
- Manage guests (including bulk CSV/Excel import and export)
- Send invitations and reminders
- Track and override RSVPs
- Manage expenses
- Manage vendors and track vendor balances
- Discover local vendors
- Manage wedding website and themes
- Manage photo gallery and upload photos
- Configure YouTube livestream
- **Manage Wedding Members** (invite, remove, change roles)

The key difference between Admin and Manager is:

> **Only Admin can manage other Wedding Members.**

Multiple Admins are supported (for example, Bride: Admin, Groom: Admin).

## 4.2 Manager

Managers are family members or trusted people helping organize the wedding.

Managers can access almost everything an Admin can.

Managers **cannot**:

- Add Wedding Members
- Remove Wedding Members
- Change another member's role

Everything else remains fully accessible.

## 4.3 Guest

Guests do not have accounts and never log in.

Guests interact with Make My Marriage using secure, unique links and QR codes.

A guest may:

- Open their personal wedding invitation
- View only the events they are invited to
- Submit and edit per-event RSVPs (attending status and headcount)
- View the public wedding website and embedded livestream
- View the private wedding gallery
- Upload wedding photos from their mobile device

---

# 5. Core Product Rules

The following rules apply strictly to V1:

### Rule 1
One registered user can belong to only **one wedding**.

### Rule 2
One wedding can have multiple Wedding Members.

### Rule 3
A wedding can have multiple Admins and Managers, and must always have **at least one Admin**.

### Rule 4
Guests never require accounts, passwords, or app installations.

### Rule 5
The `Wedding` is the primary root workspace around which all other product data exists.

### Rule 6
All Admins and Managers see the same wedding data. There are no private expenses, hidden tasks, or department-specific permissions in V1.

### Rule 7
The product does not support professional wedding planners managing multiple client weddings in V1.

---

# 6. Product Goals

Make My Marriage V1 should allow a family to successfully manage the core activities of an Indian wedding from beginning to end.

The product should enable users to:

1. Set up their wedding workspace.
2. Invite family members to collaboratively manage it.
3. Plan multiple wedding events with optional starter task templates.
4. Create, assign, and delegate wedding tasks (including via WhatsApp to non-app helpers).
5. Maintain a guest list via manual entry or bulk CSV/Excel import, and export per-event catering headcounts.
6. Send digital invitations and RSVP reminders via Email and WhatsApp click-to-chat links.
7. Collect accurate **per-event RSVPs** without requiring guest accounts.
8. Track wedding expenses in INR.
9. Maintain vendor information with automatic **Paid vs. Balance Due** tracking.
10. Discover nearby local vendors and add them to the wedding.
11. Publish a simple, themed wedding website.
12. Embed a YouTube wedding livestream.
13. Share wedding photos privately in event-based albums.
14. Allow guests to contribute photos from mobile devices.
15. Generate a stable, printable QR code for venue photo sharing.

---

# 7. Non-Goals

The following functionality is explicitly outside V1:

- **AI Functionality:** No AI chatbots, AI checklists, AI photo tagging, or face recognition in V1.
- **Multi-Wedding / Planner Tools:** No multiple weddings per user, wedding planner business accounts, or complex role-based permissions.
- **Guest Accounts & Household Trees:** No guest logins, complex family household modeling, or individual tracking of every family member inside a guest group.
- **Hospitality & Logistics:** No accommodation management, hotel room allocation, flight/train tracking, airport pickup management, or vehicle management.
- **Advanced Financial Management:** No wedding budget ceilings, budget allocation/variance alerts, expense splitting between families, payment installment schedules, or vendor payment schedules.
- **Vendor Marketplace:** No vendor marketplace transactions, in-app vendor bookings, or in-app vendor payments.
- **Paid Messaging & Notifications:** No WhatsApp Business API integration, SMS integrations, push notifications, in-app notification center, or automated scheduled reminder workflows.
- **Enterprise Collaboration:** No real-time collaborative cursors, task comments, attachments, subtasks, dependencies, or activity/audit logs.
- **Custom Web & Streaming Infra:** No drag-and-drop website builder, custom domains, native livestreaming infrastructure, or advanced gallery permissions.
- **Additional modules and plans:** V1 scope excludes a shopping tracker, a document vault, guestbook, paid plans, and an interactive product demo.

These may be considered for future releases.

---

# 8. Primary User Journey

A typical Make My Marriage journey looks like this:

### Step 1: Signup
Bride or groom creates an account.

### Step 2: Create Wedding
User enters the couple's names, primary wedding date, city, optional title and description, and the wedding timezone. The creator automatically becomes the first Admin. A cover image can be added once cover uploads ship.

### Step 3: Add Wedding Members
Admin invites parents, siblings, and close family members via email. Invited users create accounts and join the shared wedding workspace.

### Step 4: Add Events & Starter Tasks
The family creates functions (Roka, Engagement, Mehendi, Haldi, Sangeet, Cocktail, Wedding, Reception, or Custom) and optionally loads starter task checklists for each event.

### Step 5: Manage & Delegate Tasks
Tasks are assigned to Wedding Members or shared via one-tap WhatsApp links with relatives/helpers who do not use the dashboard.

### Step 6: Add or Import Guests
Guest information is added manually or bulk-imported via CSV/Excel, with specific events selected for each guest.

### Step 7: Send Invitations & Reminders
Unique invitation links are generated. Invitations and RSVP reminders are shared via WhatsApp click-to-chat links or sent via Email.

### Step 8: Receive Per-Event RSVPs
Guests open their personal link (no login) and confirm attendance and headcount for each invited event. Organizers can export final catering headcounts.

### Step 9: Manage & Discover Vendors
Wedding Members discover local vendors, save booked vendors with their agreed cost, and keep all contacts in one place.

### Step 10: Track Expenses & Vendor Balances
Wedding Members record expenses as money is spent. Linked vendor expenses automatically calculate Paid vs. Balance Due.

### Step 11: Publish Wedding Website
The family selects one of three predefined themes and publishes a clean wedding website.

### Step 12: Configure Livestream
The family adds a YouTube Live URL, which embeds directly onto the wedding website.

### Step 13: Share Wedding QR
A printable QR code is generated and displayed at the venue so guests can scan to view or upload photos.

### Step 14: Wedding Gallery
Organizers and guests contribute photos to a shared, private, event-organized gallery.

---

# 9. Feature Requirements

## 9.1 Authentication

Users should be able to:

- Sign up (Name, unique Email, Password)
- Log in
- Log out
- Reset forgotten passwords

Guests are completely excluded from authentication.

---

## 9.2 Wedding Creation

After signing up, a user without an existing wedding is prompted to create one.

**Required information:**
- Bride name
- Groom name
- Primary wedding date
- Wedding city/location

**Optional information:**
- Wedding title (e.g., **Akshay ❤️ Princi**)
- Description
- Cover image

The foundation form takes the required details, optional title and description, and an IANA timezone (default `Asia/Kolkata`). Cover uploads ship with the R2 integration.

The creator automatically becomes the wedding's first Admin.

---

## 9.3 Wedding Dashboard

The dashboard serves as the wedding command center, surfacing key status at a glance without requiring navigation through every module.

### Summary Cards
- Wedding Countdown (e.g., **42 Days to Go**)
- Number of events
- Tasks completed / total tasks
- Total guests & confirmed RSVP summary
- Total expenses (formatted in INR, e.g., `₹12,45,000`)
- Number of vendors

### Dashboard Sections
- **Upcoming Events:** Nearest upcoming wedding functions.
- **Upcoming Tasks:** Incomplete or overdue tasks approaching their due dates.

The dashboard remains informational and easy to scan—no complex analytics are required.

---

## 9.4 Wedding Member Management

Accessible only to Admins under **Settings → Wedding Members**.

Admin can:
- Invite member (via email)
- View all Wedding Members
- Remove member
- Change role (`Admin` or `Manager`)

The invited user signs in or creates an account with the invited email and joins the existing wedding after accepting. Managers can read the member list through the API. The member settings screen and management actions are Admin-only.

---

## 9.5 Wedding Events & Starter Task Templates

Wedding Members can create, edit, and delete multiple events.

### Event Fields
- Event name
- Date
- Start time & End time
- Venue name
- Address (with optional map link)
- Description
- Dress code
- Cover image

### Suggested Event Presets
Roka, Engagement, Mehendi, Haldi, Sangeet, Cocktail, Wedding, Reception, plus **Custom Event**.

### Starter Task Templates (Optional)
When creating a preset Indian wedding event (such as Haldi, Mehendi, or Wedding), the UI offers a one-click option to pre-populate 5–8 editable starter tasks (e.g., *Book dhol player*, *Arrange marigold decor*, *Confirm haldi platter*) so families do not face blank-slate overwhelm.

---

## 9.6 Task Management & WhatsApp Delegation

Wedding Members can create and manage tasks.

### Task Fields
- Title
- Description
- Assigned Wedding Member (optional)
- Related Event (optional)
- Due date
- Priority (`Low`, `Medium`, `High`)
- Status (`To Do`, `In Progress`, `Completed`)

### Task Views & Filters
- Views: **All Tasks**, **My Tasks**, **Completed Tasks**
- Filters: Status, Event, Assigned member, Priority

### WhatsApp Task Delegation
Every task includes a **Share on WhatsApp** button that opens a pre-filled `wa.me` link containing the task title, related event, due date, and notes. This allows organizers to delegate errands to relatives or helpers without forcing them to create an account.

Tasks do not require comments, attachments, subtasks, or dependencies in V1.

---

## 9.7 Guest Management, Bulk Import & Catering Export

Wedding Members maintain the wedding guest list. Each guest record represents **one invitation / family unit** (e.g., *Rajesh Sharma — Max 4 guests*), avoiding separate records for every individual family member.

### Guest Fields
- Name
- Email (optional)
- Phone number (optional, recommended for WhatsApp sharing)
- Maximum guests allowed
- Events invited to
- Per-event RSVP status & headcount
- Notes

### Bulk CSV/Excel Import
Organizers can upload a `.csv` or `.xlsx` file (with a downloadable sample template) to import hundreds of guests at once, with clear validation and duplicate detection.

### Catering Headcount Export
Organizers can export the guest list along with confirmed **per-event headcounts** to CSV for caterers and venue managers.

---

## 9.8 Event-Level Invitations

A guest may be invited to only selected wedding events.

Example — **Rajesh Sharma**:
- Mehendi: No
- Haldi: No
- Cocktail: Yes
- Wedding: Yes
- Reception: Yes

The guest's digital invitation page displays **only** the events they are invited to.

---

## 9.9 Secure Invitation Links

Every guest receives a unique, unguessable invitation link:

`makemymarriage.com/invite/<cryptographic-token>`

The link identifies the wedding, the guest, and their invited events without requiring login. Tokens must be cryptographically random (not sequential IDs or easily brute-forced short codes).

---

## 9.10 Digital Invitation

The mobile-first invitation page displays:
- Couple names & wedding branding
- Welcome message
- Only the events the guest is invited to (date, time, venue, map link, dress code)
- Embedded per-event RSVP form

---

## 9.11 Per-Event RSVP

Directly from their invitation link (no account required), guests respond **for each invited event**:

1. **Will you be attending [Event Name]?** (`Yes` / `No`)
2. If `Yes`: **How many people will attend?** (Strictly capped between `1` and the guest's `Maximum guests allowed`.)

- Guests can revisit the same link later to update their RSVP.
- **Manual Override:** Organizers can manually update a guest's RSVP from the dashboard when elders confirm over a phone call.

---

## 9.12 WhatsApp-First Invitations & Reminders

Because Indian wedding communication happens primarily on WhatsApp, every guest row provides:
- **Share Invite on WhatsApp:** Opens `https://wa.me/<phone>?text=<encoded_message>` pre-filled with a warm message and the guest's unique invitation URL.
- **Send Reminder on WhatsApp:** Available for guests with `Pending` RSVPs, pre-filled with a polite reminder and their invite URL.

No WhatsApp Business API integration is required; messages are sent manually by the organizer via WhatsApp Web or mobile.

---

## 9.13 Email Invitations & RSVP Reminders

For guests with an email address:
- Wedding Members can send and resend invitations via email (containing couple names, message, wedding date, and personal invite link).
- The system tracks whether an invitation has been sent.
- Wedding Members can filter `Pending` guests and trigger **Send Reminder** or **Send Reminder to Pending Guests** via email. Automated scheduled reminders are not required in V1.

---

## 9.14 Expense Tracker

The Expense Tracker records money already spent or committed (not a budgeting or variance system).

### Expense Fields
- Expense title
- Amount (INR)
- Date
- Category
- Related Event (optional)
- Related Vendor (optional)
- Notes

### Suggested Categories
Venue, Catering, Photography, Videography, Decoration, Clothing, Jewellery, Entertainment, Invitations, Gifts, Travel, Makeup, Miscellaneous.

### Expense Overview
- **Total Wedding Expense** (e.g., `₹17,42,500`)
- Clean category-wise breakdown

---

## 9.15 My Vendors & Automatic Balance Tracking

Wedding Members maintain a list of vendors selected for the wedding.

### Vendor Fields
- Vendor name
- Category (Photographer, Videographer, Venue, Caterer, Decorator, DJ, Makeup Artist, Mehendi Artist, Pandit, Choreographer, Florist, Transport, Other)
- Contact person, Phone number, Email, Address, Website
- **Total agreed cost**
- Related Events
- Notes

### Paid vs. Balance Due Calculation
Whenever expenses are linked to a vendor, the vendor's detail view automatically computes and displays:
- **Total Agreed Cost**
- **Total Paid** (sum of all linked expenses)
- **Balance Due** (`Total Agreed Cost - Total Paid`)

No complex payment installment schedules are required.

---

## 9.16 Vendor Discovery

Wedding Members can discover local wedding vendors by category and city (e.g., *Wedding Photographers near Hyderabad*).

- Powered by a third-party local business API.
- Displays vendor name, rating, address, distance (where available), and contact info (where available).
- Includes a one-click **Add to My Vendors** action.
- Make My Marriage does not process vendor bookings or payments.

---

## 9.17 Wedding Website

Each wedding has a hosted public wedding website:

`makemymarriage.com/w/akshay-princi`

Unlike private guest invitations, the website contains general wedding information:
- **Hero:** Couple names, wedding date, cover photo
- **Welcome:** Short welcome message and description
- **Events:** Schedule of active events organizers explicitly mark public, with date, time, venue, dress code, and map link
- **Gallery:** When gallery sharing is enabled, direct guests to the private link shared by the organizers or to the venue QR code.
- **Livestream:** Embedded YouTube livestream (if configured)

---

## 9.18 Wedding Website Themes

Users do not manually design layouts; instead they select from **three predefined themes**:
- **Classic Indian:** Traditional, decorative wedding aesthetic.
- **Minimal Elegant:** Clean typography and refined layout.
- **Modern Celebration:** Contemporary, vibrant design.

Changing themes updates presentation only without altering underlying wedding data.

---

## 9.19 Wedding Photo Gallery & Event Albums

Each wedding has a private gallery that is not publicly searchable or indexed (`noindex`).

- **Wedding Members can:** Upload, view, download, delete photos, and share the gallery link.
- **Guests with the link can:** View photos and upload photos (no deletion permissions).
- **Event Albums:** Photos can optionally be tagged to specific events (Mehendi, Haldi, Sangeet, Wedding, Reception) or a default **Other / Wedding Memories** album.

---

## 9.20 Mobile-First Guest Photo Upload

Guests upload wedding photos without logging in:
1. Guest opens gallery link or scans venue QR code.
2. Guest selects photos from their phone.
3. Guest optionally selects an event album.
4. Guest uploads photos directly into the private gallery.

Uploads must enforce file-type validation, file size caps, rate limiting, and secure direct-to-storage presigned upload URLs.

---

## 9.21 Wedding QR Code

Each wedding has a stable, downloadable, printable QR code pointing to the guest gallery/upload experience.

Example printed card:
> **Share the Memories 📸**  
> Scan to upload and view photos from Akshay & Princi's wedding.

The QR code uses a permanent URL so printed venue standees continue working before, during, and after the wedding.

---

## 9.22 YouTube Livestream

Wedding Members can add, update, or remove a YouTube Live URL. When configured, the wedding website automatically displays the embedded YouTube player. No native video streaming infrastructure is built.

---

## 9.23 Settings

Settings are organized into simple sections:
- **Wedding Details:** Edit couple names, date, location, cover image, description.
- **Wedding Members (Admin Only):** Manage Admins and Managers.
- **Website:** Choose theme, edit welcome content, toggle publish status.
- **Gallery:** Toggle gallery visibility and guest upload availability.
- **Livestream:** Add/update/remove YouTube Live URL.

---

# 10. Main Application Navigation

Suggested dashboard navigation:

- **Dashboard**
- **Events**
- **Tasks**
- **Guests** (Guest List, Bulk Import, Invitations & RSVP)
- **Expenses**
- **Vendors** (My Vendors, Discover Vendors)
- **Wedding Website**
- **Photos** (Gallery, QR Code)
- **Live Stream**
- **Settings** (Wedding Details, Wedding Members, Website, Gallery, Livestream)

---

# 11. Important Product Relationships

At the product level, the major entity relationships are:

```text
User
  |
Wedding Membership (Role: Admin | Manager)
  |
Wedding (Root Workspace)
  |
  +-- Wedding Members
  |
  +-- Events
  |     |
  |     +-- Tasks (including Starter Templates)
  |     +-- Event Invitations & Per-Event RSVPs
  |     +-- Vendors
  |     +-- Expenses
  |     +-- Photos (Albums)
  |
  +-- Tasks
  |
  +-- Guests
  |     |
  |     +-- Unique Invitation Link
  |     +-- Per-Event RSVPs
  |
  +-- Vendors
  |     |
  |     +-- Linked Expenses (Paid vs. Balance Due)
  |
  +-- Expenses
  |
  +-- Wedding Website (Theme + Publish Status)
  |
  +-- Gallery (Private Link + QR Code)
  |     |
  |     +-- Photos
  |
  +-- Livestream (YouTube URL)
```

Exact database schema and indexing will be finalized during system design.

---

# 12. Important UX Principles

## 12.1 Wedding First
Every logged-in screen should clearly feel connected to the couple's wedding identity.

## 12.2 Simple Enough for Parents
The dashboard must never feel like enterprise project-management software. A non-technical parent should comfortably add a guest, check off a task, record an expense, or view RSVP counts.

## 12.3 Mobile Friendly
While organizers may use desktop dashboards for bulk setup, day-to-day coordination and **all guest experiences** (invitations, RSVPs, WhatsApp sharing, QR photo uploads) must be mobile-first.

## 12.4 Minimal Guest Friction
Guests are never asked to create an account, set a password, or install an app.
- Invitation link → Per-event RSVP.
- QR scan → Gallery & Photo Upload.

## 12.5 Indian Context
The product must feel natively built for Indian weddings: Mehendi/Haldi/Sangeet/Roka presets, multi-event invitations, WhatsApp-first sharing, INR (`₹`) lakh/crore formatting, and large family guest counts.

---

# 13. Privacy and Security Expectations

- **Authenticated Data:** Wedding workspace data is strictly accessible only to authenticated Wedding Members of that wedding.
- **Cross-Wedding Isolation:** Backend authorization must guarantee that a user in Wedding A can never read or modify Wedding B's data.
- **Unguessable Tokens:** Guest invitation links and private gallery links must use high-entropy bearer tokens and serve `noindex` meta/HTTP headers so search engines never index private pages.
- **Safe Guest Uploads:** Unauthenticated photo uploads must use strict MIME-type validation, file size limits, per-IP rate limiting, and direct-to-storage presigned upload URLs.

---

# 14. Error and Edge Cases

### Wedding Members
- Invited email already belongs to another wedding (blocked clearly due to 1-wedding-per-user rule).
- Invitation expires.
- Admin attempts to remove the final remaining Admin (blocked; a wedding must never have zero Admins).

### Guests & RSVPs
- Guest opens an invalid or revoked invite link (friendly fallback screen).
- Guest submits RSVP twice or updates their RSVP later (updates existing response cleanly).
- Guest attempts to RSVP for more people than `Maximum guests allowed` (enforced on both UI and backend).
- Guest has no email address (WhatsApp sharing still works seamlessly).
- CSV/Excel import contains duplicate entries or malformed phone numbers (highlight, warn, and allow clean skip/fix).

### Events
- Event occurs after the primary wedding date (e.g., Reception — allowed).
- Event has no venue yet (allowed).
- Event is deleted after guests were invited or photos were tagged (show clear destructive-action warning).

### Vendors & Expenses
- Vendor exists without any expenses, or expense exists without a vendor (both valid).
- Linked expenses exceed a vendor's `Total agreed cost` (display `₹0` remaining or an "Overpaid" indicator gracefully).

### Gallery
- Guest uploads unsupported file type or oversized photo (clear mobile-friendly error).
- Upload fails midway (retryable without losing other selected photos).
- Guest scans QR code weeks after the wedding (continues working unless disabled in Settings).

---

# 15. Suggested V1 Success Metrics

- **Activation:** % of users who sign up → create a wedding → create their first event.
- **Setup Completion:** % of weddings with at least 1 event, 1 task, and 10+ guests.
- **Collaboration:** Average number of Wedding Members per wedding; count of WhatsApp task delegations.
- **Invitations & RSVP:** Invitations created, invitations shared (WhatsApp + Email), invitation open rate, and per-event RSVP completion rate.
- **Task Management:** % of wedding tasks completed (and adoption rate of starter task templates).
- **Finance & Vendors:** Average vendors added, vendor discovery searches, and % of expenses linked to vendors.
- **Gallery Engagement:** Total photos uploaded, guest upload share %, gallery visitors, and QR code scans.

---

# 16. Product Release Strategy

The current Phase 1 scaffold includes the public landing page, sample RSVP and theme interactions, a printable sample photo card, the documentation hub, and MongoDB readiness. The landing page presents the V1 feature roadmap and links to the [local setup guide](CONFIGURATION.md).

Implementation should proceed incrementally across 7 phases:

- **Phase 1: Foundation** — Base Next.js scaffold, MongoDB health check, organizer authentication and password reset, wedding creation and settings, wedding-member management and invitations, and a protected dashboard shell. Auth, wedding, and member features follow the base scaffold module by module.
- **Phase 2: Planning** — Events, Starter Task Templates, Task Management, WhatsApp Task Delegation.
- **Phase 3: Guests** — Guest List, Bulk CSV/Excel Import, Catering Export, Event-Level Invitations, Per-Event RSVP, WhatsApp & Email Sharing/Reminders.
- **Phase 4: Financial & Vendors** — Expense Tracker, My Vendors (with Paid vs. Balance Due), Vendor Discovery API.
- **Phase 5: Wedding Experience** — Wedding website, three predefined themes, public event visibility, wedding and event covers, and YouTube livestream embed.
- **Phase 6: Memories** — Private Gallery, Event Albums, Mobile Guest Photo Uploads (with security safeguards), Printable QR Code.
- **Phase 7: Production Readiness** — Security & cross-wedding isolation audit, responsive QA, error handling, performance tuning, deployment, and monitoring.

---

# 17. Future Product Opportunities

Deliberately deferred to post-V1 releases:

- **Communication:** Official WhatsApp Business API, SMS reminders, automated scheduled RSVP reminders.
- **Advanced Guest Management:** Household trees, meal preferences (Veg/Jain/Non-Veg), seating arrangements, hotel room allocation, and airport/train pickup logistics.
- **Financial Management:** Wedding budgets & limits, vendor payment installment schedules, expense splitting, and Bride-side vs. Groom-side expenditure tracking.
- **Vendors:** Verified vendor profiles, reviews, vendor onboarding, marketplace bookings, and in-app payments.
- **Wedding Website:** Custom domains, additional themes, custom page sections, and visual website builder.
- **Smart Gallery:** Face recognition ("Find my photos"), AI photo tagging, and automatic event classification.
- **AI Wedding Assistant:** Workspace-aware AI assistant capable of answering *"What should I focus on this week?"*, *"Which vendor balances are pending?"*, or generating custom ceremony checklists.

---

# 18. V1 Product Definition

Make My Marriage V1 is considered functionally complete when:

> A bride or groom can create a wedding, invite family members to collaboratively manage it, create wedding events with optional starter tasks, manage and delegate tasks via WhatsApp, maintain and bulk-import guests, send event-level invitations and reminders via WhatsApp and email, collect per-event RSVPs, track expenses and automatic vendor balances, discover local vendors, publish a themed wedding website, embed a YouTube livestream, and privately collect and share wedding photos through links and QR codes—while guests participate seamlessly without creating accounts.

---

# 19. Product Principle

Whenever deciding whether a feature belongs in V1, apply this rule:

> **Does this feature directly help a family plan, coordinate, celebrate, or preserve their wedding?**

If yes, consider it. If it introduces significant complexity without meaningfully improving the core wedding-management experience, defer it.

The objective of V1 is not to build every possible wedding-related feature—it is to build a cohesive, reliable product that a real Indian family can genuinely use to run their wedding.
