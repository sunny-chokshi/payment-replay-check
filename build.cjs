const fs = require("node:fs");
const { check } = require("./src/core.cjs");
const { audit } = require("./src/agent.cjs");
const events = require("./fixtures/events.json");
const orders = require("./fixtures/data.json");
// Spreadsheet-style rules, calculated only for the supplied flat demo.
const sheet = orders.orders.map((o) => {
  const linked = orders.payments.filter((p) => p.order === o.order);
  const unique = [
    ...new Map(linked.map((p) => [JSON.stringify(p), p])).values(),
  ];
  const careful = (rows) =>
    rows.length !== 1 ||
    rows[0].status !== "paid" ||
    ["amount", "currency", "account"].some((k) => rows[0][k] !== o[k]) ||
    orders.orders.filter((x) => x.order === o.order).length !== 1;
  return {
    basic: linked.length !== 1,
    careful: careful(linked),
    dedup: careful(unique),
  };
});
const expected = require("./fixtures/orders.json");
const hidden = (events) =>
  events.map((e) => (e.outcome === "ok" ? e : { ...e, receipt: "" }));
const matrix = require("./fixtures/matrix.json").map((row) => ({
  ...row,
  status: audit(row.events)[0].status,
  visible: audit(hidden(row.events))[0].status,
}));
const outcomes = check(orders.orders, orders.payments);
const metrics = [
  "Basic spreadsheet",
  "Careful spreadsheet",
  "Careful + remove identical rows",
  "Payment Replay Check",
].map((name, k) => {
  const flags = outcomes.map(
    (r, i) =>
      [sheet[i].basic, sheet[i].careful, sheet[i].dedup, r.status !== "Match"][
        k
      ],
  );
  return {
    name,
    total: flags.filter(Boolean).length,
    missed: flags.filter((v, i) => !v && expected[i] !== "Match").length,
    extra: flags.filter((v, i) => v && expected[i] === "Match").length,
  };
});
function render(mode, replacements) {
  const read = (file) => fs.readFileSync(__dirname + "/src/" + file, "utf8");
  const values = { ...replacements, UI: read(mode + "-ui.js") };
  return read(mode + ".html").replace(/@([A-Z]+)@/g, (_, key) => {
    if (!(key in values)) throw Error("Missing " + key);
    const value = values[key];
    return typeof value === "string"
      ? value
      : JSON.stringify(value).replaceAll("<", "\\u003c");
  });
}
function pages() {
  return {
    "index.html": render("agent", {
      CODE: fs.readFileSync(__dirname + "/src/agent.cjs", "utf8"),
      DATA: { events, matrix },
    }),
    "payment.html": render("payment", {
      CORE: fs.readFileSync(__dirname + "/src/core.cjs", "utf8"),
      DATA: orders,
      METRICS: metrics,
    }),
  };
}
if (require.main === module)
  for (const [name, html] of Object.entries(pages()))
    fs.writeFileSync(__dirname + "/" + name, html);
module.exports = { matrix, metrics, pages };
