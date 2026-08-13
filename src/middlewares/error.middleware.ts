import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error: any, _req, res, _next) => {
  console.error(error);
  if (error?.name === "ValidationError") {
    res.status(400).json({ success: false, message: "Validation failed", errors: Object.values(error.errors).map((e: any) => e.message) });
    return;
  }
  if (error?.code === 11000) {
    res.status(409).json({ success: false, message: "A record with that value already exists" });
    return;
  }
  if (error?.name === "CastError") {
    res.status(400).json({ success: false, message: "Invalid record id" });
    return;
  }
  res.status(error?.status || 500).json({ success: false, message: error?.message || "Internal server error" });
};
