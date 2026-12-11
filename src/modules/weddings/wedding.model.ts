import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  brideName: { type: String, required: true },
  groomName: { type: String, required: true },
  title: String,
  description: String,
  weddingDate: { type: String, required: true },
  timeZone: { type: String, required: true, default: "Asia/Kolkata" },
  coverImageObjectKey: String,
  location: {
    formattedAddress: String,
    city: String,
    state: String,
    country: String,
    latitude: Number,
    longitude: Number,
    googlePlaceId: String,
  },
  website: {
    slug: { type: String, required: true, immutable: true },
    theme: { type: String, enum: ["CLASSIC", "MINIMAL", "MODERN"], default: "CLASSIC", required: true },
    isPublished: { type: Boolean, default: false },
    welcomeMessage: String,
  },
  gallery: {
    tokenSeed: { type: String, select: false },
    tokenHash: { type: String, select: false },
    isEnabled: { type: Boolean, default: false },
    guestUploadsEnabled: { type: Boolean, default: false },
  },
  livestream: {
    youtubeUrl: String,
    isEnabled: { type: Boolean, default: false },
  },
  createdByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  membershipRevision: Number,
  deletedAt: Date,
}, { collection: "weddings", timestamps: true, versionKey: false });

schema.index({ "website.slug": 1 }, { unique: true });
schema.index(
  { "gallery.tokenHash": 1 },
  { unique: true, partialFilterExpression: { "gallery.tokenHash": { $type: "string" } } },
);
schema.index({ createdAt: 1 });

type Wedding = InferSchemaType<typeof schema>;
export const WeddingModel = (mongoose.models.Wedding as Model<Wedding> | undefined) ??
  mongoose.model<Wedding>("Wedding", schema);
