import { z } from "zod";

const email = z.string().trim().max(254).pipe(z.union([z.literal(""), z.email("Enter a valid email address.")]));
const phone = z.string().trim().max(40).refine((value) =>
  !value || (/^\+?[\d ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""))),
  "Enter a phone number with 7 to 15 digits.",
);
const fields = z.strictObject({
  name: z.string().trim().min(1, "Enter a guest or family name.").max(160),
  email: email.nullable().optional(),
  phone: phone.nullable().optional(),
  maxGuests: z.number().int().min(1, "Allow at least one guest.").max(10_000),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const guestIdSchema = z.string().regex(/^[0-9a-f]{24}$/i);
const eventIds = z.array(guestIdSchema.transform((id) => id.toLowerCase())).max(100)
  .refine((ids) => new Set(ids).size === ids.length, "Choose each ceremony only once.");
export const guestInviteTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const createGuestSchema = fields.extend({ maxGuests: fields.shape.maxGuests.default(1), invitedEventIds: eventIds.optional() });
export const contactImportLimit = 50;
export const csvContactImportLimit = 2_000;
export const contactGuestSchema = fields.pick({ name: true }).extend({
  phone: phone.pipe(z.string().min(1, "Enter a phone number for this contact.")),
});
export const importContactsSchema = z.strictObject({
  contacts: z.array(contactGuestSchema).min(1).max(csvContactImportLimit),
});
export const updateGuestSchema = fields.extend({ invitedEventIds: eventIds }).partial().refine((input) => Object.values(input).some((value) => value !== undefined), {
  message: "Provide at least one guest detail to update.",
});

function positiveInteger(fallback: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max))
    .optional().transform((value) => value ?? fallback);
}

export const guestListQuery = z.strictObject({
  search: z.string().trim().max(160).optional(),
  page: positiveInteger(1, 1_000_000),
  limit: positiveInteger(20, 100),
});

export const guestRsvpStatuses = ["PENDING", "ATTENDING", "NOT_ATTENDING"] as const;
export const submitRsvpSchema = z.strictObject({
  eventRsvps: z.array(z.strictObject({
    eventId: guestIdSchema.transform((id) => id.toLowerCase()),
    status: z.enum(["ATTENDING", "NOT_ATTENDING"]),
    attendingCount: z.number().int().min(0).max(10_000),
  }).refine(({ status, attendingCount }) => status === "ATTENDING" ? attendingCount > 0 : attendingCount === 0, {
    path: ["attendingCount"], message: "Enter a positive headcount for attendance and zero when declining.",
  })).min(1).max(100).refine((rows) => new Set(rows.map(({ eventId }) => eventId)).size === rows.length, "Respond to each ceremony only once."),
});
export type SubmitRsvpInput = z.infer<typeof submitRsvpSchema>;
export type CreateGuestInput = z.infer<typeof createGuestSchema>;
export type UpdateGuestInput = z.infer<typeof updateGuestSchema>;
export type GuestListQuery = z.infer<typeof guestListQuery>;
export type ContactGuest = z.infer<typeof contactGuestSchema>;
