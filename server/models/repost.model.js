import mongoose from "mongoose";
import { createReactionSchema } from "./reaction.schema.js";

export default mongoose.model("Repost", createReactionSchema());
