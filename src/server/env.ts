import "server-only";
import { z } from "zod";

const envSchemas = {
  MONGODB_URI: z.string().trim().regex(/^mongodb(?:\+srv)?:\/\/.+/),
  NEXT_PUBLIC_APP_URL: z.url({ protocol: /^https?$/ }).pipe(
    z.string().transform((value, context) => {
      const url = new URL(value);
      if (url.href !== `${url.origin}/`) {
        context.addIssue({ code: "custom", message: "Expected an HTTP origin" });
        return z.NEVER;
      }

      return url.origin;
    }),
  ),
  RESEND_API_KEY: z.string().trim().min(1),
  EMAIL_FROM: z.string().trim().min(1),
  SECURITY_HMAC_SECRET: z.string().trim().min(32),
};

export function getServerEnv(name: keyof typeof envSchemas): string {
  const result = envSchemas[name].safeParse(process.env[name]);

  if (!result.success) {
    throw new Error(`Missing or invalid environment variable ${name}`);
  }

  return result.data;
}
