export class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    status: "error",
    message: "Resource not found",
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: "error",
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Never expose internal database errors or stack traces to clients
  console.error("Unhandled server error:", err?.message || "Unknown error");

  return res.status(500).json({
    status: "error",
    message: "An unexpected error occurred. Please try again later.",
  });
}
