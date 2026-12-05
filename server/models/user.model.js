import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

// Public shape sent to the client — never includes the password hash.
userSchema.methods.toPublic = function toPublic() {
  return { id: this.id, name: this.name, email: this.email, createdAt: this.createdAt };
};

export default mongoose.model("User", userSchema);
