// Adversarial audit fixtures, fictional identifiers only.
"use strict";
const { audit } = require("../src/agent.cjs");
const same = require("node:util").isDeepStrictEqual;
const ev = (patch = {}) => ({
  account: "demo-A",
  intent: "task-1",
  action: "charge",
  target: "item-1",
  attempt: "a1",
  outcome: "ok",
  receipt: "r1",
  ...patch,
});
const C = "Confirmed",
  M = "Multiple",
  U = "Unverified",
  R = "Review";
const row = (e, s) => [e.account, e.intent, s];
const sorted = (arr) =>
  arr
    .slice()
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
let total = 0,
  failed = 0;
function run(label, events, expect) {
  total++;
  let actual;
  try {
    actual = sorted(
      audit(structuredClone(events)).map((g) => [
        g.account,
        g.intent,
        g.status,
      ]),
    );
  } catch (e) {
    failed++;
    console.log(label, "unexpected exception", e.message);
    return;
  }
  if (!same(actual, sorted(expect))) {
    failed++;
    if (failed <= 8) console.log(label, { expect, actual });
  }
}
const one = (label, events, s) => run(label, events, [row(events[0], s)]);
run("empty", [], []);
function mustReject(events) {
  total++;
  try {
    audit(events);
  } catch (e) {
    if (e instanceof Error) return;
  }
  failed++;
  console.log("invalid batch accepted", events?.length);
}
for (const events of [
  Array(1),
  null,
  [null],
  [ev({ extra: 1 })],
  [ev({ action: "other" })],
  [ev({ outcome: "unknown" })],
  [ev({ receipt: null })],
  [ev({ target: "" })],
  [ev({ attempt: 1 })],
  [ev({ account: "x".repeat(81) })],
  Array(20001).fill(ev()),
])
  mustReject(events);
one("largest permitted duplicate batch", Array(20000).fill(ev()), C);
for (const action of ["charge", "email", "book"]) {
  for (const outcome of ["ok", "timeout", "error"]) {
    const a = ev({ action, outcome });
    const b = { ...a, receipt: "" };
    one("receipt regardless of outcome", [a], C);
    one("no receipt regardless of outcome", [b], U);
    one("collapse full duplicate", [a, { ...a }, a], C);
    one("collapse empty duplicate", [b, { ...b }], U);
    one("later attempt same receipt", [a, { ...a, attempt: "a2" }], C);
    one(
      "later attempt new receipt",
      [a, { ...a, attempt: "a2", receipt: "r2" }],
      M,
    );
    one("prior receiptless attempt", [b, { ...a, attempt: "a2" }], C);
    one("conflict same attempt", [a, b], R);
    one("two receipts same attempt", [a, { ...a, receipt: "r2" }], R);
  }
}
const first = ev(),
  next = ev({ attempt: "a2", receipt: "r2" });
for (const change of [{ action: "book" }, { target: "item-2" }]) {
  one("identity change before Multiple", [first, { ...next, ...change }], R);
  one(
    "identity change before Unverified",
    [
      { ...first, receipt: "" },
      { ...next, receipt: "", ...change },
    ],
    R,
  );
}
one("attempt outcome conflict", [first, { ...first, outcome: "timeout" }], R);
const secondIntent = ev({ intent: "task-2", attempt: "a3" });
run(
  "shared receipt propagates to all groups",
  [first, next, secondIntent],
  [row(first, R), row(secondIntent, R)],
);
run(
  "empty receipts never collide",
  [
    { ...first, receipt: "" },
    { ...secondIntent, receipt: "" },
  ],
  [row(first, U), row(secondIntent, U)],
);
const other = ev({ account: "demo-B" });
run(
  "receipt and attempt scoped by account",
  [first, other],
  [row(first, C), row(other, C)],
);
for (const [a, b] of [
  ["a:b", "c"],
  ["a|b", "c"],
  ["a__b", "c"],
  ["a/b", "c"],
]) {
  const x = ev({ account: a, intent: b });
  const y = ev({
    account: a[0],
    intent: a.slice(-1) + a.slice(1, -1) + b,
    receipt: "",
    attempt: "a3",
  });
  run("compound grouping", [x, y], [row(x, C), row(y, U)]);
}
for (const key of ["__proto__", "constructor", "toString", "001"]) {
  one(
    "literal keys",
    [
      ev({
        account: key,
        intent: key,
        target: key,
        receipt: key,
        attempt: key,
      }),
    ],
    C,
  );
}
function* perm(items) {
  if (!items.length) {
    yield [];
    return;
  }
  for (let i = 0; i < items.length; i++) {
    for (const tail of perm(items.filter((_, j) => i !== j)))
      yield [items[i], ...tail];
  }
}
const third = ev({
  intent: "task-3",
  attempt: "a4",
  receipt: "",
  outcome: "timeout",
});
for (const p of perm([first, next, secondIntent, third, other])) {
  run("global conflict in any order", p, [
    row(first, R),
    row(secondIntent, R),
    row(third, U),
    row(other, C),
  ]);
}
console.log(JSON.stringify({ total, passed: total - failed, failed }));
if (failed) process.exitCode = 1;
