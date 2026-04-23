import { Request, Response, NextFunction } from "express";

export function responseTimeMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = (
      Number(process.hrtime.bigint() - start) / 1_000_000
    ).toFixed(2);
    res.setHeader("X-Response-Time", `${durationMs}ms`);
  });

  next();
}
