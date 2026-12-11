import { z } from "zod";

const email = z.string().trim().max(254).pipe(z.email("Enter a valid email address."));
const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This link is invalid.");
const password = z.string()
  .refine((value) => [...value].length >= 8, "Use at least 8 characters.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use no more than 72 UTF-8 bytes.");

export const signupSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter your name.").max(100, "Use no more than 100 characters."),
  email,
  password,
});

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, "Enter your password.")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Invalid email or password."),
});

export const forgotPasswordSchema = z.strictObject({ email });
export const resetPasswordSchema = z.strictObject({ token, password });
export const resetLinkSchema = z.strictObject({ token });
