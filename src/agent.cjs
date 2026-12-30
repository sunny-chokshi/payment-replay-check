function audit(events) {
  const groups = new Map(),
    owners = new Map();
  const fields = [
    "account",
    "intent",
    "action",
    "target",
    "attempt",
    "outcome",
    "receipt",
  ];
  if (!Array.isArray(events) || events.length > 20000)
    throw Error("Use up to 20,000 event rows.");
  for (const [i, e] of events.entries()) {
    if (
      !e ||
      Object.keys(e).length !== 7 ||
      fields.some(
        (k) =>
          typeof e[k] !== "string" ||
          (!(k === "receipt" && e[k] === "") &&
            !/^[a-zA-Z0-9_][a-zA-Z0-9_.:|/-]{0,79}$/.test(e[k])),
      ) ||
      !["charge", "book", "email"].includes(e.action) ||
      !["ok", "error", "timeout"].includes(e.outcome)
    )
      throw Error("Check the fields and fictional IDs in row " + (i + 1));
    const group = JSON.stringify([e.account, e.intent]);
    if (!groups.has(group)) groups.set(group, new Map());
    groups.get(group).set(JSON.stringify(fields.map((k) => e[k])), e);
    if (e.receipt) {
      const k = JSON.stringify([e.account, e.receipt]);
      if (!owners.has(k)) owners.set(k, new Set());
      owners.get(k).add(group);
    }
  }
  return [...groups.values()].map((m) => {
    const rows = [...m.values()],
      { intent, account, action, target } = rows[0];
    const receipts = [...new Set(rows.map((e) => e.receipt).filter(Boolean))];
    const reasons = [];
    if (rows.some((e) => e.action !== action || e.target !== target))
      reasons.push("Changed action or target");
    if (new Set(rows.map((e) => e.attempt)).size !== rows.length)
      reasons.push("Conflicting attempt");
    if (
      receipts.some((id) => owners.get(JSON.stringify([account, id])).size > 1)
    )
      reasons.push("Shared receipt");
    const status = reasons.length
      ? "Review"
      : receipts.length > 1
        ? "Multiple"
        : receipts.length
          ? "Confirmed"
          : "Unverified";
    if (receipts.length > 1) reasons.push("Distinct receipts");
    if (!reasons.length)
      reasons.push(
        receipts.length
          ? rows.some((e) => e.outcome !== "ok" && e.receipt)
            ? "Receipt despite error"
            : "Single receipt"
          : "No receipt",
      );
    return {
      intent,
      account,
      action,
      target,
      rows,
      receipts,
      status,
      reason: reasons.join(" / "),
    };
  });
}

function incomplete(r) {
  return r.status === "Confirmed" && r.rows.some(e => !e.receipt);
}
if (typeof module !== "undefined") module.exports = { audit, incomplete };
