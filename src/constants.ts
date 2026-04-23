export const NETWORKS = {
  TESTNET: "testnet",
  MAINNET: "mainnet",
} as const;

export const DEFAULT_RPC_URLS = {
  TESTNET: "https://soroban-testnet.stellar.org",
} as const;

export const ERROR_MESSAGES = {
  MISSING_XDR: "Missing required field: xdr",
  INVALID_NETWORK: "Invalid network. Use 'testnet' or 'mainnet'",
  RPC_NOT_CONFIGURED: (network: string) =>
    `RPC URL not configured for network: ${network}`,
  SIMULATION_RESTORE:
    "Transaction requires ledger entry restoration before simulation.",
  MISSING_TRANSACTION_DATA:
    "Simulation succeeded but transactionData is missing; cannot extract footprint.",
} as const;
