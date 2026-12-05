import mongoose from "mongoose";

export const POST_STATUS = { ACTIVE: "active", INACTIVE: "inactive" };

const postSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "" },
    status: { type: String, enum: Object.values(POST_STATUS), default: POST_STATUS.ACTIVE },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
  },
  { timestamps: true }
);

postSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    slug: this.slug,
    title: this.title,
    content: this.content,
    status: this.status,
    author: String(this.author),
    image: this.image?.url || null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model("Post", postSchema);
