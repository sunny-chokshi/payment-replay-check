function check(orders, payments) {
  const identity = (p) => JSON.stringify([p.account, p.id]);
  const count = new Map(),
    ids = new Map(),
    ref = new Map();
  const key = (x) =>
    typeof x === "string" && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,99}$/.test(x);
  const valid = (x) =>
    key(x.order) &&
    key(x.account) &&
    Number.isSafeInteger(x.amount) &&
    x.amount > 0 &&
    typeof x.currency === "string" &&
    /^[A-Z]{3}$/.test(x.currency);
  orders.forEach((o) => count.set(o.order, (count.get(o.order) || 0) + 1));
  payments.forEach((p, i) => {
    const sig = JSON.stringify([
      p.order,
      p.account,
      p.amount,
      p.currency,
      p.status,
    ]);
    if (!ids.has(identity(p))) ids.set(identity(p), new Set());
    ids.get(identity(p)).add(sig);
    if (!ref.has(p.order)) ref.set(p.order, []);
    ref.get(p.order).push({ ...p, row: i + 2 });
  });
  return orders.map((o, i) => {
    const raw = ref.get(o.order) || [],
      rows = [...new Map(raw.map((r) => [identity(r), r])).values()];
    const result = (status, reason) => ({
      ...o,
      line: i + 2,
      status,
      reason,
      raw,
    });
    if (!valid(o) || count.get(o.order) > 1)
      return result("Review", "Invalid or repeated order");
    if (!rows.length) return result("Unmatched", "No linked payment");
    if (
      raw.some((p) => !valid(p) || !key(p.id) || ids.get(identity(p)).size > 1)
    )
      return result("Review", "Conflicting payment data");
    if (rows.some((p) => p.account !== o.account))
      return result("Review", "Account mismatch");
    if (rows.filter((p) => p.status === "paid").length > 1)
      return result("Multiple", "Multiple paid IDs");
    if (rows.length !== 1) return result("Review", "Mixed payment records");
    const p = rows[0];
    if (p.status !== "paid")
      return result(
        "Review",
        p.status === "pending"
          ? "Payment pending"
          : p.status === "refunded"
            ? "Payment refunded"
            : "Unconfirmed status",
      );
    if (p.currency !== o.currency) return result("Review", "Currency mismatch");
    if (p.amount !== o.amount) return result("Review", "Amount mismatch");
    return result(
      "Match",
      raw.length > 1 ? "Repeated export row" : "One paid ID",
    );
  });
}

const cols = ["order", "amount", "currency", "account"],
  pc = cols.concat("id", "status");

function unlinked(orders, payments) {
  const keys = new Set(orders.map((x) => x.order));
  return payments
    .map((p, i) => ({
      ...p,
      line: i + 2,
      status: "Review",
      reason: p.order ? "Unknown order" : "Missing order ID",
      raw: [{ ...p, row: i + 2 }],
    }))
    .filter((p) => !keys.has(p.order));
}

function parseCSV(text, id) {
  const keys = id === "orders" ? cols : pc;
  const seen = new Set();
  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/[\r\n]+$/, "")
    .split(/\r?\n/);
  const parts = (l) => l.split(",").map((x) => x.replace(/^"([^"]*)"$/, "$1"));
  if (
    parts(lines.shift()).join(",") !== keys.join(",") ||
    !lines.length ||
    lines.length > 10000
  )
    throw Error(
      "Check " +
        id +
        " headings and row count (1–10,000). Use the sample layout.",
    );
  return lines.map((l, i) => {
    const v = parts(l),
      r = Object.fromEntries(keys.map((k, j) => [k, v[j]]));
    const valid = (x) => !!x && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,69}$/.test(x);
    if (
      v.length !== keys.length ||
      !(valid(r.order) || (id === "payments" && r.order === "")) ||
      !valid(r.account) ||
      !["USD", "EUR"].includes(r.currency) ||
      !/^[1-9]\d{0,11}$/.test(r.amount) ||
      (id === "payments" &&
        (!valid(r.id) || !["paid", "pending", "refunded"].includes(r.status)))
    )
      throw Error(
        "Invalid " + id + " row " + (i + 2) + ". Check the sample format.",
      );
    if (id === "orders") {
      if (seen.has(r.order))
        throw Error("Repeated order reference. Resolve before importing.");
      seen.add(r.order);
    }
    r.amount = Number(r.amount);
    return r;
  });
}
if (typeof module !== "undefined") module.exports = { check, unlinked, parseCSV };
