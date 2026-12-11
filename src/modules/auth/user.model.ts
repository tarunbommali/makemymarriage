import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const schema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  emailNormalized: { type: String, required: true },
  passwordHash: { type: String, required: true, select: false },
}, { collection: "users", timestamps: true, versionKey: false });

schema.index({ emailNormalized: 1 }, { unique: true });

type User = InferSchemaType<typeof schema>;
export const UserModel = (mongoose.models.User as Model<User> | undefined) ??
  mongoose.model<User>("User", schema);
