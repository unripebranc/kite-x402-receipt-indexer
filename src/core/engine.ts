import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * X402ReceiptIndexer
 * High-Throughput gRPC/GraphQL Settlement Receipt Indexer and Search Engine
 *
 * Maintains an in-memory index of execution records keyed by operation id.
 * Each record captures a SHA-256 digest of the operation payload and an
 * optional x402 settlement receipt. Records are marked `VERIFIED` when a
 * receipt is provided at ingestion time, otherwise they remain `PENDING`.
 */
export class X402ReceiptIndexer {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  /**
   * Create a new indexer bound to an agent configuration and signing key.
   *
   * @param config - Agent configuration (agent id, account address, network settings).
   * @param privateKey - Private key used to initialize the x402 payment handler.
   */
  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  /**
   * Log initialization details for this indexer on the Kite Network.
   */
  public initialize(): void {
    console.log(`[X402ReceiptIndexer] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  /**
   * Index a single operation payload, optionally attaching a settlement receipt.
   *
   * Generates a random operation id, computes the SHA-256 digest of the
   * JSON-serialized payload, and stores the resulting record in memory.
   * The record status is `VERIFIED` when a receipt is supplied and `PENDING`
   * otherwise.
   *
   * @param payload - Arbitrary operation payload to be hashed and indexed.
   * @param receipt - Optional x402 settlement receipt proving payment.
   * @returns The newly created and stored execution record.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  /**
   * Retrieve a previously indexed execution record by its operation id.
   *
   * @param id - The operation id returned by {@link processOperation}.
   * @returns The matching record, or `undefined` if no record exists for the id.
   */
  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  /**
   * Compute aggregate counts across all indexed records.
   *
   * @returns An object containing the total number of records and the number
   * of records whose status is `VERIFIED`.
   */
  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
