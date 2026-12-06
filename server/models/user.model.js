import mongoose from "mongoose";

export const USER_LIMITS = { NAME_MAX: 60, BIO_MAX: 160 };

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: USER_LIMITS.NAME_MAX },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    bio: { type: String, trim: true, default: "", maxlength: USER_LIMITS.BIO_MAX },
    // Cloudinary image; the client only ever sees the URL.
    avatar: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
  },
  { timestamps: true }
);

// Shape anyone may see (public profile, post authors) — no email, no secrets.
userSchema.methods.toProfile = function toProfile() {
  return {
    id: this.id,
    name: this.name,
    avatar: this.avatar?.url || null,
    bio: this.bio || "",
    createdAt: this.createdAt,
  };
};

// The signed-in user's own shape — adds email; never the password hash or publicId.
userSchema.methods.toPublic = function toPublic() {
  return { ...this.toProfile(), email: this.email };
};

export default mongoose.model("User", userSchema);
