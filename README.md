# kite-x402-receipt-indexer

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> High-Throughput gRPC/GraphQL Settlement Receipt Indexer and Search Engine

---

## 🌟 Overview

**`kite-x402-receipt-indexer`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ X402ReceiptIndexer Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ X402ReceiptIndexer Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/unripebranc/kite-x402-receipt-indexer.git
cd kite-x402-receipt-indexer

# Install dependencies
npm install
```

---

## 🚀 Quick Start

The example below shows the full lifecycle: configure an agent, initialize the engine, and process a single operation. `X402ReceiptIndexer` requires a private key for the agent account and will throw if `initialize()` is called without one.

```typescript
import { X402ReceiptIndexer, X402PaymentHandler } from "@unripebranc/kite-x402-receipt-indexer";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",          // Unique identifier for this agent instance
  accountAddress: "0xYourKiteAddress...", // Kite Chain address that receives/settles payments
  rpcEndpoint: "https://rpc-testnet.gokite.ai", // Kite Testnet (chain id 2368) RPC URL
  settlementThreshold: 1000000n,       // Minimum amount (in base units) before a receipt is anchored
  timeoutMs: 5000,                     // Per-operation timeout in milliseconds
};

// 2. Initialize the Engine
const engine = new X402ReceiptIndexer(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

### Configuration Reference

| Field | Type | Description |
| --- | --- | --- |
| `agentId` | `string` | Logical name for the agent; included in emitted receipts. |
| `accountAddress` | `string` | Kite Chain address used for settlement. |
| `rpcEndpoint` | `string` | JSON-RPC endpoint for the target network (defaults to Kite Testnet). |
| `settlementThreshold` | `bigint` | Minimum value that triggers on-chain anchoring. |
| `timeoutMs` | `number` | Upper bound for a single `processOperation` call. |

> **Note:** Set `AGENT_PRIVATE_KEY` in your environment before running the example. Never commit private keys to source control.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
