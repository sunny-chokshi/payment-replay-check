# What the examples demonstrate

All data is fictional. Counts describe deliberately constructed cases. They cannot estimate incident frequency, money saved or detection accuracy in production.

## Booking replay

Of 39 scenarios, 29 ended in reported success. Five of those recorded two reservations. Five other scenarios recorded one reservation with no final reply. Five recorded no reservation.

| Evidence supplied to the same rule | Repeated bookings flagged out of five |
| --- | --- |
| All simulated provider receipts | 5 |
| Only receipts for successful replies | 0 |

The hidden-record condition blanks receipt IDs for calls without successful replies while preserving attempt rows. The simulated ledger stays fixed. In practice, linking a ledger entry to an attempt requires evidence the tool cannot recover for you.

The saved matrix contains 12 LangGraph 1.3.5 workflow scenarios, nine Tenacity 9.1.4 callable scenarios and 18 urllib3 2.7.0 retry-policy scenarios driven locally. The fixture generator simulated service effects. No model or live HTTP service was tested. These are replay inputs, not a comparison of framework quality. This repository reproduces the scoring from the recorded cases only.

## Payment reconciliation

Of 1,000 orders, 700 matched, 150 needed review, 100 lacked a linked payment and 50 had multiple paid IDs. The 1,030 payment rows include 30 identical copies. Fifty unlinked rows cannot be assigned to their intended orders from the available identifiers.

| Rule on the same sample | Flagged | Missed | Extra |
| --- | ---: | ---: | ---: |
| Count rows per order | 180 | 150 | 30 |
| Check count, status, amount, currency, account and order uniqueness | 330 | 0 | 30 |
| Same checks after removing identical rows | 300 | 0 | 0 |
| Payment Replay Check | 300 | 0 | 0 |

The build computes spreadsheet-style rules in JavaScript. These numbers compare rules on a fixed sample. They say nothing about time saved.

## Regression checks

The agent sample has 1,913 rows for 1,000 intents. Of the groups with one receipt, 160 have another attempt without a receipt. The test suite checks the classifications in both input orders and includes 230 agent checks and 208 payment checks. Expected labels are supplied test fixtures, not independent ground truth.
