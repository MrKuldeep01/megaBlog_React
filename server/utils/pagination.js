import mongoose from "mongoose";
import HttpError from "./httpError.js";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

// Opaque cursor = last item's (createdAt, _id); stable under equal timestamps.
const encodeCursor = (doc) => Buffer.from(`${doc.createdAt.getTime()}.${doc._id}`).toString("base64url");

function decodeCursor(cursor) {
  const [time, id] = Buffer.from(String(cursor), "base64url").toString().split(".");
  const createdAt = new Date(Number(time));
  if (!id || Number.isNaN(createdAt.getTime()) || !mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, "Invalid cursor");
  }
  return { createdAt, id: new mongoose.Types.ObjectId(id) };
}

// ?limit=&cursor= -> { limit, cursor }. Missing/invalid limit falls back to the default.
export function parsePageQuery(query = {}) {
  const limit = Number.parseInt(query.limit, 10);
  return {
    limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, MAX_PAGE_SIZE) : DEFAULT_PAGE_SIZE,
    cursor: query.cursor ? decodeCursor(query.cursor) : null,
  };
}

// Newest-first keyset pagination: { items, nextCursor } (null on the last page).
// Pair with an index on { ...filterFields, createdAt: -1, _id: -1 }.
export async function paginate(Model, filter, { limit = DEFAULT_PAGE_SIZE, cursor = null, select, populate } = {}) {
  const query = cursor
    ? {
        $and: [
          filter,
          { $or: [{ createdAt: { $lt: cursor.createdAt } }, { createdAt: cursor.createdAt, _id: { $lt: cursor.id } }] },
        ],
      }
    : filter;
  let finder = Model.find(query).sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
  if (select) finder = finder.select(select);
  if (populate) finder = finder.populate(populate);
  const docs = await finder;
  const items = docs.slice(0, limit);
  return { items, nextCursor: docs.length > limit ? encodeCursor(items[items.length - 1]) : null };
}
