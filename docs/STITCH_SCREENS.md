# Make My Marriage — 35 Google Stitch Screen References

Pair the shared prompt below with one numbered screen brief at a time. These prompts describe V1 layouts and sample content. The [PRD](PRD.md) defines feature scope, [UX Design](UX_DESIGN.md) owns routes and visual tokens, and [API Design](API_DESIGN.md) and [Database Design](DATABASE_DESIGN.md) define the available data.

## Shared prompt

Design Make My Marriage as an Indian wedding editorial with clear, practical controls. Use Playfair Display for editorial headings, Inter for UI, and Lucide line icons. Use warm ivory `#FFFDF8` for the canvas, soft cream `#FAF5EC` for alternate surfaces, soft rose `#F8E8EA` for selected states, deep maroon `#8F2635` for primary actions, muted gold `#C9A24D` for decorative rules, warm rose `#C95C6A` for highlights, warm dark text `#241C1D`, secondary text `#6E6263`, and borders `#E9DEDA`. Pair status color with readable text. Use the full [UX palette](UX_DESIGN.md#63-color-palette) for semantic colors and maintain accessible contrast.

Use fictional sample data for Ashu and Priya in Ayodhya, Uttar Pradesh. The primary wedding date is 17 December 2026. Haldi and Mehendi are on 15 December, Sangeet is on 16 December, and Wedding and Reception are on 17 December. Use `Asia/Kolkata` for ceremony times and Indian number formatting for INR.

Use a 240px soft-cream sidebar for organizer desktop layouts. Mobile organizers use a sticky header and bottom navigation in this order: Dashboard, Events, Tasks, Guests, More. Guest screens are mobile-first with 44px tap targets and wedding-specific navigation only. Treat each screen as a page, section, or overlay on its documented route.

## Public and token-scoped guest views

### 1. Application entry

At `/`, use the ivory and maroon landing page to show a sample workspace, planned V1 features, and actions for the RSVP and theme previews. Link to `/docs` for setup, configuration, and product specifications. Add actions for `/signup` and `/login` when organizer account flows ship.

### 2. Member invitation acceptance

At `/member-invite/:token`, show couple names, wedding date, invited email, and Admin or Manager role. Provide the appropriate sign-in, signup, or accept action. Design expired, revoked, email mismatch, and already-in-a-wedding states.

### 3. Public wedding website

At `/w/:slug`, lead with couple names, the wedding date, an editorial cover, and welcome text. Follow with published event sections and the enabled YouTube embed. When gallery sharing is enabled, tell guests how to obtain the private link or scan the venue QR.

### 4. Public events section

Within `/w/:slug`, show an ordered schedule of active events explicitly marked public. Use image-led cards with event names, local times, venue, brief description, and directions.

### 5. Public event detail section

Within the public schedule, expand one event to show its description, time, venue, map link, and dress code. Use a marigold-toned cover for Haldi.

### 6. Private gallery

At `/gallery/:token`, show the wedding header, event album filters, and a responsive photo grid. Display Upload only when enabled. Design a generic unavailable state for disabled galleries and invalid links.

### 7. Private event album

Within `/gallery/:token`, highlight the active event filter and show its photos. Include the Other / Wedding Memories filter for untagged photos and a keyboard-accessible lightbox.

### 8. Per-event RSVP

Within `/invite/:token`, show invited events only. Give each event Attending and Not attending options. Show a headcount stepper for attending, bounded by the invitation's allowance. Include submit, confirmed, edit, and refresh-with-draft states.

### 9. Guest photo upload

Within `/gallery/:token`, use a mobile-first photo picker, optional event album, thumbnails, and per-file progress and retry. Accept JPEG, PNG, and WebP up to 10 MiB each and up to 20 files per batch. Show success after confirmation.

### 10. Personal digital invitation

At `/invite/:token`, frame the couple names with a subtle floral motif. Follow with a personal greeting, invited events, time, venue, and a clear path to the embedded RSVP form.

### 11. Public livestream section

Within the published website, show an enabled YouTube embed and the couple's wedding details. Use the website's selected theme. Keep the embed within a responsive frame.

## Organizer account and planning views

### 12. Login

At `/login`, design email and password fields, a password visibility toggle, generic credential feedback, and links to signup and password recovery. A desktop editorial image can accompany the form.

### 13. Create wedding

At `/onboarding/create-wedding`, design a short form for the couple's names, primary date, city, optional title and description, and timezone. Keep the primary action visible on mobile. The creator joins as Admin.

### 14. Dashboard

At `/app/dashboard`, lead with the couple's identity and countdown. The Phase 1 shell links to available settings and member workflows. As feature modules ship, introduce events, task progress, guests and RSVP, expenses, vendors, and upcoming events and tasks.

### 15. Events list

At `/app/events`, show chronological event cards, dates, venues, and a Create Event action. Include an empty state and a clearly labeled view of archived events where available.

### 16. Create or edit event

Use an organizer drawer for event type, name, start and end, location, map, dress code, and description. Offer the optional starter checklist on creation. Introduce cover and public visibility controls with Phase 5.

### 17. Organizer event detail

At `/app/events/:id`, show event identity, schedule, location, details, and Edit or Archive actions. Link to the event's related tasks, guests, vendors, expenses, and album as their feature modules become available.

### 18. Invite an existing guest to another event

Inside Guests, show an event picker on the guest edit form and make the invited events easy to review. Keep existing RSVP responses visible when an organizer changes that guest's invitations.

### 19. Guests and import

At `/app/guests`, show guest/group name, contact, invited events, RSVP status, and row actions. Include name, email, or phone search and event and RSVP filters. Route CSV or Excel import to `/app/guests/import` and show a row-level results summary.

### 20. Guest details drawer

Within `/app/guests`, show the invitation's contact, maximum guests, selected events, and per-event RSVP table. Offer Edit, Copy Personal Link, supported sharing and reminder actions, and manual RSVP override.

### 21. RSVP and catering view

Within Guests, show pending, attending, and declined groups. Give each event its own confirmed headcount and Export Catering CSV action. Label party counts clearly so a guest attending multiple ceremonies can be counted for each function.

### 22. Tasks

At `/app/tasks`, show title, status, priority, event, assignee, and date. Provide event, assignee, status, and priority filters, a quick completion control, and WhatsApp delegation.

### 23. Signup

At `/signup`, show name, email, password, field feedback, and a login link. Account creation leads into wedding onboarding, or back to the member invitation when the flow began there.

### 24. Expenses

At `/app/expenses`, show total recorded expense in INR, a category breakdown, and a readable list by title, date, category, amount, and optional linked event or vendor.

### 25. Expense details drawer

Within Expenses, show title, amount, date, category, related event, linked vendor, and notes. Include Edit and Delete with confirmation.

### 26. Add expense

Within Expenses, use a form drawer for title, INR amount, expense date, category, optional linked event and vendor, and notes. Show inline validation and return to the list after saving.

### 27. Vendors and discovery

At `/app/vendors`, show name, category, contact summary, linked events, agreed cost, paid, and balance due. At `/app/vendors/discover`, show local results with name, address, rating, and Add to Wedding.

### 28. Vendor detail

At `/app/vendors/:id`, show contacts, linked events, notes, agreed cost, paid, and balance due. Show linked expense records and open the add-expense form with the vendor selected.

### 29. Guest invitation sharing

Within Guests, show a guest's personal invitation URL and copy, WhatsApp, and email actions. For multi-guest selections, show bulk email status and clear reminder eligibility.

### 30. Website settings and preview

At `/app/website`, show the stable website URL, welcome message, publish control, and previews for Classic Indian, Minimal Elegant, and Modern Celebration. Use the public-event settings to determine which events appear. Link to `/app/livestream` for YouTube configuration.

### 31. Organizer gallery

At `/app/photos`, show event album filters, confirmed photos, upload, download, and delete actions. Link to `/app/photos/qr` for a printable private-gallery QR, and show gallery sharing and guest upload settings.

### 32. Organizer photo upload

Within Photos, show the file drop area, optional event album, file validation, and staged upload progress. Allow retry of failed files and reflect success only after confirmation.

### 33. Password recovery

At `/forgot-password`, request an email and show the same acknowledgement for every submission. At `/reset-password`, show the new password form and an expired or invalid link state with a recovery link.

### 34. Wedding members

At `/app/settings/members`, show Admins and Managers by name, email, role, and join date. Give Admins invite, role change, remove, and revoke actions and a clear last-Admin state. Managers reaching this page see the Admin Access Required state.

### 35. Wedding settings

At `/app/settings`, show editable couple names, primary wedding date, city, timezone, optional title, and description. Provide links to available feature settings. Cover upload comes with Phase 5. Website sharing uses the published site URL, while private gallery sharing uses the QR page and RSVP sharing uses the guest's invitation.

## Mobile variants

Render the dashboard, event detail, guest management, website home, public event section, private gallery, RSVP, and guest upload at 390px. Stack organizer summary cards, keep common actions reachable, and give guest RSVP steppers and upload retries clear touch targets. Preserve the same data and permissions across sizes.
