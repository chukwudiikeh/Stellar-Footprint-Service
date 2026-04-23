import { Request, Response, NextFunction } from "express";
import { simulateTransaction } from "../services/simulator";
import { Network } from "../config/stellar";
import metrics from "../middleware/metrics";
import { AppError } from "../utils/AppError";
import { ERROR_MESSAGES } from "../constants";

/**
 * POST /api/simulate — Simulates a Soroban transaction and returns its footprint.
 * @param req - Express request containing `xdr` and optional `network` in body.
 * @param res - Express response.
 * @param next - Express next function for error handling.
 */
export async function simulate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const { xdr, network } = req.body as { xdr?: string; network?: Network };

  if (!xdr) {
    return next(new AppError(400, ERROR_MESSAGES.MISSING_XDR));
  }

  if (network && network !== "mainnet" && network !== "testnet") {
    return next(new AppError(400, ERROR_MESSAGES.INVALID_NETWORK));
  }

  const net: Network = network === "mainnet" ? "mainnet" : "testnet";

  metrics.incrementActiveSimulations();

  try {
    const result = await simulateTransaction(xdr, net, res.locals.abortSignal);
    metrics.recordSimulation(net, result.success);

    if (!result.success) {
      res.status(422).json(result);
      return;
    }

    res.status(200).json(result);
  } catch (err) {
    metrics.recordSimulation(net, false);
    next(err);
  } finally {
    metrics.decrementActiveSimulations();
  }
}
