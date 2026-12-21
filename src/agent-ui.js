const $ = (id) => document.getElementById(id),
  fmt = (n) => n.toLocaleString("en-US"),
  tag = (s) =>
    '<span class="tag ' +
    s +
    '">' +
    (s === "Confirmed" ? "One receipt" : s) +
    "</span>",
  labels = { book: "Booking", email: "Email", charge: "Charge" },
  states = ["Confirmed", "Review", "Unverified", "Multiple"];
let mask = false,
  data = events,
  all = audit(events),
  index = 0,
  selected = "",
  shown = [],
  page = 0,
  active = "lab";
function save(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function timeline(r) {
  return r.rows
    .map(
      (e) =>
        '<div class="flow"><div class="row"><code>' +
        e.attempt +
        "</code><b>" +
        e.outcome +
        "</b></div><p>" +
        labels[e.action] +
        " · " +
        e.target +
        "</p>Provider ID &nbsp; <code>" +
        (e.receipt || "Unknown") +
        "</code></div>",
    )
    .join("");
}
function explain(r) {
  let unresolved = r.rows.some((e) => !e.receipt);
  return (
    '<div class="note">' +
    {
      Multiple:
        "Distinct receipts exist. Verify whether multiple actions were intended. Do not repeat automatically.",
      Unverified:
        "No receipt supplied. Check the provider before making any decision.",
      Confirmed: unresolved
        ? "One recorded ID. Another attempt has no receipt and may have completed. Review the provider history."
        : "One distinct recorded ID for this intent. Verify the target and service status.",
      Review:
        "Conflicting evidence. Resolve the identity of the action and each attempt manually.",
    }[r.status] +
    "</div>"
  );
}
function lab() {
  let m = matrix[index],
    r = audit(
      m.events.map((e) =>
        mask && e.outcome !== "ok" ? { ...e, receipt: "" } : e,
      ),
    )[0];
  $("sim").innerHTML =
    '<div class="hero"><div class="eyebrow">LangGraph 1.3.5 · Recorded local experiment · Simulated ledger</div><div class="row"><div><h2>' +
    [
      "One request, two bookings",
      "One request, one booking",
      "One booking, no reply",
    ][index === 0 ? 0 : index === 2 ? 1 : 2] +
    '</h2><p>The service reserved a seat, but the first reply timed out. Compare three recovery policies using the same fictional request.</p></div><div><div class="stat">' +
    m.effects +
    '</div>Bookings recorded</div></div><div class="actions" style="margin-top:18px">' +
    [
      [0, "Retry with new key"],
      [2, "Reuse enforced key"],
      [1, "Stop on timeout"],
    ]
      .map(
        ([i, text]) =>
          '<button data-case="' +
          i +
          '" class="' +
          (index === i ? "on" : "") +
          '">' +
          text +
          "</button>",
      )
      .join("") +
    '</div></div><div class="split"><div class="card pad"><div class="eyebrow">01 &nbsp; / &nbsp; Agent view</div><h2>' +
    (m.result ? "Reported success" : "Timed out") +
    "</h2><p>Only responses received by the workflow appear here.</p>" +
    m.events
      .map(
        (e) =>
          '<div class="flow"><b>' +
          e.attempt +
          " · " +
          e.outcome +
          "</b><code>" +
          (e.outcome === "ok" ? e.receipt : "No reply") +
          "</code></div>",
      )
      .join("") +
    "<p>Final response &nbsp; <b>" +
    (m.result || "Unknown") +
    '</b></p></div><div class="card pad"><div class="eyebrow">02 &nbsp; / &nbsp; Provider evidence</div><div class="row"><h2>' +
    r.reason +
    "</h2>" +
    tag(r.status) +
    '</div><button class="link" id="mask">' +
    (mask ? "Restore provider records" : "Hide receipts for lost replies") +
    "</button>" +
    timeline(r) +
    explain(r) +
    "</div></div>";
  $("mask").onclick = () => {
    mask = !mask;
    lab();
  };
  document.querySelectorAll("[data-case]").forEach(
    (b) =>
      (b.onclick = () => {
        index = Number(b.dataset.case);
        lab();
      }),
  );
}
function show(id) {
  active = id;
  ["lab", "queue", "compare"].forEach((v, i) => {
    $(v).className = v === id ? "active" : "";
    $(["sim", "batch", "bench"][i]).hidden = v !== id;
  });
  $("export").textContent =
    id === "lab"
      ? "↓ Export case"
      : id === "compare"
        ? "↓ Export tests"
        : "↓ Export review";
  if (id === "lab") lab();
  if (id === "queue") refresh();
}
function refresh() {
  const counts = states.map((s) => all.filter((r) => r.status === s).length);
  const gaps = all.filter(
    (r) => r.status === "Confirmed" && r.rows.some((e) => !e.receipt),
  ).length;
  $("summary").innerHTML =
    '<div class="row"><p>' +
    (data === events ? "Fictional sample" : "Imported file") +
    " · " +
    fmt(data.length) +
    " rows · " +
    fmt(all.length) +
    ' intended actions</p><button class="link" id="clear">Clear filters</button></div><div class="stats">' +
    states
      .map(
        (s, i) =>
          '<button data-status="' +
          s +
          '" class="' +
          s +
          (selected === s ? " pick" : "") +
          '"><span class="dot"></span>' +
          (s === "Confirmed" ? "One receipt" : s) +
          "<b>" +
          fmt(counts[i]) +
          "</b></button>",
      )
      .join("") +
    '</div><div class="bar">' +
    states
      .map(
        (s, i) =>
          '<div class="' + s + '" style="flex:' + counts[i] + '"></div>',
      )
      .join("") +
    "</div><p>" +
    gaps +
    " one-receipt groups also contain an attempt without a receipt. Check these manually. Counts cover the whole batch.</p>";
  $("clear").onclick = clear;
  document.querySelectorAll("[data-status]").forEach(
    (b) =>
      (b.onclick = () => {
        selected = b.dataset.status === selected ? "" : b.dataset.status;
        refresh();
      }),
  );
  const q = $("q").value.toLowerCase().trim();
  shown = all.filter(
    (r) =>
      (!selected || r.status === selected) &&
      r.rows.some(
        (e) =>
          (!$("kind").value || e.action === $("kind").value) &&
          Object.values(e).join(" ").toLowerCase().includes(q),
      ),
  );
  page = 0;
  draw();
}
function clear() {
  selected = "";
  $("kind").value = "";
  $("q").value = "";
  refresh();
}
function draw() {
  const start = page * 8;
  $("total").textContent = fmt(shown.length) + " results";
  $("list").innerHTML = shown
    .slice(start, start + 8)
    .map(
      (r, i) =>
        '<tr data-i="' +
        (i + start) +
        '"><td><button class="link"><code>' +
        r.intent +
        "</code><br><small>" +
        r.account +
        "</small></button></td><td>" +
        [...new Set(r.rows.map((e) => labels[e.action]))].join(" / ") +
        "</td><td>" +
        tag(r.status) +
        "</td><td>" +
        r.reason +
        "</td></tr>",
    )
    .join("");
  $("prev").disabled = !page;
  $("next").disabled = start + 8 >= shown.length;
  $("range").textContent = shown.length
    ? start +
      1 +
      "–" +
      Math.min(shown.length, start + 8) +
      " of " +
      fmt(shown.length)
    : "No matches";
  document
    .querySelectorAll("[data-i]")
    .forEach((t) => (t.onclick = () => focusRow(+t.dataset.i)));
  focusRow(start);
}
function focusRow(i) {
  const r = shown[i];
  document
    .querySelectorAll("[data-i]")
    .forEach((t) => (t.className = +t.dataset.i === i ? "chosen" : ""));
  $("detail").innerHTML = r
    ? '<div class="eyebrow">' +
      r.account +
      " · " +
      r.rows.length +
      " distinct rows</div><h2>" +
      r.intent +
      "</h2>" +
      explain(r) +
      timeline(r)
    : "Clear filters or try another ID.";
}
$("bench").innerHTML =
  '<div class="card pad"><div class="eyebrow">Deterministic booking tests · No model calls</div><h2>Five repeat bookings were invisible in the final response</h2><p>Across 39 constructed scenarios, the agent returned success 29 times, including five runs with two bookings. Provider receipts exposed all five. With the lost receipts removed, none was identifiable as multiple. This tests evidence availability, not failure rates.</p><p>LangGraph executes a workflow node. Tenacity retries a callable. urllib3 uses its retry policy with a local driver. All use fictional services. Stable means the provider honored the key. Ignored means it did not.</p><div class="scroll"><table><thead><tr><th>Tool</th><th>Policy</th><th>Timeout</th><th>Key</th><th>Reply</th><th>Bookings</th><th>With receipts</th></tr></thead><tbody>' +
  matrix
    .map(
      (m) =>
        "<tr><td>" +
        m.tool +
        "</td><td>" +
        m.mode +
        "</td><td>" +
        {
          after_commit: "After write",
          before_commit: "Before write",
          no_fault: "None",
        }[m.fault] +
        "</td><td>" +
        m.key +
        "</td><td>" +
        (m.result || "No reply") +
        "</td><td>" +
        m.effects +
        "</td><td>" +
        tag(m.status) +
        "</td></tr>",
    )
    .join("") +
  "</tbody></table></div></div>";
for (const id of ["lab", "queue", "compare"]) $(id).onclick = () => show(id);
$("export").onclick = () =>
  save(
    "audit-" + active,
    active === "lab"
      ? { groundTruth: matrix[index], maskLostReplies: mask }
      : active === "compare"
        ? matrix
        : shown,
  );
$("kind").onchange = refresh;
$("q").oninput = refresh;
$("prev").onclick = () => {
  page--;
  draw();
};
$("next").onclick = () => {
  page++;
  draw();
};
$("sample").onclick = () => save("fictional-events", events);
$("reset").onclick = () => {
  data = events;
  all = audit(data);
  index = 0;
  mask = false;
  $("queue").textContent = "Audit 1,000 intents";
  clear();
  show("lab");
};
$("load").onclick = () => {
  $("msg").textContent = "";
  $("modal").showModal();
};
$("close").onclick = () => $("modal").close();
$("go").onclick = async () => {
  try {
    const f = $("file").files[0];
    if (!f || f.size > 6000000) throw Error("Choose a JSON file under 6 MB.");
    let d = JSON.parse(await f.text());
    let out = audit(d);
    if (!out.length) throw Error("File contains no events.");
    all = out;
    data = d;
    $("modal").close();
    $("queue").textContent = "Audit " + fmt(all.length) + " intents";
    clear();
    show("queue");
  } catch (e) {
    $("msg").textContent =
      e instanceof SyntaxError
        ? "Invalid JSON. Use the example layout."
        : e.message;
  }
};
show("lab");
