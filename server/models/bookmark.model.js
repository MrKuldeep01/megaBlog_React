import mongoose from "mongoose";
import { createReactionSchema } from "./reaction.schema.js";

// Private "save for later" — same one-per-user shape as Like/Repost, no counter.
export default mongoose.model("Bookmark", createReactionSchema());
