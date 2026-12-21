const assert = require("node:assert/strict");
const fs = require("node:fs");
const { audit } = require("./src/agent.cjs");
const { check } = require("./src/core.cjs");
const { matrix, metrics, pages } = require("./build.cjs");
const events = require("./fixtures/events.json");
const { orders, payments } = require("./fixtures/data.json");
assert.equal(orders.length, 1000);
assert.deepEqual(
  check(orders, payments).map((x) => x.status),
  require("./fixtures/orders.json"),
);
for (const rows of [events, [...events].reverse()]) {
  const results = audit(rows);
  assert.equal(results.length, 1000);
  assert.deepEqual(
    Object.fromEntries(results.map((r) => [r.intent, r.status])),
    require("./fixtures/intents.json"),
  );
}
assert.equal(matrix.length, 39);
for (const m of matrix)
  assert.equal(m.status, ["Unverified", "Confirmed", "Multiple"][m.effects]);
assert.equal(matrix.filter((m) => m.effects === 2).length, 5);
assert.equal(matrix.filter((m) => m.visible === "Multiple").length, 0);
assert.equal(matrix.filter((m) => m.result).length, 29);
const example = require("./examples/booking.json");
assert.equal(audit(example)[0].status, "Multiple");
assert.equal(
  audit([{ ...example[0], receipt: "" }, example[1]])[0].status,
  "Confirmed",
);
// Read only the known, simple CSV fixtures.
function sample(name) {
  const [header, ...rows] = fs
    .readFileSync(__dirname + "/examples/" + name + ".csv", "utf8")
    .trim()
    .split(/\r?\n/);
  return rows.map((row) =>
    Object.fromEntries(
      row
        .split(",")
        .map((v, i) => [header.split(",")[i], i === 1 ? Number(v) : v]),
    ),
  );
}
const result = check(sample("orders"), sample("payments"));
assert.deepEqual(
  result.map((x) => x.status),
  ["Match", "Multiple", "Review"],
);
assert.equal(result[2].reason, "Account mismatch");
for (const [name, html] of Object.entries(pages())) {
  assert.equal(
    fs.readFileSync(__dirname + "/" + name, "utf8") === html,
    true,
    "Rebuild " + name,
  );
  new (require("node:vm").Script)(
    html.split("<script>")[1].split("</script>")[0],
  );
  assert.doesNotMatch(html, /https?:\/\/|@[A-Z]+@/);
}
console.log(
  "1000 orders, 1000 intents, 39 recorded scenarios, examples and page builds passed",
  metrics,
);
require("./tests/payment.cjs");
require("./tests/agent.cjs");

assert.deepEqual(
  metrics.map((m) => [m.total, m.missed, m.extra]),
  [
    [180, 150, 30],
    [330, 0, 30],
    [300, 0, 0],
    [300, 0, 0],
  ],
);
require("./tests/workspace.cjs");
