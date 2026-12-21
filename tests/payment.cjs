// Independent adversarial fixtures. Fictional transactions only.
//  Tests target classification only, never send transactions.
"use strict";
const { check } = require("../src/core.cjs");
const { isDeepStrictEqual: same } = require("node:util");
const o = { order: "box-A", amount: 1250, currency: "USD", account: "demo-X" };
const q = { ...o, order: "box-B" };
const tx = (ord = o, id = "r1", extra = {}) => ({
  ...ord,
  id,
  status: "paid",
  ...extra,
});
const p = tx();
let tests = 0,
  failures = 0,
  rejected = 0;
function probe(label, orders, payments, expected, invalid = false) {
  tests++;
  let result;
  try {
    result = check(structuredClone(orders), structuredClone(payments));
  } catch (error) {
    if (invalid && error instanceof Error) {
      rejected++;
      return;
    }
    failures++;
    console.log(label, "threw", error.message);
    return;
  }
  const statuses = Array.isArray(result) ? result.map((x) => x?.status) : null;
  if (!same(statuses, expected)) {
    failures++;
    console.log(label, "expected", expected, "observed", statuses);
  }
}
function bad(name, orders, payments) {
  probe(
    name,
    orders,
    payments,
    orders.map(() => "Review"),
    true,
  );
}
probe("empty", [], [], []);
probe("empty payment list", [o], [], ["Unmatched"]);
probe("unrelated", [o], [tx(q)], ["Unmatched"]);
probe("blank reference", [o], [{ ...p, order: "" }], ["Unmatched"]);
for (const fields of [
  { currency: "EUR" },
  { account: "demo-Y" },
  { amount: 1251 },
  { status: "pending" },
  { status: "refunded" },
]) {
  probe(
    "single unresolved " + JSON.stringify(fields),
    [o],
    [{ ...p, ...fields }],
    ["Review"],
  );
}
const other = { ...q, account: "demo-Y" };
probe(
  "same id allowed on separate accounts",
  [o, other],
  [p, tx(other)],
  ["Match", "Match"],
);
probe("case-sensitive order", [o], [{ ...p, order: "BOX-A" }], ["Unmatched"]);
probe("one valid", [o], [p], ["Match"]);
probe("repeated exactly", [o], [p, { ...p }, p], ["Match"]);
probe("two plus repeated", [o], [p, tx(o, "second"), p], ["Multiple"]);
probe(
  "three distinct",
  [o],
  [p, tx(o, "second"), tx(o, "third")],
  ["Multiple"],
);
bad("ambiguous repeated key", [o, { ...o }], [p]);
bad("repeated key different amount", [o, { ...o, amount: 1 }], [p]);
for (const f of [
  { amount: 1251 },
  { currency: "EUR" },
  { status: "pending" },
  { status: "refunded" },
]) {
  const c = { ...p, ...f };
  bad("conflicting ID " + JSON.stringify(f), [o], [p, c]);
  bad("conflicting reverse " + JSON.stringify(f), [o], [c, p]);
}
bad("one id claimed by two orders", [o, q], [p, tx(q)]);
for (const a of [
  0,
  -1250,
  0.5,
  NaN,
  Infinity,
  Number.MAX_SAFE_INTEGER + 1,
  "1250",
  null,
  true,
  undefined,
]) {
  bad(
    "invalid amount " + String(a),
    [{ ...o, amount: a }],
    [{ ...p, amount: a }],
  );
  bad(
    "corrupt extra amount " + String(a),
    [o],
    [p, tx(o, "bad", { amount: a })],
  );
}
for (const id of [undefined, "", "  ", null, 3]) {
  bad("invalid ID " + String(id), [o], [tx(o, "unused", { id })]);
}
for (const k of ["order", "currency", "account"]) {
  for (const a of ["", "  ", null]) {
    bad("invalid " + k + String(a), [{ ...o, [k]: a }], [{ ...p, [k]: a }]);
  }
}
for (const order of ["constructor", "__proto__", "toString", "001"]) {
  const x = { ...o, order };
  probe("literal reference " + order, [x], [tx(x, "constructor")], ["Match"]);
}
function* permutations(rows) {
  if (!rows.length) {
    yield [];
    return;
  }
  for (let i = 0; i < rows.length; i++) {
    for (const tail of permutations(rows.filter((_, j) => i !== j)))
      yield [rows[i], ...tail];
  }
}
const r = { ...o, order: "box-C" };
const wanted = { "box-A": "Match", "box-B": "Multiple", "box-C": "Unmatched" };
for (const ords of permutations([o, q, r])) {
  for (const pays of permutations([p, tx(q, "r2"), tx(q, "r3"), { ...p }])) {
    probe(
      "permuted mixed",
      ords,
      pays,
      ords.map((a) => wanted[a.order]),
    );
  }
}
console.log(
  JSON.stringify({
    checks: tests,
    passed: tests - failures,
    failures,
    invalidCasesRejectedByException: rejected,
  }),
);
if (failures) process.exitCode = 1;
