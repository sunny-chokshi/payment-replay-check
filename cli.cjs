#!/usr/bin/env node
const fs = require("node:fs");
const { audit, incomplete } = require("./src/agent.cjs");
const { check, parseCSV, unlinked } = require("./src/core.cjs");

const help = `Payment Replay Check • synthetic records only
  node cli.cjs agent <events.json>
  node cli.cjs payments <orders.csv> <payments.csv>
Replace one path with - for standard input. Output is JSON counts only.
Exit 0 = no flags, 1 = inspect findings, 2 = usage or input error.`;

async function read(path, limit) {
  const chunks = [];
  let size = 0;
  try {
    const input = path === "-" ? process.stdin : fs.createReadStream(path);
    for await (const chunk of input) {
      size += chunk.length;
      if (size > limit) break;
      chunks.push(chunk);
    }
  } catch {
    throw Error("Cannot read input. Check the file path and permissions.");
  }
  if (size > limit) throw Error("Input exceeds " + limit + " bytes.");
  return Buffer.concat(chunks).toString("utf8").replace(/^\uFEFF/, "");
}

async function run(args) {
  if (args.length === 1 && ["-h", "--help"].includes(args[0])) {
    console.log(help);
    return;
  }
  const [mode, file, second] = args;
  let rows, clean;
  const counts = {};
  if (mode === "agent" && args.length === 2) {
    const text = await read(file, 6000000);
    let events;
    try {
      events = JSON.parse(text);
    } catch {
      throw Error("Invalid JSON. Use an array of fictional events.");
    }
    rows = audit(events);
    if (!rows.length) throw Error("File contains no events.");
    clean = "OneID";
    for (const group of rows) {
      const status = incomplete(group) ? "Partial" :
        group.status === "Confirmed" ? clean : group.status;
      counts[status] = (counts[status] || 0) + 1;
    }
  } else if (mode === "payments" && args.length === 3 &&
             !(file === "-" && second === "-")) {
    const orders = parseCSV(await read(file, 5000000), "orders");
    const payments = parseCSV(await read(second, 5000000), "payments");
    rows = check(orders, payments);
    clean = "Match";
    for (const { status } of rows) counts[status] = (counts[status] || 0) + 1;
    counts.Unlinked = unlinked(orders, payments).length;
  } else {
    throw Error(help);
  }
  const flagged = rows.length - (counts[clean] || 0) + (counts.Unlinked || 0);
  console.log(JSON.stringify({ mode, groups: rows.length, flagged, counts }));
  process.exitCode = flagged ? 1 : 0;
}

run(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 2;
});
