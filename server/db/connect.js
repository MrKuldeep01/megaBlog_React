import mongoose from "mongoose";
import config from "../config/env.js";

// Cached across invocations — serverless functions reuse a warm container, so
// we connect once instead of on every request.
let connection = null;

export default function connectDb() {
  if (!config.mongoUri) throw new Error("MONGODB_URI is not set");
  if (!connection) {
    connection = mongoose.connect(config.mongoUri).catch((error) => {
      connection = null;
      throw error;
    });
  }
  return connection;
}
