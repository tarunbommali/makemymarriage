import type { MemberRole } from "./members.schemas";

export type WeddingMember = {
  membershipId: string;
  user: { id: string; name: string; email: string };
  role: MemberRole;
  joinedAt: string;
};

export type PendingMemberInvite = {
  invitationId: string;
  email: string;
  role: MemberRole;
  createdAt: string;
  expiresAt: string;
};
