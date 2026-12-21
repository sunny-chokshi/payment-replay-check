# Reading the records

Use fictional data only. Do not paste customer information, payment details, keys or live logs. Convert your synthetic example to the layouts below. Native provider exports are unsupported.

## Agent JSON

Use a nonempty array of up to 20,000 objects, at most 6,000,000 bytes. Each object has exactly seven string fields. Start with [booking.json](../examples/booking.json).

| Field | Meaning |
|---|---|
| account | One consistent provider namespace |
| intent | Stable ID for the intended action across attempts |
| action | book, charge or email |
| target | Stable fictional resource ID |
| attempt | Unique call ID within the intent |
| outcome | ok, error or timeout |
| receipt | ID for a recorded effect, or an empty string when unknown |

IDs use 1–80 ASCII letters, digits, underscores, dots, colons, vertical bars, slashes or hyphens. Start with a letter, digit or underscore. Avoid request IDs in the receipt field. Two requests can refer to the same effect.

Groups use account and intent. Identical rows collapse. A changed action or target, inconsistent attempt or receipt shared across intents in an account takes priority as **Review**. Otherwise, zero distinct receipts gives **Unverified**, one gives **One receipt**, and more gives **Multiple**. The JSON export calls one receipt `Confirmed`. This confirms only that an ID appears. A second attempt without a receipt can still have taken effect.

The inbox shows Multiple IDs, Partial evidence, No receipt, Conflicts or One ID. Partial evidence means a single receipt ID is visible but another call lacks a receipt. Conflicts override the count. The trace shows input order, which may differ from chronological order.

Export filtered includes the original filtered groups plus finding, sourceRows and reviewed. Hiding receipts in Signal does not alter this export. Export case includes the full simulated record even when receipts are hidden. Export tests includes the saved scenario matrix. Reset restores demo data.

## Payment CSV

Use one expected payment per order. IDs must be unique across accounts for orders. Payment identities use account and payment ID together. Amounts are positive integer cents, up to 12 digits. Only USD and EUR are supported. Use simple comma-separated rows without embedded commas or multiline fields. Each file permits 1–10,000 rows plus header and at most 5,000,000 bytes. IDs accept the same start rule as above, followed by letters, digits, underscores, periods, colons or hyphens, up to 70 characters total.

- [orders.csv](../examples/orders.csv) — order,amount,currency,account
- [payments.csv](../examples/payments.csv) — order,amount,currency,account,id,status

Use paid, pending or refunded. A blank or unknown order on a payment goes to **Unlinked payments**. Duplicate order references stop import. Repeated identical payment rows count once. Missing payments give **Unmatched**. Conflicting records or an account mismatch take priority as **Review**, even when multiple paid IDs exist. Inspect both Review and Multiple. Mixed records, amount or currency mismatches and nonpaid single rows require review.

Export exceptions includes all flagged orders regardless of filters. Export unlinked rows separately. No support for split payments, partial capture or reconciliation of settlement periods.
