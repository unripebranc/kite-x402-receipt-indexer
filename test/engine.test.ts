import assert from "assert";
import { X402ReceiptIndexer } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * Returns a shallow copy of a payment requirement with the given fields
 * overridden, keeping boundary-check fixtures concise and readable.
 */
function withRequirementOverride(
  requirement: X402PaymentRequirement,
  overrides: Partial<X402PaymentRequirement>,
): X402PaymentRequirement {
  return { ...requirement, ...overrides };
}

/**
 * Asserts that a receipt is rejected against the given requirement, keeping the
 * negative boundary checks below concise and consistently reported.
 */
function assertReceiptRejected(
  handler: X402PaymentHandler,
  receipt: ReturnType<X402PaymentHandler["generateReceipt"]>,
  requirement: X402PaymentRequirement,
  message: string,
): void {
  assert.strictEqual(handler.verifyReceipt(receipt, requirement), false, message);
}

/**
 * End-to-end smoke tests for kite-x402-receipt-indexer.
 *
 * Exercises three phases against a shared indexer config:
 *   1. Operation processing — an unpaid operation is recorded as PENDING with an `op_` id.
 *   2. x402 receipt lifecycle — a receipt generated for a payment requirement is verified.
 *   3. Verified operation processing — an operation submitted with a valid receipt is
 *      marked VERIFIED and reflected in the indexer's aggregate stats.
 */
function runTests() {
  console.log("Running test suite for kite-x402-receipt-indexer...");

  // Shared config used by both the indexer and the payment handler.
  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new X402ReceiptIndexer(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing — unpaid operations start in PENDING state.
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification — a receipt bound to the payer
  // account must verify against the requirement it was generated from.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.strictEqual(receipt.expiry, requirement.expiry);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Boundary check: a receipt must not verify against an expired requirement.
  const expiredRequirement = withRequirementOverride(requirement, {
    expiry: Date.now() - 1,
  });
  assertReceiptRejected(
    handler,
    receipt,
    expiredRequirement,
    "receipt should be rejected once the requirement expiry has passed",
  );

  // Boundary check: expiry is exclusive — a requirement expiring at the current
  // instant must already be treated as expired rather than still valid.
  const boundaryRequirement = withRequirementOverride(requirement, {
    expiry: Date.now(),
  });
  assertReceiptRejected(
    handler,
    receipt,
    boundaryRequirement,
    "receipt should be rejected at the exact expiry boundary",
  );

  // Boundary check: a receipt generated for one amount must not satisfy a
  // requirement demanding a different settlement amount.
  const mismatchedAmountRequirement = withRequirementOverride(requirement, {
    amount: requirement.amount + 1n,
  });
  assertReceiptRejected(
    handler,
    receipt,
    mismatchedAmountRequirement,
    "receipt should be rejected when the requirement amount does not match",
  );

  // Boundary check: a receipt bound to one payee must not satisfy a requirement
  // that routes settlement to a different payee address.
  const mismatchedPayeeRequirement = withRequirementOverride(requirement, {
    payee: "0x3333333333333333333333333333333333333333",
  });
  assertReceiptRejected(
    handler,
    receipt,
    mismatchedPayeeRequirement,
    "receipt should be rejected when the requirement payee does not match",
  );

  // Test 3: Verified operation processing — submitting a valid receipt promotes the
  // operation to VERIFIED and increments the verified record count.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All kite-x402-receipt-indexer test assertions passed successfully!");
}

runTests();
