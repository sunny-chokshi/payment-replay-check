# Payment Replay Check

[**Open the live demo**](https://sunny-chokshi.github.io/payment-replay-check/) · [Run the CLI](#check-a-fixture-in-ci) · [Download the offline viewer](https://github.com/sunny-chokshi/payment-replay-check/releases/latest) · [Cite this work](CITATION.cff)

[![CI](https://github.com/sunny-chokshi/payment-replay-check/actions/workflows/ci.yml/badge.svg)](https://github.com/sunny-chokshi/payment-replay-check/actions/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-2954cf)](LICENSE)
[![Offline demo](https://img.shields.io/badge/demo-fictional_data-08695c)](https://sunny-chokshi.github.io/payment-replay-check/)

**The agent reported success. Why did the service book two seats?**

The first call timed out after the service reserved `seat-1`. The retry returned `seat-2`. Payment Replay Check groups calls by intended action so you can see both receipts, check conflicting records and spot missing evidence. Try it with fictional bookings, payments or emails. No sign-in, API key or installation required.

[![Booking replay compares the agent response with the simulated ledger under different retry policies.](docs/images/booking.png)](https://sunny-chokshi.github.io/payment-replay-check/)

## Try it in 60 seconds

1. [Open the demo](https://sunny-chokshi.github.io/payment-replay-check/) and select **Booking replay**.
2. Compare the agent’s final response with the two IDs recorded by the simulated service.
3. Select **Hide receipts for lost replies**. Only one ID remains visible to the reviewer. The ledger still contains two bookings.
4. Select **Restore provider records**, then **Reuse enforced key**. The simulated service honors that key and records one booking. Try **Stop on timeout** to see what the agent can learn without retrying.

<details>
<summary>See the same two calls in the Ledger inbox</summary>

[![The Ledger inbox shows a timed-out call with seat-1 and a successful retry with seat-2 for the same booking.](docs/images/inbox.png)](https://sunny-chokshi.github.io/payment-replay-check/)

</details>

**Use fictional records only.** A missing receipt leaves the outcome uncertain. Never use these findings to authorize a retry, charge or refund.

## Check a fixture in CI

From a source checkout with Node.js, run either command. No dependencies to install. Both examples deliberately trigger exit code **1**, so they demonstrate what a flagged run looks like.

```sh
node cli.cjs agent examples/booking.json
node cli.cjs payments examples/orders.csv examples/payments.csv
```

The booking example prints one line of JSON.

```json
{"mode":"agent","groups":1,"flagged":1,"counts":{"Multiple":1}}
```

| Exit | Meaning |
| --- | --- |
| 0 | No flags under the supplied rules. The input can still be incomplete. |
| 1 | Inspect the flagged intents, orders or unlinked payment rows. |
| 2 | Check the arguments, file size or input format. Errors go to stderr. |

For a passing smoke test, run `node cli.cjs agent examples/single-booking.json`. Replace one filename with `-` to read from stdin. For example, use `node cli.cjs agent - < examples/single-booking.json` in a pipeline, then substitute your own synthetic fixture.

The CLI writes counts only. Agent groups use account and intent. One ID with a missing receipt counts as `Partial` and raises a flag. Only `OneID` passes. For payment CSVs, `groups` counts orders. Each order other than `Match` and each unlinked payment row adds one flag. Load the same files in the viewer to inspect the details. See [formats and limits](docs/inputs.md).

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

With Node.js (tested locally on 24.22.3 and 26.10.0), from the repository root, run the following. No package installation required.

```sh
node test.cjs
node build.cjs
node test.cjs
```

The first check detects stale HTML. The build recreates both pages from src/, examples/ and fixtures/. Tests replay saved fictional traces. They do not run live services.

MIT licensed. Development and testing included AI assistance. Independent validation and real-world performance remain open questions.
