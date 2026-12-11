import "server-only";
import type { ClientSession, Types } from "mongoose";
import { WeddingMembershipModel } from "@/modules/members/models/wedding-membership.model";
import { connectToDatabase } from "@/server/db/connect";
import { WeddingModel } from "./wedding.model";
import type { CreateWeddingInput } from "./wedding.schemas";

export function findWeddingMembership(userId: Types.ObjectId, session?: ClientSession) {
  return WeddingMembershipModel.findOne({ userId }).select("weddingId role").session(session ?? null).lean();
}

export function findWedding(weddingId: Types.ObjectId) {
  return WeddingModel.findOne({ _id: weddingId, deletedAt: null }).lean();
}

export function findReservedSlugs(base: string) {
  return WeddingModel.distinct("website.slug", { "website.slug": new RegExp(`^${base}(?:-\\d+)?$`) });
}

export async function insertWedding(
  input: CreateWeddingInput, userId: Types.ObjectId, slug: string, session: ClientSession,
) {
  const [wedding] = await WeddingModel.create([{
    ...input,
    createdByUserId: userId,
    website: { slug },
  }], { session });

  await WeddingMembershipModel.create([{
    userId,
    weddingId: wedding._id,
    role: "ADMIN",
  }], { session });

  return wedding.toObject();
}

export async function prepareWeddingTransaction() {
  const { connection } = await connectToDatabase();
  await Promise.all([WeddingModel.init(), WeddingMembershipModel.init()]);
  return connection;
}
