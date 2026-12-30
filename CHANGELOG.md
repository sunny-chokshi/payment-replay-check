# Release notes

## Unreleased

- Run synthetic JSON and CSV checks in a pipeline with `node cli.cjs`. Output contains counts only.
- Open the hosted viewer from the README and return to GitHub from the viewer.
- Added screenshots, issue forms, citation metadata and automated tests on Node 22, 24 and 26.

## 0.2.0

Download **payment-replay-check-0.2.0-demo.zip**, extract it, and open **index.html** in your browser. No installation or account required.

- Select an intent to inspect its calls and receipt IDs in Signal. The trace follows file order.
- Toggle **Hide receipts for lost replies** to explore incomplete evidence. The original counts and filtered export stay intact.
- Follow shared IDs across intents, mark records reviewed for this session, and switch to Payments without losing your selection.
- Open Booking replay to compare retry policies or Retry scenarios to explore 39 recorded examples.

The JSON export preserves the original status and adds a finding, source row count and review mark. A single ID with a missing receipt now displays as partial evidence.

Use fictional data only. This offline viewer cannot verify settlement, prevent duplicates or perform retries. Development and testing included AI assistance.

## 0.1.0 — Preview

- Compare an agent timeout and retry with a fictional provider ledger.
- Hide receipts to see how missing evidence changes the result.
- Review normalized JSON and paired payment CSVs locally.
- Replay 39 recorded scenarios and compare four reconciliation rules.

Use fictional data only. There are no live integrations, automated actions or production guarantees.
