import { z } from "zod";

const name = z.string().trim().min(1, "Enter a name.").max(100);
const optionalText = (max: number) => z.string().trim().max(max).optional();

const timeZone = z.string().trim().max(100).refine((value) => {
  if (!/^[A-Za-z][A-Za-z0-9_+./-]*$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, "Choose a valid timezone.");

export const createWeddingSchema = z.strictObject({
  brideName: name,
  groomName: name,
  title: optionalText(160),
  description: optionalText(1000),
  weddingDate: z.iso.date({ error: "Enter a valid wedding date." }),
  timeZone: timeZone.default("Asia/Kolkata"),
  location: z.strictObject({
    city: z.string().trim().min(1, "Enter the wedding city.").max(120),
    state: optionalText(120),
    country: optionalText(120),
    formattedAddress: optionalText(400),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    googlePlaceId: optionalText(255),
  }),
});

export type CreateWeddingInput = z.infer<typeof createWeddingSchema>;
