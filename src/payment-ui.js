const $ = (id) => document.getElementById(id),
  fmt = (n) => n.toLocaleString("en-US"),
  countLabel = (n, unit) => fmt(n) + " " + unit + (n === 1 ? "" : "s"),
  money = (r) =>
    r.currency +
    " " +
    (r.amount / 100).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
let data, all, orphan, page, mode, selected, shown;
const states = ["Match", "Review", "Unmatched", "Multiple"];
function batch(d) {
  data = d;
  all = check(d.orders, d.payments);
  orphan = unlinked(d.orders, d.payments);
  $("meta").textContent =
    (d === fixture ? "Fictional demo" : "Imported sample") +
    "  /  " +
    countLabel(all.length, "order") +
    "  /  " +
    countLabel(d.payments.length, "payment row");
  view("tab");
}
function view(id) {
  mode = id;
  for (const name of ["tab", "lost", "compare"])
    $(name).className = name === id ? "active" : "";
  $("lost").textContent = "Unlinked payments (" + orphan.length + ")";
  $("filter").hidden = id === "lost";
  $("filter").value = "Exceptions";
  $("search").value = "";
  $("grid").style.display = id === "compare" ? "none" : "";
  $("summary").hidden = id !== "tab";
  $("bench").hidden = id !== "compare";
  $("export").disabled = id === "compare";
  const nums = states.map((s) => all.filter((r) => r.status === s).length);
  const flagged = all.length - nums[0];
  $("summary").innerHTML =
    '<div class="stats">' +
    states
      .map(
        (s, i) =>
          '<button class="' +
          s +
          '" data-filter="' +
          s +
          '"><span class="dot"></span>' +
          ["Matched", "Needs review", "Unmatched", "Multiple paid IDs"][i] +
          "<b>" +
          fmt(nums[i]) +
          "</b></button>",
      )
      .join("") +
    '</div><div class="bar">' +
    states
      .map(
        (s, i) => '<div class="' + s + '" style="flex:' + nums[i] + '"></div>',
      )
      .join("") +
    '</div><div class="light">' +
    countLabel(flagged, "order") +
    (flagged === 1 ? " needs attention. " : " need attention. ") +
    countLabel(orphan.length, "payment row") +
    " could not be linked to an order. An unmatched order may still have been paid. Account conflicts go to Review even if multiple IDs exist.</div>";
  document.querySelectorAll("[data-filter]").forEach(
    (b) =>
      (b.onclick = () => {
        $("filter").value = b.dataset.filter;
        refresh();
      }),
  );
  refresh();
}
function refresh() {
  let filter = $("filter").value,
    term = $("search").value.toLowerCase().trim();
  shown = (mode === "lost" ? orphan : all).filter(
    (r) =>
      (mode === "lost" ||
        filter === "All" ||
        (filter === "Exceptions"
          ? r.status !== "Match"
          : r.status === filter)) &&
      [r.order, r.reason, ...r.raw.map((p) => p.id)]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
  page = 0;
  draw();
}
function emptyMessage(lost) {
  if ($("search").value.trim()) return "No results. Try a different search.";
  if (lost) return "No unlinked payments.";
  if (!all.length) return "No orders in this sample.";
  if ($("filter").value !== "Exceptions") return "No orders match this filter.";
  return orphan.length
    ? "No order exceptions. Check Unlinked payments."
    : "No order exceptions. Select All to see matched orders.";
}
function draw() {
  const lost = mode === "lost",
    start = page * 8;
  $("head").innerHTML =
    "<tr><th>" +
    (lost ? "Payment" : "Order") +
    "</th><th>Amount</th><th>Status</th><th>Reason</th></tr>";
  $("label").textContent = countLabel(shown.length, lost ? "row" : "order");
  $("body").innerHTML = shown
    .slice(start, start + 8)
    .map(
      (r, i) =>
        '<tr data-i="' +
        (start + i) +
        '"><td><button class="link"><code>' +
        (lost ? r.id : r.order) +
        "</code></button></td><td>" +
        money(r) +
        '</td><td><span class="tag ' +
        r.status +
        '">' +
        r.status +
        "</span></td><td>" +
        r.reason +
        "</td></tr>",
    )
    .join("");
  $("pages").textContent = shown.length
    ? start +
      1 +
      "–" +
      Math.min(start + 8, shown.length) +
      " of " +
      fmt(shown.length)
    : emptyMessage(lost);
  $("prev").disabled = !page;
  $("next").disabled = start + 8 >= shown.length;
  document
    .querySelectorAll("tr[data-i]")
    .forEach((el) => (el.onclick = () => detail(+el.dataset.i)));
  detail(start);
}
function detail(i) {
  let r = shown[i],
    lost = mode === "lost";
  document
    .querySelectorAll("tr[data-i]")
    .forEach((el) => (el.className = +el.dataset.i === i ? "chosen" : ""));
  if (!r) {
    $("detail").textContent = "No row selected.";
    return;
  }
  let tips = {
    Review:
      "Check the provider record and the export scope. Resolve inconsistencies manually.",
    Match:
      "One distinct paid ID matches this order in the supplied rows. This does not confirm settlement.",
    Unmatched:
      "Check missing references, late payments and the export window. No match does not prove nonpayment.",
    Multiple:
      "Verify whether these are separate captures or split payments. Multiple IDs alone do not prove an overcharge.",
  };
  $("detail").innerHTML =
    '<div class="eyebrow">' +
    (lost ? "Payment" : "Order") +
    " · row " +
    r.line +
    '</div><div class="row"><h2>' +
    (lost ? r.id : r.order) +
    '</h2><span class="tag ' +
    r.status +
    '">' +
    r.status +
    "</span></div><p>" +
    r.account +
    " · " +
    money(r) +
    '</p><hr style="border:0;border-top:1px solid #dae4e9"><p class="eyebrow">' +
    r.reason +
    "</p>" +
    r.raw
      .map(
        (p) =>
          '<div class="receipt"><div class="row"><code>' +
          p.id +
          "</code><b>" +
          p.status +
          "</b></div>" +
          money(p) +
          " · " +
          p.account +
          "<br><small>Payment row " +
          p.row +
          " · " +
          (p.order || "No reference") +
          "</small></div>",
      )
      .join("") +
    '<div class="note">' +
    (lost
      ? "Find the source order using provider records. Do not assign by amount alone."
      : tips[r.status]) +
    "</div>";
}
$("bench").innerHTML =
  '<section class="card pad"><div class="eyebrow">Fixed fictional benchmark · 1,000 orders</div><h2>What each method flagged</h2><p>These results always refer to the demo batch. The answer key marks 300 orders for review.</p><br><div class="scroll"><table><thead><tr><th>Method</th><th>Flagged</th><th>Missed</th><th>Extra flags</th></tr></thead><tbody>' +
  metrics
    .map(
      (m) =>
        "<tr><td>" +
        m.name +
        "</td><td>" +
        m.total +
        "</td><td>" +
        m.missed +
        "</td><td>" +
        m.extra +
        "</td></tr>",
    )
    .join("") +
  '</tbody></table></div><p class="note">The careful spreadsheet caught every intended exception. It also flagged 30 duplicate export rows. Removing exact row copies resolves those flags. A spreadsheet can do this too.</p><br><p>Basic counts payment rows per order. Careful also checks amount, currency, account, order uniqueness and paid status. The app groups identical records by account and payment ID. No real loss, time savings or general accuracy was measured.</p></section>';
for (const id of ["tab", "lost", "compare"]) $(id).onclick = () => view(id);
$("prev").onclick = () => {
  page--;
  draw();
};
$("next").onclick = () => {
  page++;
  draw();
};
$("filter").onchange = refresh;
$("search").oninput = refresh;
$("reset").onclick = () => batch(fixture);
$("load").onclick = () => {
  $("msg").textContent = "";
  $("modal").showModal();
};
$("close").onclick = () => $("modal").close();
function save(file, keys, records) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          keys.join(","),
          ...records.map((r) => keys.map((k) => r[k]).join(",")),
        ].join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = file + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
$("samples").onclick = () => save("orders", cols, fixture.orders);
$("receipts").onclick = () => save("payments", pc, fixture.payments);
$("export").onclick = () =>
  mode === "lost"
    ? save(
        "unlinked",
        pc.concat("row"),
        orphan.map((x) => x.raw[0]),
      )
    : save(
        "exceptions",
        cols.concat("line", "status", "reason", "payment_rows"),
        all
          .filter((r) => r.status !== "Match")
          .map((r) => ({
            ...r,
            payment_rows: r.raw.map((p) => p.row).join("|"),
          })),
      );
async function read(id) {
  const f = $(id).files[0];
  if (!f || f.size > 5000000)
    throw Error("Choose both CSV files under 5 MB each.");
  return parseCSV(await f.text(), id);
}
$("run").onclick = async () => {
  try {
    const orders = await read("orders"),
      payments = await read("payments");
    batch({ orders, payments });
    $("modal").close();
  } catch (e) {
    $("msg").textContent = e.message;
  }
};
batch(fixture);
