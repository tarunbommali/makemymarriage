import { z } from "zod";

export const memberRole = z.enum(["ADMIN", "MANAGER"]);
export type MemberRole = z.infer<typeof memberRole>;
export const memberInviteToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const memberRecordId = z.string().regex(/^[a-fA-F0-9]{24}$/);
export const inviteMemberSchema = z.strictObject({
  email: z.string().trim().max(254).pipe(z.email("Enter a valid email address.")),
  role: memberRole,
});
export const changeRoleSchema = z.strictObject({ role: memberRole });

export function invitePath(token: string) {
  return `/member-invite/${token}`;
}

export function inviteAuthPath(mode: "login" | "signup", token?: string) {
  return token ? `/${mode}?invite=${token}` : `/${mode}`;
}
