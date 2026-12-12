import "server-only";
import type { ClientSession, Types } from "mongoose";
import { WeddingMembershipModel } from "@/modules/members/models/wedding-membership.model";
import { connectToDatabase } from "@/server/db/connect";
import { WeddingModel } from "./wedding.model";
import type { CreateWeddingInput, UpdateWeddingInput } from "./wedding.schemas";

export function findWeddingMembership(userId: Types.ObjectId, session?: ClientSession) {
  return WeddingMembershipModel.findOne({ userId }).select("weddingId role").session(session ?? null).lean();
}

export function findWedding(weddingId: Types.ObjectId, session?: ClientSession) {
  return WeddingModel.findOne({ _id: weddingId, deletedAt: null }).session(session ?? null).lean();
}

export function lockActiveWedding(weddingId: Types.ObjectId, session: ClientSession) {
  return WeddingModel.findOneAndUpdate(
    { _id: weddingId, deletedAt: null }, { $inc: { membershipRevision: 1 } }, { session, timestamps: false },
  ).select("brideName groomName weddingDate timeZone").lean();
}

export function updateWeddingDetails(
  weddingId: Types.ObjectId,
  input: Omit<UpdateWeddingInput, "expected">,
  session: ClientSession,
  clearLocationFields: ReadonlyArray<keyof NonNullable<UpdateWeddingInput["location"]>>,
) {
  const { location, ...details } = input;
  const entries = [
    ...Object.entries(details),
    ...Object.entries(location ?? {}).map(([field, value]) => [`location.${field}`, value] as const),
  ].filter(([, value]) => value !== undefined);
  const unset = Object.fromEntries(clearLocationFields.map((field) => [`location.${field}`, 1]));

  return WeddingModel.findOneAndUpdate(
    { _id: weddingId, deletedAt: null },
    { $set: Object.fromEntries(entries), ...(clearLocationFields.length ? { $unset: unset } : {}) },
    { session, returnDocument: "after", runValidators: true },
  ).lean();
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
