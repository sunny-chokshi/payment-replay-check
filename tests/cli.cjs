const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const [first, last] = require("../examples/booking.json");
const csv = fs.readFileSync(path.join(root,"examples/payments.csv"),"utf8").trim().split("\n");
const orders = "examples/orders.csv";
let calls = 0;
function run(code, args, input = "") {
  const result = spawnSync(process.execPath, ["cli.cjs", ...args], {
    cwd: root, input, encoding: "utf8", timeout: 15000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, code, result.stderr || result.stdout);
  calls++;
  if (code === 2) {
    assert.equal(result.stdout, "");
    assert.ok(result.stderr.trim());
    assert.doesNotMatch(result.stderr, /private-value/);
    return;
  }
  assert.equal(result.stderr, "");
  assert.doesNotMatch(result.stdout, /seat-|book-1|sandbox|order-1/);
  return args[0] === "--help" ? result.stdout : JSON.parse(result.stdout);
}
assert.match(run(0, ["--help"]), /synthetic/);
assert.equal(run(0, ["agent", "examples/single-booking.json"]).flagged, 0);
const agent = (code, rows) => run(code, ["agent", "-"], JSON.stringify(rows));
assert.deepEqual(run(1, ["agent", "examples/booking.json"]), {
  mode: "agent", groups: 1, flagged: 1, counts: { Multiple: 1 }
});
assert.deepEqual(agent(0,[last,last]).counts, { OneID: 1 });
assert.deepEqual(agent(1,[{...first,receipt:""},last]).counts, { Partial: 1 });
assert.deepEqual(agent(1,[{...first,receipt:""}]).counts, { Unverified: 1 });
assert.deepEqual(agent(1,[first,{...last,target:"slot-10"}]).counts, { Review: 1 });
assert.deepEqual(run(1, ["payments",orders,"examples/payments.csv"]), {
  mode:"payments", groups:3, flagged:2, counts:{ Match:1, Multiple:1, Review:1, Unlinked:0 }
});
const good = [csv[0],csv[1],csv[2],csv[3],csv[5]].join("\r\n");
const pay = (code, text) => run(code, ["payments",orders,"-"], text);
assert.equal(pay(0,"\uFEFF"+good).counts.Match,3);
assert.equal(pay(1,good+"\n,1250,USD,shop,p9,paid").flagged,1);
assert.equal(pay(1,good+"\nunknown,1250,USD,shop,p9,paid").counts.Unlinked,1);
assert.equal(pay(1,csv.slice(0,2).join("\n")).counts.Unmatched,2);
run(2, []);
run(2, ["agent","no-such-private-value.json"]);
run(2, ["agent","-"], '{"private-value":');
run(2, ["agent","-"], " ".repeat(6000001));
agent(2, []);
agent(2, [{...first,outcome:"unknown"}]);
pay(2, good.replace("1250","0"));
pay(2, " ".repeat(5000001));
run(2, ["payments","-","-"]);
run(2, ["payments","-","examples/payments.csv"],
  "order,amount,currency,account\na,10,USD,shop\na,10,USD,shop");
console.log(calls + " CLI cases passed");
