import { z } from "zod";

export const eventTypes = {
  ROKA: "Roka", ENGAGEMENT: "Engagement", MEHENDI: "Mehendi", HALDI: "Haldi",
  SANGEET: "Sangeet", COCKTAIL: "Cocktail", WEDDING: "Wedding", RECEPTION: "Reception", CUSTOM: "Custom",
} as const;

const typeCode = z.enum(Object.keys(eventTypes) as [keyof typeof eventTypes, ...(keyof typeof eventTypes)[]]);
const instant = z.iso.datetime({ offset: true, error: "Enter an ISO date and time with a timezone offset." });
const text = (max: number) => z.string().trim().max(max).optional();
const mapUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]).optional();
const fields = z.strictObject({
  name: z.string().trim().min(1, "Enter an event name.").max(120),
  type: typeCode,
  startsAt: instant,
  endsAt: instant.nullable().optional(),
  venueName: text(160),
  address: text(400),
  mapUrl,
  description: text(2500),
  dressCode: text(160),
});

export const createEventSchema = fields.extend({
  type: typeCode.default("CUSTOM"),
  includeStarterTasks: z.literal(false, { error: "Starter tasks are not available yet." }).optional(),
});
export const updateEventSchema = fields.partial().refine((input) => Object.values(input).some((value) => value !== undefined), {
  message: "Provide at least one event detail to update.",
});

const rangeBoundary = z.union([instant, z.iso.date()]);
export const eventListQuery = z.strictObject({
  includeArchived: z.enum(["true", "false"]).optional().transform((value) => value === "true"),
  from: rangeBoundary.optional(),
  to: rangeBoundary.optional(),
});
export const eventIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

export type EventType = z.infer<typeof typeCode>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type EventListQuery = z.infer<typeof eventListQuery>;
