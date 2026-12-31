/* Pearl Dreams Console AI Assistant
   Add AFTER the other scripts:  <script src="pd-ai.js"></script>
   Works with no API key (rule-based checks, maths, history, booking warnings).
   Optional real AI: set window.PD_AI_ENDPOINT = "https://your-worker.workers.dev/ai" before this script. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => "$" + (Number(n) || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
  let history = [];
  let invoices = [];

  // ---------- UI: replaces the broken iframe ----------
  function buildUI() {
    const page = $("page-globalai");
    if (!page || page.dataset.ready) return;
    page.dataset.ready = "1";
    page.innerHTML = `
      <header class="top"><div><h1>Global AI</h1><p class="ad-sub">Checks bookings, invoices and maths. Remembers history and warns on new bookings.</p></div>
        <button class="btn btn-primary" onclick="pdAI.audit()">Run full check</button></header>
      <div class="card" style="margin-bottom:16px;"><div class="card-header"><h3>Findings</h3></div>
        <div class="card-body" id="pdai-findings"><div class="empty-state">Press “Run full check”.</div></div></div>
      <div class="card"><div class="card-header"><h3>Ask the assistant</h3>
        <button class="btn btn-outline btn-sm" onclick="pdAI.clearHistory()">Clear history</button></div>
        <div class="card-body">
          <div id="pdai-chat" style="max-height:340px;overflow-y:auto;margin-bottom:12px;"></div>
          <div style="display:flex;gap:8px;"><input id="pdai-input" placeholder="e.g. 3 x 1500 - 200 + 5%   |   who owes money   |   departures this month   |   check invoices">
          <button class="btn btn-primary" onclick="pdAI.ask()">Send</button></div>
        </div></div>`;
    $("pdai-input").addEventListener("keydown", e => { if (e.key === "Enter") pdAI.ask(); });
  }

  // ---------- history (Firestore: aiHistory) ----------
  async function loadHistory() {
    try {
      const s = await db.collection("aiHistory").orderBy("t").limit(60).get();
      history = s.docs.map(d => d.data());
    } catch (e) { history = history || []; }
    drawChat();
  }
  async function remember(role, text) {
    const row = { role, text: String(text).slice(0, 4000), t: Date.now() };
    history.push(row); drawChat();
    try { await db.collection("aiHistory").add(row); } catch (e) { /* needs rule: aiHistory admin-only */ }
  }
  function drawChat() {
    const c = $("pdai-chat"); if (!c) return;
    c.innerHTML = history.map(m => `<div style="margin:6px 0;${m.role === "user" ? "text-align:right;" : ""}">
      <span style="display:inline-block;max-width:90%;padding:8px 12px;border-radius:10px;white-space:pre-wrap;text-align:left;background:${m.role === "user" ? "var(--green-light)" : "#f3f4f6"};">${esc(m.text)}</span></div>`).join("");
    c.scrollTop = c.scrollHeight;
  }

  // ---------- checks ----------
  function bookingIssues(b) {
    const out = [], paid = calcPaid(b), tot = Number(b.total) || 0, d = daysUntil(b.travelDate);
    if (tot <= 0) out.push(["error", "Total package amount is zero or missing"]);
    if (paid > tot && tot > 0) out.push(["error", `Overpaid: received ${money(paid)} but total is ${money(tot)}`]);
    if (!b.passport) out.push(["warn", "Passport/ID missing"]);
    if (!b.whatsapp && !b.email) out.push(["warn", "No WhatsApp or email, client cannot be alerted"]);
    if (!b.guideId) out.push(["warn", "No tour guide assigned"]);
    if (!b.itinerary) out.push(["info", "No itinerary attached"]);
    if (!b.waypoints) out.push(["info", "No Google Maps route"]);
    if (b.whatsapp && !/^\+?\d{9,15}$/.test(String(b.whatsapp).replace(/[\s-]/g, ""))) out.push(["warn", "WhatsApp number looks wrong: " + b.whatsapp]);
    if (b.email && !/^\S+@\S+\.\S+$/.test(b.email)) out.push(["warn", "Email looks invalid: " + b.email]);
    if (!b.completed && isFinite(d)) {
      if (d < 0) out.push(["warn", `Travel date passed ${-d} day(s) ago but trip is not marked completed`]);
      else if (d <= 14 && calcRemaining(b) > 0) out.push(["error", `Departs in ${d} day(s) with ${money(calcRemaining(b))} unpaid`]);
      else if (d <= 30 && calcRemaining(b) > 0) out.push(["warn", `Departs in ${d} day(s), balance ${money(calcRemaining(b))}`]);
    }
    return out;
  }
  function invoiceIssues(v) {
    const out = [], items = v.items || [], t = v.totals || {};
    const sub = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
    const total = sub - (t.discount || 0) + (t.tax || 0);
    if (Math.abs(sub - (t.subtotal || 0)) > 0.01 || Math.abs(total - (t.total || 0)) > 0.01) out.push(["error", `Stored totals wrong. Correct total is ${total.toFixed(2)}, saved ${Number(t.total || 0).toFixed(2)}`]);
    const paid = t.paid || 0, st = v.paymentStatus;
    if (paid >= total && total > 0 && st !== "Paid") out.push(["warn", "Fully paid but status is " + st]);
    if (paid > 0 && paid < total && st === "Unpaid") out.push(["warn", "Part paid but status is Unpaid"]);
    if (paid <= 0 && st === "Paid") out.push(["error", "Status is Paid but amount paid is 0"]);
    if (v.dueDate && v.issueDate && v.dueDate < v.issueDate) out.push(["warn", "Due date is before issue date"]);
    if (!items.length) out.push(["warn", "Invoice has no line items"]);
    if (!v.clientName) out.push(["warn", "Invoice has no client name"]);
    return out;
  }
  async function audit() {
    buildUI();
    const f = $("pdai-findings"); f.innerHTML = '<div class="empty-state">Checking…</div>';
    try { const s = await db.collection("invoices").get(); invoices = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { invoices = []; }
    const rows = [];
    const seen = {};
    bookings.forEach(b => {
      const p = (b.passport || "").trim().toLowerCase();
      if (p) { if (seen[p]) rows.push(["warn", "Booking: " + b.name, "Same passport used by " + seen[p]]); else seen[p] = b.name; }
      bookingIssues(b).forEach(i => rows.push([i[0], "Booking: " + b.name, i[1]]));
    });
    const nos = {};
    invoices.forEach(v => {
      if (nos[v.invNo]) rows.push(["error", "Invoice " + v.invNo, "Duplicate invoice number"]); nos[v.invNo] = 1;
      invoiceIssues(v).forEach(i => rows.push([i[0], "Invoice: " + (v.invNo || v.id), i[1]]));
    });
    const order = { error: 0, warn: 1, info: 2 }, col = { error: "#c0392b", warn: "#b5a574", info: "#5a6a60" };
    rows.sort((a, b) => order[a[0]] - order[b[0]]);
    f.innerHTML = rows.length ? rows.map(r => `<div style="padding:8px 0;border-bottom:1px solid var(--border);">
      <span class="badge" style="background:${col[r[0]]};color:#fff;">${r[0].toUpperCase()}</span> <strong>${esc(r[1])}</strong><div style="font-size:0.88rem;margin-top:2px;">${esc(r[2])}</div></div>`).join("")
      : '<div class="empty-state">No problems found. Everything checks out.</div>';
    const errs = rows.filter(r => r[0] === "error").length;
    remember("assistant", `Full check: ${bookings.length} bookings, ${invoices.length} invoices, ${errs} errors, ${rows.length - errs} other notes.`);
  }

  // ---------- safe calculator ----------
  function calc(expr) {
    let e = expr.toLowerCase().replace(/,/g, "").replace(/x/g, "*").replace(/÷/g, "/");
    e = e.replace(/(\d+(?:\.\d+)?)\s*([+\-])\s*(\d+(?:\.\d+)?)\s*%/g, (m, a, op, p) => `${a}${op}(${a}*${p}/100)`);
    e = e.replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/g, "($1/100*$2)");
    if (!/^[\d+\-*/().\s]+$/.test(e)) return null;
    try { const v = Function('"use strict";return (' + e + ")")(); return isFinite(v) ? Math.round(v * 100) / 100 : null; } catch (x) { return null; }
  }

  // ---------- chat ----------
  async function answer(q) {
    const l = q.toLowerCase();
    const c = calc(q); if (c !== null) return q + " = " + c.toLocaleString("en-US");
    if (/owe|outstanding|balance|unpaid/.test(l)) {
      const r = bookings.filter(b => !b.completed && calcRemaining(b) > 0).sort((a, b) => calcRemaining(b) - calcRemaining(a));
      return r.length ? r.map(b => `${b.name}: ${money(calcRemaining(b))} (travels ${formatDate(b.travelDate)})`).join("\n") + `\n\nTotal outstanding: ${money(r.reduce((s, b) => s + calcRemaining(b), 0))}` : "No outstanding balances.";
    }
    if (/depart|upcoming|this month|next 30|travel/.test(l)) {
      const r = bookings.filter(b => !b.completed && daysUntil(b.travelDate) >= 0 && daysUntil(b.travelDate) <= 30).sort((a, b) => daysUntil(a.travelDate) - daysUntil(b.travelDate));
      return r.length ? r.map(b => `${b.name}: in ${daysUntil(b.travelDate)} day(s), ${b.destinations || "no destination"}`).join("\n") : "No departures in the next 30 days.";
    }
    if (/check|problem|mistake|error|audit/.test(l)) { audit(); return "Running the full check. Results are in the Findings box above."; }
    if (window.PD_AI_ENDPOINT) {
      try {
        const ctx = { bookings: bookings.map(b => ({ name: b.name, total: b.total, paid: calcPaid(b), travelDate: b.travelDate, destinations: b.destinations, guide: b.guideName })), recent: history.slice(-10) };
        const r = await fetch(window.PD_AI_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, context: ctx }) });
        const j = await r.json(); return j.answer || "No answer returned.";
      } catch (e) { return "Could not reach the AI service: " + e.message; }
    }
    return "I can do: maths (e.g. 3 x 1500 - 10%), who owes money, departures this month, check for problems. For free-form questions, connect an AI endpoint (see setup notes).";
  }

  // ---------- warn on incoming bookings ----------
  let firstSnap = true;
  function watchBookings() {
    if (!db || watchBookings.on) return; watchBookings.on = true;
    db.collection("bookings").onSnapshot(snap => {
      if (firstSnap) { firstSnap = false; return; }
      snap.docChanges().forEach(ch => {
        if (ch.type !== "added" || ch.doc.metadata.hasPendingWrites) return;
        const b = { id: ch.doc.id, ...ch.doc.data() }, iss = bookingIssues(b);
        const msg = `New booking: ${b.name || "Unknown"}.` + (iss.length ? " Problems: " + iss.filter(i => i[0] !== "info").map(i => i[1]).join("; ") : " No problems found.");
        toast(msg); remember("assistant", msg);
      });
    }, () => {});
  }

  // ---------- invoice auto-feed + auto-correct ----------
  function invoiceHelpers() {
    const name = $("x-client"); if (!name || name.dataset.ai) return; name.dataset.ai = "1";
    const set = (id, v) => { const el = $(id); if (el && v && !el.value) el.value = v; };
    name.addEventListener("change", () => {
      const q = name.value.trim().toLowerCase(); if (!q) return;
      const b = bookings.find(x => (x.name || "").toLowerCase() === q) || bookings.find(x => (x.name || "").toLowerCase().includes(q));
      if (!b) return;
      set("x-passport", b.passport); set("x-email", b.email); set("x-phone", b.whatsapp);
      set("x-dest", b.destinations); set("x-tdates", b.travelDate); set("x-service", "Safari package");
      if (b.total && !$("x-paid").value * 1) $("x-paid").value = calcPaid(b);
      toast("Client details filled from booking: " + b.name);
    });
    ["x-paid", "x-discount", "x-tax"].forEach(id => $(id).addEventListener("change", fixStatus));
    $("x-items").addEventListener("change", fixStatus);
  }
  function fixStatus() {
    const rows = [...document.querySelectorAll("#x-items .x-item-row")];
    const sub = rows.reduce((s, r) => s + (parseFloat(r.querySelector(".x-i-qty").value) || 0) * (parseFloat(r.querySelector(".x-i-price").value) || 0), 0);
    const total = sub - (parseFloat($("x-discount").value) || 0) + (parseFloat($("x-tax").value) || 0), paid = parseFloat($("x-paid").value) || 0;
    if (total <= 0) return;
    let st = paid <= 0 ? "Unpaid" : paid >= total ? "Paid" : "Partial";
    if (paid > total) { toast("Amount paid is more than the invoice total"); }
    if ($("x-status").value !== "Overdue" || st === "Paid") $("x-status").value = st;
  }

  // ---------- hook navigation ----------
  const prev = window.showPage;
  window.showPage = function (p) {
    prev(p);
    if (p === "globalai") { buildUI(); loadHistory(); }
    if (p === "invoices") setTimeout(invoiceHelpers, 300);
  };
  const t = setInterval(() => { if (typeof db !== "undefined" && db && typeof auth !== "undefined" && auth && auth.currentUser) { clearInterval(t); watchBookings(); } }, 1500);

  window.pdAI = {
    audit,
    ask: async () => { const i = $("pdai-input"), q = i.value.trim(); if (!q) return; i.value = ""; await remember("user", q); remember("assistant", await answer(q)); },
    clearHistory: async () => {
      if (!confirm("Delete the assistant's saved history?")) return;
      try { const s = await db.collection("aiHistory").get(); const b = db.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); } catch (e) {}
      history = []; drawChat();
    }
  };
})();
