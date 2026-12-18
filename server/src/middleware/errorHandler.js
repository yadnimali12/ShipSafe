import { ZodError } from "zod";
import ApiError from "./apiError.js";

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Invalid request data",
      details: error.issues.map(({ path, message }) => ({
        path: path.join("."),
        message,
      })),
    });
    return;
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error.name === "CastError") {
    res.status(400).json({ error: "Invalid record ID" });
    return;
  }

  if (error.name === "ValidationError") {
    res.status(400).json({ error: "Invalid request data" });
    return;
  }

  console.error("Unhandled request error:", error);
  res.status(500).json({ error: "Internal server error" });
}

export default errorHandler;
