import express from "express";
import cookieParser from "cookie-parser";
import connectDb from "./db/connect.js";
import routes from "./routes/index.js";
import { attachUser } from "./middleware/auth.js";
import errorHandler from "./middleware/errorHandler.js";
import HttpError from "./utils/httpError.js";

// Express app shared by local dev (server/index.js) and Vercel (api/index.js).
// Express 5 forwards rejected async handlers to errorHandler on its own.
const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(async (_req, _res, next) => {
  await connectDb();
  next();
});
app.use(attachUser);
app.use("/api", routes);
app.use("/api", (_req, _res, next) => next(new HttpError(404, "Route not found")));
app.use(errorHandler);

export default app;
