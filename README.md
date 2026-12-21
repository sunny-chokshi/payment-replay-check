# Payment Replay Check

**An agent timed out, retried, and reported success. Did it book twice?**

Inspect the receipts behind a payment, booking or email retry. This experimental viewer groups attempts by intended action and shows which records are missing, repeated or inconsistent. It runs in your browser, offline, with fictional examples.

| Attempt | Agent saw | Simulated provider recorded |
| --- | --- | --- |
| First request | Timeout | `seat-1` |
| Retry | Success | `seat-2` |

A success message can hide a second booking. A missing receipt can hide one too. **Never use this tool to authorize a retry, refund or other action.** It only reads the records you supply.

## Try it in 60 seconds

1. [Download the demo ZIP](https://github.com/sunny-chokshi/payment-replay-check/releases/download/v0.2.0/payment-replay-check-0.2.0-demo.zip), extract it and open **index.html** in your browser. No install, sign-in or API keys.
2. Under **Booking replay**, compare the agent's final response with both provider IDs.
3. Select **Hide receipts for lost replies**. The viewer sees one receipt while the simulated ledger still has two bookings.
4. Select **Restore provider records**, then **Reuse enforced key**. In this simulation the service honors the key and records one booking. **Stop on timeout** shows what happens when the agent receives no answer.

## Review a batch

In **Intent inbox**, select an action to inspect the Signal trace. Use the arrows to move between calls in file order. Receipt masking is a local simulation. The original inbox counts and filtered export stay unchanged. Review marks clear on reset or reload.

## Explore another case

- **Agent actions** — Import [booking.json](examples/booking.json) or inspect the 1,000 fictional intents. Filter by action or status. Inspect attempts before drawing conclusions.
- **Payments** — Open **Payments**, import [orders.csv](examples/orders.csv) and [payments.csv](examples/payments.csv), then inspect order-2 and order-3. A repeated export row, two distinct paid IDs and conflicting accounts have different meanings.

[Input formats and limits](docs/inputs.md) · [Test results and methods](docs/results.md) · [Contributing](CONTRIBUTING.md)

## Scope and privacy

Use synthetic records only. No provider integrations, model calls, telemetry or automatic retries. An export creates a local file that can contain your input. The viewer cannot verify settlement, establish the completeness of a ledger or decide whether multiple actions were intended.

A spreadsheet that removes duplicate rows and checks all relevant fields matches the payment example. The viewer adds an attempt-by-attempt explanation, missing-receipt warnings and a way to explore what changes when evidence disappears.

## Reproduce locally

With Node.js (tested on 26.10.0), from the repository root, run the following. No package installation required.

```sh
node test.cjs
node build.cjs
node test.cjs
```

The first check detects stale HTML. The build recreates both pages from src/, examples/ and fixtures/. Tests replay saved fictional traces. They do not run live services.

MIT licensed. Development and testing included AI assistance. Independent validation and real-world performance remain open questions.
