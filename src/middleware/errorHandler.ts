import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";
import { ResponseEnvelope } from "../types";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: ResponseEnvelope = {
      success: false,
      error: err.message,
    };
    res.status(err.statusCode).json(body);
    return;
  }
  const message = err instanceof Error ? err.message : "Unexpected error";
  const body: ResponseEnvelope = { success: false, error: message };
  res.status(500).json(body);
}
