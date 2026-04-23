import * as StellarSdk from "@stellar/stellar-sdk";
import { DEFAULT_RPC_URLS, ERROR_MESSAGES } from "../constants";

export type Network = "mainnet" | "testnet";

interface NetworkConfig {
  rpcUrl: string;
  networkPassphrase: string;
  secretKey: string;
}

function createNetworkConfig(): Record<Network, NetworkConfig> {
  return {
    mainnet: {
      rpcUrl: process.env.MAINNET_RPC_URL || "",
      networkPassphrase: StellarSdk.Networks.PUBLIC,
      secretKey: process.env.MAINNET_SECRET_KEY || "",
    },
    testnet: {
      rpcUrl: process.env.TESTNET_RPC_URL || DEFAULT_RPC_URLS.TESTNET,
      networkPassphrase: StellarSdk.Networks.TESTNET,
      secretKey: process.env.TESTNET_SECRET_KEY || "",
    },
  };
}

/**
 * Returns the network configuration for the given Stellar network.
 * @param network - The target network (`"testnet"` or `"mainnet"`). Defaults to `"testnet"`.
 * @returns The {@link NetworkConfig} containing rpcUrl, networkPassphrase, and secretKey.
 * @throws {Error} If the RPC URL is not configured for the requested network.
 */
export function getNetworkConfig(network: Network = "testnet"): NetworkConfig {
  const config = createNetworkConfig()[network];
  if (!config.rpcUrl) {
    throw new Error(ERROR_MESSAGES.RPC_NOT_CONFIGURED(network));
  }
  return config;
}

const RPC_POOL_TTL_MS = parseInt(process.env.RPC_POOL_TTL_MS || "300000", 10);

interface PoolEntry {
  server: StellarSdk.SorobanRpc.Server;
  createdAt: number;
}

const pool = new Map<Network, PoolEntry>();

/**
 * Returns a pooled {@link StellarSdk.SorobanRpc.Server} instance for the given network.
 * Instances are reused for up to `RPC_POOL_TTL_MS` milliseconds before being recreated.
 * @param network - The target network (`"testnet"` or `"mainnet"`). Defaults to `"testnet"`.
 * @returns A configured Soroban RPC server instance.
 */
export function getRpcServer(
  network: Network = "testnet",
): StellarSdk.SorobanRpc.Server {
  const now = Date.now();
  const entry = pool.get(network);

  if (entry && now - entry.createdAt < RPC_POOL_TTL_MS) {
    return entry.server;
  }

  const { rpcUrl } = getNetworkConfig(network);
  const server = new StellarSdk.SorobanRpc.Server(rpcUrl, { allowHttp: false });
  pool.set(network, { server, createdAt: now });
  return server;
}
