/**
 * Core Type Definitions for kite-x402-receipt-indexer
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement issued by a payee for an x402-protected resource.
 *
 * @property scheme - Protocol scheme identifier; always `"x402"`.
 * @property network - Human-readable network name corresponding to `chainId`.
 * @property chainId - EVM chain ID (2368 for Kite Testnet, 2369 for Kite Mainnet).
 * @property payee - Recipient address that will receive the settlement.
 * @property amount - Payment amount in the smallest unit of `tokenAddress`.
 * @property tokenAddress - ERC-20 token contract address used for settlement.
 * @property nonce - Unique value preventing replay of the same requirement.
 * @property expiry - Unix timestamp (seconds) after which the requirement is invalid.
 */
export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

/**
 * Signed settlement receipt produced after an x402 payment is executed.
 *
 * @property receiptId - Unique identifier for the receipt.
 * @property payer - Address that funded the payment.
 * @property payee - Address that received the payment.
 * @property amount - Settled amount in the token's smallest unit.
 * @property signature - Payer signature authorizing the settlement.
 * @property timestamp - Unix timestamp (seconds) when the receipt was created.
 * @property blockNumber - Optional on-chain block number once the receipt is mined.
 */
export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

/**
 * Runtime configuration for an x402-enabled agent.
 *
 * @property agentId - Stable identifier for the agent.
 * @property accountAddress - Address the agent uses to sign and settle payments.
 * @property rpcEndpoint - JSON-RPC endpoint for the target Kite network.
 * @property settlementThreshold - Minimum amount (in token smallest unit) required before settling.
 * @property timeoutMs - Maximum time in milliseconds to wait for settlement confirmation.
 */
export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

/**
 * Indexed record of a single agent execution and its optional settlement receipt.
 *
 * @property id - Unique identifier for the execution record.
 * @property status - Lifecycle state of the execution.
 * @property timestamp - Unix timestamp (seconds) when the execution was recorded.
 * @property payloadDigest - Digest of the execution payload used for verification.
 * @property receipt - Settlement receipt attached once the execution is verified.
 */
export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}
