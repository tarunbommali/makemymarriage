import "server-only";
import type { Types } from "mongoose";
import { connectToDatabase } from "@/server/db/connect";
import { AppError } from "@/server/http/errors";
import * as repository from "./wedding.repository";
import type { CreateWeddingInput } from "./wedding.schemas";

type Wedding = NonNullable<Awaited<ReturnType<typeof repository.findWedding>>>;

function weddingDetails(wedding: Wedding) {
  return {
    id: wedding._id.toString(),
    brideName: wedding.brideName,
    groomName: wedding.groomName,
    title: wedding.title,
    description: wedding.description,
    weddingDate: wedding.weddingDate,
    timeZone: wedding.timeZone,
    coverImageObjectKey: wedding.coverImageObjectKey,
    location: wedding.location,
    website: wedding.website,
    gallery: {
      isEnabled: wedding.gallery?.isEnabled ?? false,
      guestUploadsEnabled: wedding.gallery?.guestUploadsEnabled ?? false,
    },
    livestream: wedding.livestream,
    createdAt: wedding.createdAt,
    updatedAt: wedding.updatedAt,
  };
}

export async function getWeddingAccess(userId: Types.ObjectId) {
  await connectToDatabase();
  const membership = await repository.findWeddingMembership(userId);
  if (!membership) return { membership: null, wedding: null };

  const wedding = await repository.findWedding(membership.weddingId);
  return {
    membership: { role: membership.role },
    wedding: wedding ? weddingDetails(wedding) : null,
  };
}

function duplicateField(error: unknown, field: string) {
  return error instanceof Error && "code" in error && error.code === 11000 &&
    "keyPattern" in error && typeof error.keyPattern === "object" &&
    error.keyPattern !== null && Object.hasOwn(error.keyPattern, field);
}

function alreadyHasWedding() {
  return new AppError("ALREADY_HAS_WEDDING", 409, "You already belong to a wedding workspace.");
}

export async function createWedding(input: CreateWeddingInput, userId: Types.ObjectId) {
  const connection = await repository.prepareWeddingTransaction();
  if (await repository.findWeddingMembership(userId)) throw alreadyHasWedding();

  const names = `${input.groomName}-${input.brideName}`.normalize("NFKD")
    .replace(/\p{Mark}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80).replace(/^-+|-+$/g, "");
  const [year, month, day] = input.weddingDate.split("-");
  const base = `${names || "wedding"}-${day}${month}${year}`;

  for (let attempt = 0; attempt < 10; attempt++) {
    const reserved = new Set(await repository.findReservedSlugs(base));
    let slug = base;
    for (let suffix = 2; reserved.has(slug); suffix++) {
      slug = `${base}-${suffix}`;
    }

    try {
      const wedding = await connection.transaction(async (session) => {
        if (await repository.findWeddingMembership(userId, session)) throw alreadyHasWedding();
        return repository.insertWedding(input, userId, slug, session);
      });
      return weddingDetails(wedding);
    } catch (error) {
      if (duplicateField(error, "userId")) throw alreadyHasWedding();
      if (!duplicateField(error, "website.slug")) throw error;
    }
  }

  throw new AppError("WEDDING_CREATE_CONFLICT", 409, "Couldn’t reserve a workspace address. Please try again.");
}
