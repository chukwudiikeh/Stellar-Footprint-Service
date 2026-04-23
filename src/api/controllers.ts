import { Request, Response, NextFunction } from "express";
import { simulateTransaction } from "../services/simulator";
import { Network } from "../config/stellar";
import metrics from "../middleware/metrics";
import { AppError } from "../utils/AppError";
import { ERROR_MESSAGES } from "../constants";
import { footprintDiff } from "../services/footprintDiff";
import { validateXdr, XdrInputType } from "../services/validator";
import { ResponseEnvelope } from "../types";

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
      const body: ResponseEnvelope = {
        success: false,
        error: result.error ?? "Simulation failed",
      };
      res.status(422).json(body);
      return;
    }

    const body: ResponseEnvelope = { success: true, data: result };
    res.status(200).json(body);
  } catch (err) {
    metrics.recordSimulation(net, false);
    next(err);
  } finally {
    metrics.decrementActiveSimulations();
  }
}

/**
 * POST /api/footprint/diff — Compares two simulation results and returns added/removed ledger keys.
 * @param req - Express request containing `before` and `after` simulation results in body.
 * @param res - Express response.
 * @param next - Express next function for error handling.
 */
export function footprintDiffController(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const { before, after } = req.body as {
    before?: { footprint?: { readOnly: never[]; readWrite: never[] } };
    after?: { footprint?: { readOnly: never[]; readWrite: never[] } };
  };

  if (!before || !after) {
    return next(new AppError(400, "Missing required fields: before, after"));
  }

  try {
    const result = footprintDiff(before, after);
    const body: ResponseEnvelope = { success: true, data: result };
    res.status(200).json(body);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/validate — Validates XDR without simulating.
 * @param req - Express request containing `xdr` and optional `type` in body.
 * @param res - Express response.
 * @param next - Express next function for error handling.
 */
export function validate(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const { xdr, type } = req.body as { xdr?: string; type?: XdrInputType };

  if (!xdr) {
    return next(new AppError(400, ERROR_MESSAGES.MISSING_XDR));
  }

  try {
    const result = validateXdr(xdr, type);
    const body: ResponseEnvelope = { success: true, data: result };
    res.status(200).json(body);
  } catch (err) {
    next(err);
  }
}
