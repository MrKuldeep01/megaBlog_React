import multer from "multer";

// Last middleware: turns thrown errors into { message } JSON responses.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(error, _req, res, _next) {
  let status = error.status || 500;
  let message = error.message || "Something went wrong";

  if (error instanceof multer.MulterError) {
    status = 400;
    if (error.code === "LIMIT_FILE_SIZE") message = "Image must be 4 MB or smaller";
  } else if (error.code === 11000) {
    status = 409;
    message = "This value is already in use";
  } else if (error.name === "ValidationError" || error.name === "CastError") {
    status = 400;
  }

  if (status >= 500) {
    console.error(error);
    message = "Something went wrong";
  }
  res.status(status).json({ message });
}
