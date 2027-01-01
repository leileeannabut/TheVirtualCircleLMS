// 💰 The admin dashboard → Finance: Financials (functions/api/payments.js). The Master Account's only: revenue in pesos and
// dollars, payments waiting to be verified, the full ledger (verify, reject, refund, CSV export), a payment taken another way,
// the price of every Suite and the Full Suite (payment is per Suite, never per day), and the four ways subscribers pay:
// GCash, GoTyme, bank transfer, Wise and PayPal (subscribers only ever see these masked).
(function () {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = (minor, cur) => (cur === 'USD' ? '$' : '₱') + ((minor || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: (minor || 0) % 100 ? 2 : 0, maximumFractionDigits: 2 });
    const both = (o) => `${money(o.PHP, 'PHP')} <small>· ${money(o.USD, 'USD')}</small>`;
    const when = (v) => { if (!v) return ''; const d = new Date(String(v).replace(' ', 'T') + 'Z'); return isNaN(d) ? esc(v) : d.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); };
    const users = () => { try { return typeof __usersCache !== 'undefined' && Array.isArray(__usersCache) ? __usersCache : []; } catch (e) { return []; } };
    const nameOf = (u) => { const x = users().find((r) => r.username === u); return x && x.fullName ? esc(x.fullName) + ' <span class="fi-muted">' + esc(u) + '</span>' : esc(u); };
    let mon = null, monDays = 30, accFilter = 'review', mailFilter = 'all', staleDays = 30;
    let data = null, promo = null, funnel = null, funnelDays = 30, topics = [], lessons = [], filter = 'Submitted', search = '', tab = 'overview';

    const CSS = `
    #finance-panel{margin:0 0 26px}
    .fi-wrap{border:1px solid var(--tvc-line,#e4e2f0);border-radius:var(--r-lg,18px);background:#fff;box-shadow:var(--sh-sm,0 4px 18px rgba(15,27,77,.06));overflow:hidden;font-family:var(--font-body,'Plus Jakarta Sans',sans-serif);color:var(--tvc-ink,#0f1b4d)}
    .fi-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:18px 22px;background:linear-gradient(135deg,#0f1b4d 0%,#1b2c7a 55%,#5b3fc4 100%);color:#fff}
    .fi-head h3{margin:0;font:800 20px/1.2 var(--font-display,'Outfit',sans-serif)}.fi-head p{margin:4px 0 0;font-size:13px;opacity:.85}
    .fi-tabs{display:flex;gap:6px;flex-wrap:wrap}
    .fi-tabs button{border:0;border-radius:999px;padding:8px 14px;font:800 13px var(--font-body,sans-serif);background:rgba(255,255,255,.12);color:#fff;cursor:pointer}
    .fi-tabs button[aria-pressed="true"]{background:var(--tvc-gold,#f5b915);color:#0f1b4d}
    .fi-body{padding:20px 22px}
    .fi-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-bottom:20px}
    .fi-kpi{border:1px solid var(--tvc-line,#e4e2f0);border-radius:16px;padding:14px 16px;background:var(--tvc-cream,#fffcf0)}
    .fi-kpi.hero{background:linear-gradient(135deg,#fff6d6,#fffcf0);border-color:#f2d98a}
    .fi-kpi.warn{background:#fff4ec;border-color:#f6c9a8}
    .fi-kpi span{display:block;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--tvc-muted,#5b6178)}
    .fi-kpi b{display:block;margin-top:6px;font:800 24px/1.15 var(--font-display,'Outfit',sans-serif)}
    .fi-kpi b small{font-size:15px;color:var(--tvc-muted,#5b6178);font-weight:700}
    .fi-bars{display:flex;align-items:flex-end;gap:10px;height:140px;padding:10px 4px 0;border-bottom:1px solid var(--tvc-line,#e4e2f0);margin-bottom:6px}
    .fi-bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;font-size:11px;font-weight:700;color:var(--tvc-muted,#5b6178)}
    .fi-bar i{display:block;width:100%;max-width:48px;border-radius:8px 8px 0 0;background:linear-gradient(180deg,#2545d3,#0f1b4d);min-height:2px}
    .fi-axis{display:flex;gap:10px;padding:0 4px}.fi-axis span{flex:1;text-align:center;font-size:11px;font-weight:700;color:var(--tvc-muted,#5b6178)}
    .fi-h{margin:18px 0 10px;font:800 15px var(--font-display,'Outfit',sans-serif)}
    .fi-table{width:100%;border-collapse:collapse;font-size:13.5px}
    .fi-table th{text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--tvc-muted,#5b6178);padding:8px;border-bottom:1px solid var(--tvc-line,#e4e2f0);white-space:nowrap}
    .fi-table td{padding:9px 8px;border-bottom:1px solid var(--tvc-line,#e4e2f0);vertical-align:middle}
    .fi-table td.n{text-align:right;font-variant-numeric:tabular-nums;font-weight:800;white-space:nowrap}
    .fi-table td.act{text-align:right;white-space:nowrap}
    .fi-ref{font-family:var(--font-mono,monospace);font-size:12.5px}
    .fi-scroll{overflow-x:auto}
    .fi-pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800}
    .fi-pill.Submitted{background:#fff1d6;color:#8a6200}.fi-pill.Verified{background:#dcf5e9;color:#127a52}.fi-pill.Rejected{background:#fde4e1;color:#b42318}.fi-pill.Refunded{background:#efeaff;color:#5b3fc4}
    .fi-btn{border:0;border-radius:10px;padding:8px 13px;font:800 12.5px var(--font-body,sans-serif);cursor:pointer;background:var(--tvc-ink,#0f1b4d);color:#fff;white-space:nowrap}
    .fi-btn.ok{background:#127a52}.fi-btn.no{background:#b42318}.fi-btn.gold{background:var(--tvc-gold,#f5b915);color:#0f1b4d}.fi-btn.ghost{background:#fff;color:var(--tvc-ink,#0f1b4d);box-shadow:inset 0 0 0 1.5px var(--tvc-line,#e4e2f0)}
    .fi-bar-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
    .fi-bar-row input,.fi-bar-row select,.fi-form input,.fi-form select,.fi-form textarea{padding:9px 12px;border:1.5px solid var(--tvc-line,#e4e2f0);border-radius:10px;font:600 14px var(--font-body,sans-serif);color:var(--tvc-ink,#0f1b4d);background:#fff;min-width:0}
    .fi-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:end}
    .fi-form label{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:800}
    .fi-price{width:110px}
    .fi-muted{color:var(--tvc-muted,#5b6178);font-size:12px;font-weight:600}
    .fi-msg{min-height:18px;font-size:13px;font-weight:700;margin-top:8px}.fi-msg.bad{color:#b42318}.fi-msg.good{color:#127a52}
    .fi-qr{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
    .fi-qr img{width:150px;height:150px;object-fit:contain;border:1px solid var(--tvc-line,#e4e2f0);border-radius:12px;background:#fff}
    .fi-ways{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
    .fi-way{border:1px solid var(--tvc-line,#e4e2f0);border-radius:16px;padding:14px 16px;background:var(--tvc-cream,#fffcf0);display:flex;flex-direction:column;gap:8px}
    .fi-way label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:800}
    .fi-way input:not([type=file]){padding:9px 12px;border:1.5px solid var(--tvc-line,#e4e2f0);border-radius:10px;font:600 14px var(--font-body,sans-serif);color:var(--tvc-ink,#0f1b4d);background:#fff}
    .fi-way-h{display:flex;align-items:center;gap:8px}.fi-way-h b{font:800 16px var(--font-display,'Outfit',sans-serif)}.fi-way-h span{font-size:12px;font-weight:700;color:var(--tvc-muted,#5b6178)}
    .fi-way-h i{margin-left:auto;font-style:normal;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:#dcf5e9;color:#127a52}.fi-way-h i.off{background:#eef0f6;color:#5b6178}
    .fi-way .fi-qr img{width:110px;height:110px}
    .fi-file input{font-size:12px;font-weight:600}
    .fi-note{font-size:13px;color:var(--tvc-muted,#5b6178);line-height:1.6;margin:0 0 14px}
    .fi-range{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:var(--tvc-lilac-50,#f6f3ff);border:1px solid var(--tvc-line,#e4e2f0);margin-bottom:16px}
    .fi-range button{border:0;border-radius:999px;padding:7px 14px;font:800 12.5px var(--font-body,sans-serif);background:transparent;color:var(--tvc-ink,#0f1b4d);cursor:pointer}
    .fi-range button[aria-pressed="true"]{background:var(--tvc-ink,#0f1b4d);color:#fff}
    .fi-fun{display:flex;flex-direction:column;gap:8px;margin:0 0 8px}
    .fi-fun-row{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr);gap:12px;align-items:center}
    .fi-fun-lab{font-size:13px;font-weight:800;line-height:1.25;min-width:0}
    .fi-fun-lab small{display:block;font-size:11.5px;font-weight:700;color:var(--tvc-muted,#5b6178)}
    .fi-fun-track{position:relative;height:34px;border-radius:10px;background:var(--tvc-lilac-50,#f6f3ff);overflow:hidden;min-width:0}
    .fi-fun-track i{position:absolute;left:0;top:0;bottom:0;border-radius:10px;background:linear-gradient(90deg,#2545d3,#5b3fc4);min-width:3px}
    .fi-fun-row.paid .fi-fun-track i{background:linear-gradient(90deg,#f5b915,#127a52)}
    .fi-fun-track span{position:absolute;left:10px;top:0;bottom:0;display:flex;align-items:center;gap:8px;font:800 13px var(--font-body,sans-serif);color:#fff;white-space:nowrap;text-shadow:0 1px 2px rgba(15,27,77,.35)}
    .fi-fun-track span.out{color:var(--tvc-ink,#0f1b4d);text-shadow:none}
    .fi-fun-track em{font-style:normal;font-weight:700;font-size:11.5px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.22)}
    .fi-fun-track span.out em{background:#fff;box-shadow:inset 0 0 0 1px var(--tvc-line,#e4e2f0)}
    .fi-fun-track em.low{background:#fde4e1;color:#b42318}
    .fi-day-bars{display:flex;align-items:flex-end;gap:2px;height:90px;padding:6px 0 0;border-bottom:1px solid var(--tvc-line,#e4e2f0)}
    .fi-day-bars div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:0}
    .fi-day-bars i{display:block;width:100%;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#5b3fc4,#2545d3);min-height:1px}
    .fi-day-bars b{display:block;width:100%;background:#f5b915;border-radius:3px 3px 0 0;min-height:0}
    .fi-day-axis{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--tvc-muted,#5b6178);margin-top:4px}
    .fi-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;font-weight:700;color:var(--tvc-muted,#5b6178);margin:6px 0 0}
    .fi-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
    @media (max-width:600px){.fi-body{padding:16px}.fi-head{padding:16px}.fi-kpi b{font-size:20px}.fi-fun-row{grid-template-columns:minmax(0,1fr);gap:4px}}`;

    async function api(body) {
        const r = await fetch('/api/payments', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const out = await r.json().catch(() => ({}));
        if (!r.ok || !out.success) throw new Error(out.error || 'That did not work. Please try again.');
        return out;
    }
    const say = (id, t, good) => { const el = document.getElementById(id); if (el) { el.textContent = t; el.className = 'fi-msg ' + (good ? 'good' : 'bad'); } };
    const itemName = (item) => item === 'suite' ? 'Full Suite' : /^session/.test(item) ? 'Facilitated session' : item.startsWith('topic:') ? ((topics.find((t) => 'topic:' + t.key === item) || {}).name || item.slice(6))
        : ((lessons.find((l) => 'lesson:' + l.slug === item) || {}).title || item.slice(7));

    function overview() {
        const s = data.summary, months = Object.keys(s.byMonth).filter((m) => /^\d{4}-\d\d$/.test(m)).sort().slice(-6);
        const max = Math.max(1, ...months.map((m) => s.byMonth[m].PHP));
        const pend = data.ledger.filter((p) => p.status === 'Submitted');
        return `<div class="fi-kpis">
            <div class="fi-kpi hero"><span>Total revenue</span><b>${both(s.all)}</b></div>
            <div class="fi-kpi"><span>This month</span><b>${both(s.month)}</b></div>
            <div class="fi-kpi"><span>Today</span><b>${both(s.today)}</b></div>
            <div class="fi-kpi warn"><span>Waiting to verify (${s.pending})</span><b>${both(s.pendingAmount)}</b></div>
            <div class="fi-kpi"><span>Refunded</span><b>${both(s.refunded)}</b></div>
            <div class="fi-kpi"><span>Paid unlocks</span><b>${s.verifiedCount}${s.freeCount ? ` <small>· ${s.freeCount} free</small>` : ''}</b></div>
            <div class="fi-kpi"><span>Rejected (${s.rejectedCount || 0})</span><b>${both(s.rejected || { PHP: 0, USD: 0 })}</b></div>
          </div>
          ${Object.keys(s.byMethod || {}).length ? `<div class="fi-kpis">${Object.entries(s.byMethod).map(([m, v]) => `<div class="fi-kpi"><span>${esc(m)} · ${v.count}</span><b>${both(v)}</b></div>`).join('')}</div>` : ''}
          ${(data.duplicates || []).length ? `<div class="fi-h">🔁 Possible duplicates (${data.duplicates.length})</div>
            <p class="fi-note">These look like the same money recorded twice. Open each payment number in the Ledger, check it against your GCash, GoTyme, bank or Wise history, and Reject or Refund the extra one. New payments can no longer be doubled.</p>
            <ul class="fi-note">${data.duplicates.map((d) => `<li>${esc(d.why)}: payments ${d.ids.map((i) => '#' + i).join(', ')}</li>`).join('')}</ul>` : ''}
          <p class="fi-note">Today and this month are Manila days. Free (🎁 promo) unlocks are counted apart, never as sales.</p>
          <div class="fi-kpis">
            <div class="fi-kpi"><span>Full Suite sales</span><b>${both(s.byKind.suite)}</b></div>
            <div class="fi-kpi"><span>Suite sales</span><b>${both(s.byKind.topic)}</b></div>
            <div class="fi-kpi"><span>Facilitated sessions</span><b>${both(s.byKind.session || { PHP: 0, USD: 0 })}</b></div>
          </div>
          ${months.length ? `<div class="fi-h">Peso revenue by month</div><div class="fi-bars">${months.map((m) => `<div class="fi-bar"><span>${money(s.byMonth[m].PHP, 'PHP')}</span><i style="height:${Math.round(s.byMonth[m].PHP / max * 100)}%"></i></div>`).join('')}</div>
            <div class="fi-axis">${months.map((m) => `<span>${new Date(m + '-01T00:00:00').toLocaleString([], { month: 'short', year: '2-digit' })}</span>`).join('')}</div>` : ''}
          <div class="fi-h">Waiting to verify (${pend.length})</div>
          ${pend.length ? ledgerTable(pend) : '<p class="fi-note">Nothing waiting. A payment made online (PayMongo) is confirmed by PayMongo and unlocks the Suite by itself: it never waits here. Only a payment sent with a typed reference (GCash, GoTyme, bank, Wise, PayPal) waits here: you get an email when someone opens checkout and another when they submit, with buttons to unlock or reject it. Find the exact amount and code in your own app&rsquo;s history (never trust the screenshot alone), then Verify it here or from the email. An online payment shows here only if something did not add up, with the reason in its note.</p>'}`;
    }

    const flagBadge = (u) => { const f = data && data.flags && data.flags[u]; return f ? ` <span class="fi-pill ${f.blocked ? 'Rejected' : 'Submitted'}" title="${esc(f.lastReason || '')}">${f.blocked ? '⛔ blocked' : '⚠ flagged'} · ${f.rejections} rejected</span>` : ''; };
    const hasReceipt = (id) => !!(data && Array.isArray(data.receipts) && data.receipts.includes(id));
    function ledgerTable(rows) {
        return `<div class="fi-scroll"><table class="fi-table"><thead><tr><th>#</th><th>Submitted</th><th>Subscriber</th><th>For</th><th style="text-align:right">Amount</th><th>Method</th><th>Code · reference</th><th>Sent from</th><th>Receipt</th><th>Status</th><th></th></tr></thead><tbody>
          ${rows.map((p) => `<tr><td class="fi-muted">${p.id}</td><td>${when(p.submitted_at)}</td><td>${nameOf(p.username)}${flagBadge(p.username)}${p.payer_name ? `<br><span class="fi-muted">paid as ${esc(p.payer_name)}</span>` : ''}</td>
            <td>${esc(itemName(p.item))}${p.promo ? `<br><span class="fi-muted">🎁 ${esc(p.promo)}</span>` : ''}</td><td class="n">${money(p.amount, p.currency)}${p.refunded_part ? `<br><span class="fi-muted">↩ ${money(p.refunded_part, p.currency)} refunded</span>` : ''}</td><td>${esc(p.method || '')}</td>
            <td class="fi-ref">${p.intent_code ? `<b>${esc(p.intent_code)}</b><br>` : ''}${esc(p.reference || '')}</td><td class="fi-ref">${esc(p.sender_account || '')}</td>
            <td>${hasReceipt(p.id) ? `<a class="fi-btn ghost" href="/api/payments?receipt=${p.id}" target="_blank" rel="noopener">View</a>` : '<span class="fi-muted">—</span>'}</td>
            <td><span class="fi-pill ${esc(p.status)}">${esc(p.status)}</span>${p.decided_at ? `<br><span class="fi-muted">${when(p.decided_at)}${p.decided_by ? ' · ' + esc(p.decided_by) : ''}</span>` : ''}${p.note ? `<br><span class="fi-muted">${esc(p.note)}</span>` : ''}</td>
            <td class="act">${p.status === 'Submitted' ? `<button class="fi-btn ok" onclick="fiAct('VERIFY',${p.id})">Verify</button> <button class="fi-btn no" onclick="fiAct('REJECT',${p.id})">Reject</button>`
                : p.status === 'Verified' ? `<button class="fi-btn ghost" onclick="fiAct('REFUND',${p.id})">Refund</button>`
                : p.status === 'Rejected' ? `<button class="fi-btn ghost" onclick="fiAct('VERIFY',${p.id})">Verify anyway</button>` : ''}</td></tr>`).join('')}
        </tbody></table></div>`;
    }

    function ledger() {
        const q = search.toLowerCase();
        const rows = data.ledger.filter((p) => (filter === 'All' || p.status === filter) && (!q || [p.username, p.reference, p.payer_name, p.intent_code, p.sender_account, itemName(p.item)].some((v) => String(v || '').toLowerCase().includes(q))));
        return `<div class="fi-bar-row"><select onchange="fiFilter(this.value)">${['All', 'Submitted', 'Verified', 'Rejected', 'Refunded'].map((f) => `<option${f === filter ? ' selected' : ''}>${f}</option>`).join('')}</select>
            <input type="search" placeholder="Search subscriber, reference, item" value="${esc(search)}" oninput="fiSearch(this.value)" style="flex:1 1 220px">
            <button class="fi-btn gold" onclick="fiCsv()">Export CSV</button></div>
          ${rows.length ? ledgerTable(rows) : '<p class="fi-note">No payments here.</p>'}
          <div class="fi-h">Record a payment taken another way</div>
          <p class="fi-note">Cash, or a payment sent outside the checkout: it counts in the financials and unlocks the Suite at once.</p>
          <div class="fi-form">
            <label>Subscriber<input id="fi-r-user" list="fi-users" placeholder="username"></label>
            <label>For<select id="fi-r-item">${itemOptions()}</select></label>
            <label>Currency<select id="fi-r-cur"><option>PHP</option><option>USD</option></select></label>
            <label>Amount<input id="fi-r-amt" inputmode="decimal" placeholder="1500"></label>
            <label>Method<select id="fi-r-method"><option>GCash</option><option>GoTyme</option><option>Bank transfer</option><option>Wise</option><option>PayPal</option><option>Cash</option><option>Other</option></select></label>
            <label>Reference <span class="fi-muted">(optional)</span><input id="fi-r-ref"></label>
            <label>Note <span class="fi-muted">(optional)</span><input id="fi-r-note"></label>
            <button class="fi-btn" onclick="fiRecord()">Record payment</button>
          </div><div class="fi-msg" id="fi-r-msg"></div>
          <datalist id="fi-users">${users().filter((u) => u.userType !== 'Admin').map((u) => `<option value="${esc(u.username)}">${esc(u.fullName || '')}</option>`).join('')}</datalist>`;
    }

    function itemOptions() {
        return `<option value="suite">Full Suite (everything)</option><optgroup label="Suites">${topics.map((t) => `<option value="topic:${esc(t.key)}">${esc(t.name)}</option>`).join('')}</optgroup>`;
    }

    function priceRow(item, name) {
        const p = data.prices[item] || {}, id = 'fp-' + item.replace(/[^a-z0-9]/gi, '_');
        const v = (m) => m ? (m / 100).toFixed(m % 100 ? 2 : 0) : '';
        return `<tr><td>${esc(name)}</td><td><input class="fi-price" id="${id}-php" inputmode="decimal" placeholder="₱" value="${v(p.php)}" aria-label="Peso price"></td>
          <td><input class="fi-price" id="${id}-phpwas" inputmode="decimal" placeholder="₱" value="${v(p.phpWas)}" aria-label="Original peso price"></td>
          <td><input class="fi-price" id="${id}-usd" inputmode="decimal" placeholder="$" value="${v(p.usd)}" aria-label="Dollar price"></td>
          <td><input class="fi-price" id="${id}-usdwas" inputmode="decimal" placeholder="$" value="${v(p.usdWas)}" aria-label="Original dollar price"></td>
          <td class="act"><button class="fi-btn" onclick="fiPrice('${esc(item)}','${id}')">Save</button><div class="fi-msg" id="${id}-msg" role="status" style="min-width:90px"></div></td></tr>`;
    }
    function prices() {
        const head = '<thead><tr><th>Item</th><th>Pesos (₱)</th><th>Original ₱</th><th>Dollars ($)</th><th>Original $</th><th></th></tr></thead>';
        const nLessons = (key) => lessons.filter((l) => l.track === key).length;
        return `<p class="fi-note">Payment is per Suite: one price opens every lesson (day) in it and its program. Leave a price blank to not sell it in that currency. Fill in an <b>original</b> price to show a discount: subscribers see it struck through (<s>₱499</s> ₱299). Pesos are paid by GCash, GoTyme or bank transfer, dollars by Wise or PayPal.</p>
          <div class="fi-scroll"><table class="fi-table">${head}<tbody>${priceRow('suite', '♛ Full Suite (everything)')}</tbody></table></div>
          ${Object.entries(data.sales || {}).map(([item, s]) => `<p class="fi-note">🏷 <b>On sale: ${esc(s.label)}</b> (${item === 'suite' ? 'Full Suite' : esc(item.replace('topic:', ''))}). The price above is the regular one; the sale is taken off it, and ends by itself. <button class="fi-btn ghost" onclick="fiStopSale('${esc(item)}')">End the sale now</button></p>`).join('')}
          <div class="fi-h">Suites</div><div class="fi-scroll"><table class="fi-table">${head}<tbody>${topics.map((t) => priceRow('topic:' + t.key, t.name + (nLessons(t.key) ? ` · ${nLessons(t.key)} lessons` : ''))).join('')}</tbody></table></div>
          <div class="fi-h">Extras</div><div class="fi-scroll"><table class="fi-table">${head}<tbody>${priceRow('session', 'Facilitated session (one hour, weekends)')}</tbody></table></div>
`;
    }

    const WAYS = [['gcash', 'GCash', '₱ pesos', ['name', 'number', 'qr']], ['gotyme', 'GoTyme', '₱ pesos', ['name', 'number', 'qr']], ['bank', 'Bank account', '₱ pesos', ['bank', 'name', 'number', 'qr']],
        ['wise', 'Wise', '$ dollars', ['name', 'bank', 'number', 'routing', 'swift', 'email', 'link', 'qr']], ['paypal', 'PayPal', '$ dollars', ['name', 'email', 'link', 'qr']]];
    const FIELD = { bank: ['Bank', 'BDO, BPI, UnionBank…'], name: ['Account name (private: never shown)', ''], number: ['Account number', ''], email: ['Email', ''], link: ['Payment link', 'https://…'], routing: ['Routing number (9 digits)', ''], swift: ['SWIFT / BIC', ''] };
    function settings() {
        const m = data.settings.methods || {};
        return `<p class="fi-note">The ways subscribers pay. They never see your account name or email: every account shows as paid to the <b>payee name</b> below, with the number masked (e.g. 0917 ••• •567). Only you see the full details here.</p>
          <p class="fi-note" style="margin:0 0 12px">${data.settings.online ? '🌐 <b>Pay online (PayMongo) is on</b>: subscribers can pay with GCash, Maya, a card or GrabPay on the website, and the Suite unlocks by itself the moment PayMongo confirms the payment. Those payments appear in the ledger as Verified, with nothing for you to do. A refund you make in PayMongo locks the Suite again by itself.' : '🌐 Pay online (PayMongo) is off. Subscribers pay by GCash, GoTyme, Wise, PayPal or bank with an exact amount, a payment code, their reference and a receipt. To turn PayMongo on later (once you have the business permit), set the <code>PAYMONGO_SECRET_KEY</code> secret and the variable <code>PAYMONGO_ENABLED</code> = 1 in Cloudflare (SETUP.md).'}</p>
          <div class="fi-form"><label>Payee name (what subscribers see)<input id="fi-s-payee" value="${esc(data.settings.payeeName || '')}" maxlength="80" placeholder="TVC Learning Suite"></label></div>
          <div class="fi-ways">${WAYS.map(([k, title, cur, fields]) => { const v = m[k] || {}; return `<div class="fi-way"><div class="fi-way-h"><b>${title}</b><span>${cur}</span>${v.ready ? '<i>On</i>' : '<i class="off">Off</i>'}</div>
            ${fields.filter((f) => f !== 'qr').map((f) => `<label>${FIELD[f][0]}${k === 'gcash' && f === 'number' ? ' (09XX XXX XXXX)' : k === 'gotyme' && f === 'number' ? ' (GoTyme account number)' : ''}<input data-w="${k}" data-f="${f}" value="${esc(v[f] || '')}" placeholder="${esc(FIELD[f][1])}"${f === 'number' ? ' inputmode="numeric"' : ''}></label>`).join('')}
            ${v.number && !v.qr && ['gcash', 'gotyme', 'bank'].includes(k) ? `<p class="fi-note" style="color:#b42318;font-weight:700">Buyers can’t pay this way yet. They see the number masked, so they need your QR code to scan. Upload it here.</p>` : ''}
            <div class="fi-qr">${v.qr ? `<img id="fi-qr-${k}" src="${esc(v.qr)}" alt="${title} QR">` : `<img id="fi-qr-${k}" alt="" style="display:none">`}
              <div><label class="fi-file">QR code<input type="file" data-qr="${k}" accept="image/png,image/jpeg,image/webp"></label>${v.qr ? `<button type="button" class="fi-btn ghost" onclick="fiClearQr('${k}')">Remove QR</button>` : ''}</div></div></div>`; }).join('')}</div>
          <p class="fi-note" style="margin-top:12px">GCash QR: Profile → My QR Codes → Download. GoTyme: your app's QR Ph receive QR. Bank: your app's QR Ph / InstaPay receive QR. PayPal: a paypal.me link fills in the amount by itself.</p>
          <div class="fi-form"><label>Note shown at checkout<input id="fi-s-note" value="${esc(data.settings.paymentsNote)}" maxlength="300" placeholder="We verify payments within the day."></label></div>
          <p style="margin-top:16px"><button class="fi-btn gold" onclick="fiSettings()">Save payment details</button></p><div class="fi-msg" id="fi-s-msg"></div>`;
    }

    // 🎁 the launch promo and referrals (functions/api/promo.js, rules in functions/_promo.js)
    function promoTab() {
        if (!promo) return '<p class="fi-note">Loading…</p>';
        const l = promo.launch || {}, a = promo.admin || { claims: [], referrals: [], rewards: [] };
        const ends = l.endsAt ? when(l.endsAt.replace('T', ' ').slice(0, 19)) : '';
        const byRef = {}; a.referrals.forEach((r) => { const x = byRef[r.referrer] = byRef[r.referrer] || { joined: 0, paid: 0 }; x.joined++; if (r.paid_at) x.paid++; });
        const top = Object.entries(byRef).sort((x, y) => y[1].paid - x[1].paid || y[1].joined - x[1].joined).slice(0, 50);
        const rwOf = (u) => a.rewards.filter((r) => r.username === u).map((r) => (r.kind === 'free' ? 'Free' : '50%') + (r.used_at ? ' ✓used' : ' ready')).join(', ');
        return `<div class="fi-kpis">
            <div class="fi-kpi ${l.on ? 'hero' : ''}"><span>Launch promo</span><b>${l.on ? 'On' : l.started ? 'Ended' : 'Off'}</b>${l.on ? `<small class="fi-muted">${esc(l.name)} · ends ${ends}</small>` : ''}</div>
            <div class="fi-kpi"><span>Free slots claimed</span><b>${l.claimed || 0} <small>/ ${l.slots || 50}</small></b></div>
            <div class="fi-kpi"><span>Referred members</span><b>${a.referrals.length} <small>· ${a.referrals.filter((r) => r.paid_at).length} paid</small></b></div>
            <div class="fi-kpi"><span>Rewards earned</span><b>${a.rewards.length} <small>· ${a.rewards.filter((r) => r.used_at).length} used</small></b></div></div>
          <p class="fi-note">🚀 <b>Launch:</b> the Suite you pick below is free for the first ${l.slots || 50} trainees who claim it within ${l.days || 5} days of switching it on (whichever comes first). The landing page shows a banner while it runs.<br>🔒 <b>Referrals</b> unlock only for paying clients: a trainee gets a referral link after their first confirmed payment (free Suites don't count), and a friend counts only when their own payment is confirmed.<br>
            🤝 <b>Referrals:</b> every trainee has a link on their Suites page. A friend who joins with it gets 50% off their first Suite. For the referrer: 2 paying referrals = 50% off their next Suite, 5 = their next Suite free, then every 5 more = another free Suite. Free Suites show in the ledger as ₱0 "Promo" lines.</p>
          <div class="fi-form">${l.on ? `<p><button class="fi-btn ghost" onclick="fiPromo('STOP')">Stop the launch promo now</button></p>`
            : `<label>Suite to give away<select id="fi-pr-item"><option value="">Choose a paid Suite</option>${topics.filter((t) => !['VA FOUNDATIONS', 'FREE UPSKILL PROGRAMS'].includes(t.key)).map((t) => `<option value="topic:${esc(t.key)}"${l.item === 'topic:' + t.key ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label><label>Free slots<input id="fi-pr-slots" type="number" min="1" max="10000" value="${esc(l.slots || 50)}"></label><label>Days<input id="fi-pr-days" type="number" min="1" max="365" value="${esc(l.days || 5)}"></label>
               <p><button class="fi-btn gold" onclick="fiPromo('START')">🚀 Start the launch promo now</button></p>`}</div><div class="fi-msg" id="fi-pr-msg"></div>
          <div class="fi-h">Free slots claimed (${a.claims.length})</div>
          <div class="fi-scroll"><table class="fi-table"><thead><tr><th>Trainee</th><th>Claimed</th></tr></thead><tbody>${a.claims.map((c) => `<tr><td>${nameOf(c.username)}</td><td>${when(c.claimed_at)}</td></tr>`).join('') || '<tr><td colspan="2" class="fi-muted">None yet.</td></tr>'}</tbody></table></div>
          <div class="fi-h">Top referrers</div>
          <div class="fi-scroll"><table class="fi-table"><thead><tr><th>Referrer</th><th>Joined</th><th>Paying</th><th>Rewards</th></tr></thead><tbody>${top.map(([u, x]) => `<tr><td>${nameOf(u)}</td><td>${x.joined}</td><td><b>${x.paid}</b></td><td>${esc(rwOf(u))}</td></tr>`).join('') || '<tr><td colspan="4" class="fi-muted">No referrals yet.</td></tr>'}</tbody></table></div>`;
    }
    async function loadPromo() {
        try { const d = await (await fetch('/api/promo?view=admin', { credentials: 'include', cache: 'no-store' })).json(); promo = d && d.success ? d : null; } catch (e) { promo = null; }
        if (tab === 'promo' && data) render();
    }
    window.fiStopSale = async (item) => {
        if (!confirm('End this sale now? The regular price is charged from this moment.')) return;
        try {
            const d = await (await fetch('/api/payments', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'STOP_SALE', item }) })).json();
            if (!d.success) throw new Error(d.error || 'Not saved.');
            delete data.sales[item]; render();
        } catch (e) { alert(e.message); }
    };
    window.fiPromo = async (action) => {
        const body = { action };
        if (action === 'START') { body.slots = document.getElementById('fi-pr-slots').value; body.days = document.getElementById('fi-pr-days').value;
            const pick = document.getElementById('fi-pr-item'); body.item = pick.value;
            if (!body.item) { say('fi-pr-msg', 'Choose the Suite to give away first.'); return; }
            if (!confirm(`Start the launch promo now? The ${pick.options[pick.selectedIndex].text} becomes free for the first ${body.slots} trainees to claim it in the next ${body.days} days.`)) return; }
        else if (!confirm('Stop the launch promo now? No more free slots can be claimed (the ones claimed stay unlocked).')) return;
        try { const r = await fetch('/api/promo', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            const out = await r.json().catch(() => ({})); if (!r.ok || !out.success) throw new Error(out.error || 'That did not work.');
            await loadPromo(); say('fi-pr-msg', action === 'START' ? 'The launch promo is on.' : 'The launch promo is off.', true); }
        catch (e) { say('fi-pr-msg', e.message); }
    };

    // 📈 the sales funnel (functions/api/funnel.js): anonymous visits by step, from the first click to a confirmed payment
    function funnelTab() {
        const range = `<div class="fi-range" role="group" aria-label="Range">${[7, 30, 90].map((d) => `<button type="button" aria-pressed="${d === funnelDays}" onclick="fiFunnelDays(${d})">${d} days</button>`).join('')}</div>`;
        if (!funnel) return range + '<p class="fi-note">Loading…</p>';
        if (funnel.error) return range + `<p class="fi-msg bad">${esc(funnel.error)}</p>`;
        const f = funnel, by = Object.fromEntries(f.steps.map((s) => [s.step, s])), top = Math.max(1, ...f.steps.map((s) => s.count));
        const entries = f.visitors || 0;
        const rate = (n, of) => of > 0 ? (Math.round(n / of * 1000) / 10) + '%' : '—';
        const pctTag = (p) => p == null ? '' : `<em class="${p < 20 ? 'low' : ''}" title="${p}% of the step before">${p}%</em>`;
        const bars = f.steps.map((s) => { const w = Math.round(s.count / top * 100);
            return `<div class="fi-fun-row ${s.step === 'paid' ? 'paid' : ''}"><div class="fi-fun-lab">${esc(s.label)}${s.step === 'paid' ? '<small>from the ledger</small>' : ''}</div>
              <div class="fi-fun-track" title="${esc(s.label)}: ${s.count}"><i style="width:${w}%"></i><span class="${w < 45 ? 'out' : ''}" style="${w < 45 ? `left:calc(${w}% + 10px)` : ''}">${s.count.toLocaleString()}${pctTag(s.pct)}</span></div></div>`; }).join('');
        const dmax = Math.max(1, ...f.daily.map((d) => (d.landing || 0) + (d.start || 0)));
        const daily = f.daily.map((d) => { const v = (d.landing || 0) + (d.start || 0), r = d.registered || 0;
            return `<div title="${esc(d.day)}: ${v} visitors, ${r} registered"><b style="height:${Math.round(r / dmax * 100)}%"></b><i style="height:${Math.round(Math.max(0, v - r) / dmax * 100)}%"></i></div>`; }).join('');
        const fmtDay = (s) => new Date(s + 'T00:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' });
        return range + `<div class="fi-kpis">
            <div class="fi-kpi hero"><span>Visitors (landing + quiz)</span><b>${entries.toLocaleString()}</b></div>
            <div class="fi-kpi"><span>Registered</span><b>${by.registered.count} <small>· ${rate(by.registered.count, entries)}</small></b></div>
            <div class="fi-kpi"><span>Payments submitted</span><b>${by.payment_submitted.count}</b></div>
            <div class="fi-kpi"><span>Confirmed payments</span><b>${f.paid.count} <small>· ${money(f.paid.php, 'PHP')}</small></b></div>
            <div class="fi-kpi"><span>Visitor → paid</span><b>${f.overall == null ? '—' : f.overall + '%'}</b></div>
            <div class="fi-kpi"><span>Free launch Suites claimed</span><b>${(f.extra && f.extra.free_claimed) || 0}</b></div></div>
          <div class="fi-h">The funnel, last ${f.days} days <span class="fi-muted">· count, and % of the step before</span></div>
          <div class="fi-fun">${bars}</div>
          <p class="fi-note">Each browser counts once per step (an anonymous id, no names or emails). People can enter at the landing page or straight at the quiz (/start.html), so the quiz can be larger than the landing page. Confirmed payments are counted from the ledger (Verified, with money in them), not from browsers.</p>
          <div class="fi-h">Top sources</div>
          <div class="fi-scroll"><table class="fi-table"><thead><tr><th>Source</th><th style="text-align:right">Visitors</th><th style="text-align:right">Registered</th><th style="text-align:right">Checkouts</th><th style="text-align:right">Payments</th><th style="text-align:right">Visitor → registered</th></tr></thead><tbody>
            ${f.sources.map((s) => `<tr><td><b>${esc(s.src)}</b></td><td class="n">${s.visitors}</td><td class="n">${s.registered}</td><td class="n">${s.checkouts}</td><td class="n">${s.submitted}</td><td class="n">${rate(s.registered, s.visitors)}</td></tr>`).join('') || '<tr><td colspan="6" class="fi-muted">No visits yet. Share /start.html in your ads with ?utm_source=facebook (or tiktok, instagram…) to see each one here.</td></tr>'}</tbody></table></div>
          <div class="fi-h">Per day</div>
          <div class="fi-day-bars" role="img" aria-label="Visitors and registrations per day">${daily}</div>
          <div class="fi-day-axis"><span>${f.daily.length ? fmtDay(f.daily[0].day) : ''}</span><span>${f.daily.length ? fmtDay(f.daily[f.daily.length - 1].day) : ''}</span></div>
          <div class="fi-legend"><span><i style="background:#2545d3"></i>Visitors</span><span><i style="background:#f5b915"></i>Registered</span></div>
          <p class="fi-note" style="margin-top:14px">Ad link: <b>${esc(location.origin)}/start.html?utm_source=facebook</b> · a member's referral link keeps working on it too (?ref=CODE).</p>`;
    }
    async function loadFunnel() {
        try { const d = await (await fetch('/api/funnel?view=admin&days=' + funnelDays, { credentials: 'include', cache: 'no-store' })).json(); funnel = d && d.success ? d : { error: (d && d.error) || 'Could not load the funnel.' }; }
        catch (e) { funnel = { error: 'Could not load the funnel.' }; }
        if (tab === 'funnel') render();
    }
    window.fiFunnelDays = (d) => { funnelDays = d; funnel = null; render(); loadFunnel(); };

    // 🛡 the payment monitor (functions/api/payment-monitor.js): fake-payment signals in one snapshot, every automated email and
    // whether it went out, and access with nothing confirmed behind it (to remove)
    const nm = (u) => { const n = mon && mon.names && mon.names[u]; return n && n !== u ? `${esc(n)} <span class="fi-muted">${esc(u)}</span>` : esc(u); };
    const ago = (v) => { if (!v) return 'never'; const d = new Date(String(v).replace(' ', 'T') + (/Z$/.test(v) ? '' : 'Z')); const h = (Date.now() - d) / 3600000;
        return isNaN(h) ? esc(v) : h < 1 ? Math.max(1, Math.round(h * 60)) + ' min ago' : h < 48 ? Math.round(h) + ' h ago' : Math.round(h / 24) + ' days ago'; };
    const hours = (v) => { const d = new Date(String(v || '').replace(' ', 'T') + 'Z'); return isNaN(d) ? Infinity : (Date.now() - d) / 3600000; };
    // why a payment waiting to verify looks risky → [{ level: 'high' | 'mid', text }]
    function risks(p) {
        const out = [], f = mon.flags.find((x) => x.username === p.username);
        if (f && f.blocked) out.push({ level: 'high', text: `account blocked (${f.rejections} rejected)` });
        else if (f) out.push({ level: 'high', text: `${f.rejections} earlier payment${f.rejections === 1 ? '' : 's'} rejected` });
        if (mon.receipts.some((r) => String(r.ids).split(',').map(Number).includes(p.id))) out.push({ level: 'high', text: 'same receipt image as another payment' });
        const sh = mon.senders.find((x) => x.sender === p.sender_account);
        if (sh) out.push({ level: 'high', text: `sender ${p.sender_account} also used by ${String(sh.users).split(',').filter((u) => u !== p.username).join(', ')}` });
        if (!p.intent_code) out.push({ level: 'mid', text: 'no payment code (older checkout)' });
        if (!p.has_receipt) out.push({ level: 'mid', text: 'no receipt screenshot' });
        const at = p.intent_code && mon.attempts.find((a) => a.code === p.intent_code);
        if (at) { const secs = (new Date(String(p.submitted_at).replace(' ', 'T') + 'Z') - new Date(String(at.created_at).replace(' ', 'T') + 'Z')) / 1000;
            if (secs >= 0 && secs < 90) out.push({ level: 'mid', text: `submitted ${Math.round(secs)} s after opening checkout (a real transfer usually takes longer: a receipt made beforehand?)` }); }
        const tries = mon.attempts.filter((a) => a.username === p.username).length;
        if (tries >= 5) out.push({ level: 'mid', text: `${tries} payment attempts in ${mon.days} days` });
        if (p.payer_name && mon.names[p.username] && !String(p.payer_name).toLowerCase().split(/\s+/).some((w) => w.length > 2 && String(mon.names[p.username]).toLowerCase().includes(w)))
            out.push({ level: 'mid', text: `paid as "${p.payer_name}", account is ${mon.names[p.username]}` });
        if (p.hours_waited > 24) out.push({ level: 'mid', text: `waiting ${Math.round(p.hours_waited)} h` });
        return out;
    }
    function monitorTab() {
        const range = `<div class="fi-range" role="group" aria-label="Range">${[7, 30, 90, 365].map((d) => `<button type="button" aria-pressed="${d === monDays}" onclick="fiMonDays(${d})">${d} days</button>`).join('')}</div>`;
        if (!mon) return range + '<p class="fi-note">Loading…</p>';
        if (mon.error) return range + `<p class="fi-msg bad">${esc(mon.error)}</p>`;
        const pend = mon.payments.filter((p) => p.status === 'Submitted').map((p) => ({ p, r: risks(p) })).sort((a, b) => b.r.filter((x) => x.level === 'high').length - a.r.filter((x) => x.level === 'high').length || b.r.length - a.r.length);
        const atByStatus = (st) => mon.attempts.filter((a) => a.status === st).length;
        const failed = mon.emails.filter((e) => !e.ok), oldest = pend.length ? Math.max(...pend.map((x) => x.p.hours_waited || 0)) : 0;
        const stale = (a) => hours(a.lastSeen) > staleDays * 24;
        const noBack = mon.access.filter((a) => a.source === 'granted'), quiet = mon.access.filter(stale), mailBad = mon.access.filter((a) => a.source === 'paid' && (!a.unlockEmail || !a.unlockEmail.ok));
        const kpi = (label, v, cls, sub) => `<div class="fi-kpi ${cls || ''}"><span>${label}</span><b>${v}${sub ? ` <small>${sub}</small>` : ''}</b></div>`;
        const risky = pend.filter((x) => x.r.some((y) => y.level === 'high')).length;
        return range + `
          <div class="fi-kpis">
            ${kpi('Waiting to verify', pend.length, pend.length ? 'warn' : '', pend.length ? `· oldest ${Math.round(oldest)} h` : '')}
            ${kpi('🚨 High-risk waiting', risky, risky ? 'warn' : '')}
            ${kpi('Rejected payments', mon.payments.filter((p) => p.status === 'Rejected').length, '', `in ${mon.days} days`)}
            ${kpi('Flagged accounts', mon.flags.length, mon.flags.length ? 'warn' : '', `· ${mon.flags.filter((f) => f.blocked).length} blocked`)}
            ${kpi('Reused receipts', mon.receipts.length, mon.receipts.length ? 'warn' : '')}
            ${kpi('Shared sender accounts', mon.senders.length, mon.senders.length ? 'warn' : '')}
            ${kpi('Checkout attempts', mon.attempts.length, '', `· ${atByStatus('Used')} paid · ${atByStatus('Expired')} abandoned · ${atByStatus('Open')} open`)}
            ${kpi('Emails not sent', failed.length, failed.length ? 'warn' : '', `of ${mon.emails.length}`)}
          </div>
          ${mon.mailOn ? '' : '<p class="fi-msg bad">Email is not set up, so no payment emails are going out (GMAIL_SCRIPT_URL + GMAIL_SCRIPT_SECRET, or POSTMARK_SERVER_TOKEN + EMAIL_FROM in Cloudflare).</p>'}

          <div class="fi-h">🚨 Waiting to verify, riskiest first (${pend.length})</div>
          <p class="fi-note">Verify only after you find the exact amount and code in your own app's history. The signals below are reasons to look harder, not proof either way.</p>
          ${pend.length ? `<div class="fi-scroll"><table class="fi-table"><thead><tr><th>#</th><th>Subscriber</th><th>For</th><th style="text-align:right">Exact amount</th><th>Method · code · reference</th><th>Sent from</th><th>Receipt</th><th>Signals</th><th></th></tr></thead><tbody>
            ${pend.map(({ p, r }) => `<tr><td class="fi-muted">${p.id}<br>${ago(p.submitted_at)}</td><td>${nm(p.username)}${p.payer_name ? `<br><span class="fi-muted">paid as ${esc(p.payer_name)}</span>` : ''}</td><td>${esc(p.item_label || p.item)}</td>
              <td class="n">${money(p.amount, p.currency)}</td><td class="fi-ref">${esc(p.method)}<br><b>${esc(p.intent_code || '—')}</b><br>${esc(p.reference || '')}</td><td class="fi-ref">${esc(p.sender_account || '—')}</td>
              <td>${p.has_receipt ? `<a class="fi-btn ghost" href="/api/payments?receipt=${p.id}" target="_blank" rel="noopener">View</a>` : '—'}</td>
              <td>${r.length ? r.map((x) => `<span class="fi-pill ${x.level === 'high' ? 'Rejected' : 'Submitted'}" style="margin:0 4px 4px 0">${esc(x.text)}</span>`).join('') : '<span class="fi-pill Verified">no warning signs</span>'}</td>
              <td class="act"><button class="fi-btn ok" onclick="fiAct('VERIFY',${p.id})">Verify</button> <button class="fi-btn no" onclick="fiAct('REJECT',${p.id})">Reject</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="fi-note">Nothing waiting.</p>'}

          <div class="fi-h">⚠ Flagged accounts (${mon.flags.length})</div>
          ${mon.flags.length ? `<div class="fi-scroll"><table class="fi-table"><thead><tr><th>Subscriber</th><th>Rejected</th><th>State</th><th>Last reason</th><th>Updated</th><th></th></tr></thead><tbody>
            ${mon.flags.map((f) => `<tr><td>${nm(f.username)}</td><td class="n">${f.rejections}</td><td>${f.blocked ? '<span class="fi-pill Rejected">⛔ cannot pay</span>' : `<span class="fi-pill Submitted">flagged · ${mon.blockAfter - f.rejections} more blocks</span>`}</td>
              <td>${esc(f.last_reason || '')}</td><td>${when(f.updated_at)}</td><td class="act"><button class="fi-btn ghost" onclick="fiClearFlag('${esc(f.username)}')">Clear flag</button></td></tr>`).join('')}</tbody></table></div>`
            : `<p class="fi-note">No flagged accounts. A rejected payment flags its account; ${mon.blockAfter} rejections stop it paying until you clear it here.</p>`}
          ${mon.receipts.length || mon.senders.length ? `<div class="fi-h">🔁 Shared across payments</div><div class="fi-scroll"><table class="fi-table"><thead><tr><th>What</th><th>Used by</th><th>Payments</th></tr></thead><tbody>
            ${mon.receipts.map((r) => `<tr><td>Same receipt image</td><td>${String(r.users).split(',').map(nm).join(', ')}</td><td class="fi-ref">${esc(String(r.ids).split(',').map((i) => '#' + i).join(' '))}</td></tr>`).join('')}
            ${mon.senders.map((x) => `<tr><td>${esc(x.method)} sender <b class="fi-ref">${esc(x.sender)}</b></td><td>${String(x.users).split(',').map(nm).join(', ')}</td><td class="fi-muted">${x.n} accounts</td></tr>`).join('')}</tbody></table></div>` : ''}

          <div class="fi-h">👀 Checkout attempts (${mon.attempts.length}) <button class="fi-btn ghost" style="margin-left:8px" onclick="fiClearStale()">Remove abandoned attempts</button></div>
          <p class="fi-note">Every time someone opens checkout on a way to pay. "Abandoned" means the code expired after ${mon.intentHours} hours without a payment being submitted. If money with that code arrives anyway, record it in the Ledger.</p>
          ${mon.attempts.length ? `<div class="fi-scroll"><table class="fi-table"><thead><tr><th>Opened</th><th>Subscriber</th><th>For</th><th>Method</th><th style="text-align:right">Exact amount</th><th>Code</th><th>State</th><th>You were emailed</th></tr></thead><tbody>
            ${mon.attempts.slice(0, 300).map((a) => `<tr><td>${when(a.created_at)}</td><td>${nm(a.username)}</td><td>${esc(itemName(a.item))}</td><td>${esc(a.method)}</td><td class="n">${money(a.amount, a.currency)}</td><td class="fi-ref"><b>${esc(a.code)}</b></td>
              <td><span class="fi-pill ${a.status === 'Used' ? 'Verified' : a.status === 'Open' ? 'Submitted' : 'Refunded'}">${a.status === 'Used' ? 'submitted #' + a.payment_id : a.status === 'Open' ? 'open' : 'abandoned'}</span></td>
              <td>${a.notified_at ? '✓ ' + ago(a.notified_at) : '<span class="fi-muted">grouped with an earlier one</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="fi-note">No attempts in this range.</p>'}

          <div class="fi-h">📬 Automated emails (${mon.emails.length})</div>
          <div class="fi-kpis">${Object.entries(mon.emailStats).map(([k, v]) => kpi(esc(k), `${v.sent} sent`, v.failed ? 'warn' : '', v.failed ? `· ${v.failed} not sent` : '')).join('') || '<p class="fi-note">No emails in this range.</p>'}</div>
          <div class="fi-bar-row"><select onchange="fiMailFilter(this.value)">${[['all', 'All emails'], ['failed', 'Not sent only'], ['payment', 'Payment emails only'], ['followup', 'Sign-up follow-ups only'], ['learner', 'Learner emails only']].map(([k, l]) => `<option value="${k}"${k === mailFilter ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
          ${(() => { const list = mon.emails.filter((e) => mailFilter === 'failed' ? !e.ok : mailFilter === 'payment' ? /^payment/.test(e.kind) : mailFilter === 'followup' ? /^followup/.test(e.kind) : mailFilter === 'learner' ? /^learner/.test(e.kind) : true).slice(0, 300);
            return list.length ? `<div class="fi-scroll"><table class="fi-table"><thead><tr><th>When</th><th>Kind</th><th>To</th><th>About</th><th>Status</th></tr></thead><tbody>
            ${list.map((e) => `<tr><td>${when(e.sent_at)}</td><td>${esc(e.kind)}</td><td class="fi-ref">${esc(e.to_addr || '—')}</td><td>${e.username ? nm(e.username) + '<br>' : ''}<span class="fi-muted">${esc(e.subject || '')}${e.ref ? ' · ' + esc(e.ref) : ''}</span></td>
              <td>${e.ok ? '<span class="fi-pill Verified">✓ sent</span>' : `<span class="fi-pill Rejected">not sent</span><br><span class="fi-muted">${esc(e.error || '')}</span>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="fi-note">Nothing here.</p>'; })()}

          <div class="fi-h">🧹 Who holds access (${mon.access.length})</div>
          <p class="fi-note">Every open Suite and Full Suite access, and what is behind it. <b>Remove</b> closes that Suite for them (the same as Program Access → Revoke: it also reaches the program's own records; the Full Suite is closed in the Admin Dashboard's way). They can pay or ask again later.</p>
          <div class="fi-bar-row"><select onchange="fiAccFilter(this.value)">${[['review', `Needs a look (${new Set([...noBack, ...quiet, ...mailBad]).size})`], ['granted', `No payment behind it (${noBack.length})`], ['quiet', `Not seen in ${staleDays}+ days (${quiet.length})`], ['mail', `Paid, unlock email not sent (${mailBad.length})`], ['all', `All (${mon.access.length})`]].map(([k, l]) => `<option value="${k}"${k === accFilter ? ' selected' : ''}>${l}</option>`).join('')}</select>
            <label class="fi-muted">Not seen for <input type="number" min="1" max="365" value="${staleDays}" style="width:70px" onchange="fiStaleDays(this.value)"> days</label></div>
          ${(() => { const pick = { review: (a) => noBack.includes(a) || quiet.includes(a) || mailBad.includes(a), granted: (a) => noBack.includes(a), quiet: stale, mail: (a) => mailBad.includes(a), all: () => true }[accFilter] || (() => true);
            const list = mon.access.filter(pick).sort((a, b) => hours(b.lastSeen) - hours(a.lastSeen)).slice(0, 500);
            return list.length ? `<div class="fi-scroll"><table class="fi-table"><thead><tr><th>Subscriber</th><th>Suite</th><th>Behind it</th><th>Opened</th><th>Last seen</th><th>Unlock email</th><th></th></tr></thead><tbody>
            ${list.map((a) => `<tr><td>${nm(a.username)}${a.hasEmail ? '' : '<br><span class="fi-muted">no email on account</span>'}</td><td>${esc(itemName(a.item))}${a.status === 'Passed' ? '<br><span class="fi-muted">completed</span>' : ''}</td>
              <td>${a.source === 'paid' ? `<span class="fi-pill Verified">paid #${a.paymentId}${a.viaFullSuite ? ' (Full Suite)' : ''}</span><br><span class="fi-muted">${esc(a.methods)}</span>` : a.source === 'free' ? '<span class="fi-pill Refunded">🎁 free promo</span>' : `<span class="fi-pill Submitted">no payment</span><br><span class="fi-muted">granted by ${esc(a.decided_by || 'unknown')}</span>`}</td>
              <td>${when(a.decided_at)}</td><td>${stale(a) ? `<b style="color:#b42318">${ago(a.lastSeen)}</b>` : ago(a.lastSeen)}</td>
              <td>${a.source !== 'paid' ? '<span class="fi-muted">—</span>' : a.unlockEmail ? (a.unlockEmail.ok ? '✓ sent ' + ago(a.unlockEmail.at) : `<span class="fi-pill Rejected">not sent</span><br><span class="fi-muted">${esc(a.unlockEmail.error || '')}</span>`) : '<span class="fi-muted">none recorded</span>'}</td>
              <td class="act"><button class="fi-btn no" onclick="fiRemoveAccess('${esc(a.username)}','${esc(a.item)}')">Remove</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="fi-note">Nothing here.</p>'; })()}`;
    }
    async function loadMonitor() {
        try { const d = await (await fetch('/api/payment-monitor?days=' + monDays, { credentials: 'include', cache: 'no-store' })).json(); mon = d && d.success ? d : { error: (d && d.error) || 'Could not load the monitor.' }; }
        catch (e) { mon = { error: 'Could not load the monitor.' }; }
        if (tab === 'monitor') render();
    }
    window.fiMonDays = (d) => { monDays = d; mon = null; render(); loadMonitor(); };
    window.fiAccFilter = (v) => { accFilter = v; render(); };
    window.fiMailFilter = (v) => { mailFilter = v; render(); };
    window.fiStaleDays = (v) => { staleDays = Math.min(365, Math.max(1, parseInt(v, 10) || 30)); render(); };
    window.fiClearFlag = async (u) => { if (!confirm(`Clear the flag on ${u}? Their rejection count goes back to 0 and they can pay again.`)) return;
        try { await api({ action: 'CLEAR_FLAG', username: u }); await Promise.all([load(), loadMonitor()]); } catch (e) { alert(e.message); } };
    window.fiClearStale = async () => { if (!confirm('Remove every abandoned (expired, never submitted) checkout attempt from the monitor? Payments are not touched.')) return;
        try { const r = await api({ action: 'CLEAR_STALE' }); await loadMonitor(); alert(r.removed + ' abandoned attempt(s) removed.'); } catch (e) { alert(e.message); } };
    window.fiRemoveAccess = async (u, item) => {
        if (!confirm(`Remove ${itemName(item)} from ${u}? They lose access at once (their records stay; Program Access → Grant gives it back).`)) return;
        try {
            const suite = item === 'suite';
            const r = await fetch(suite ? '/api/unlocks' : '/api/topics', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(suite ? { action: 'DECIDE_SUITE', username: u, status: 'Revoked' } : { action: 'DENY', topicKey: item.slice(6), traineeUsername: u }) });
            const out = await r.json().catch(() => ({}));
            if (!r.ok || !out.success) throw new Error(out.error || 'That did not work.');
            await loadMonitor(); if (typeof window.loadProgramAccess === 'function') window.loadProgramAccess();
        } catch (e) { alert(e.message); }
    };

    function render() {
        const box = document.getElementById('finance-panel');
        if (!box) return;
        if (!data) { box.innerHTML = ''; return; }
        const tabs = [['overview', 'Overview'], ['ledger', 'Ledger'], ['prices', 'Suite prices'], ['settings', 'Payment methods'], ['monitor', '🛡 Monitor'], ['promo', '🎁 Promo'], ['funnel', '📈 Funnel']];
        box.innerHTML = `<div class="fi-wrap"><div class="fi-head"><div><h3>Finance</h3><p>GCash, GoTyme, bank, Wise and PayPal payments, verified by you. Master Account only.</p></div>
            <div class="fi-tabs">${tabs.map(([k, n]) => `<button type="button" aria-pressed="${k === tab}" onclick="fiTab('${k}')">${n}${k === 'overview' && data.summary.pending ? ` (${data.summary.pending})` : ''}</button>`).join('')}</div></div>
          <div class="fi-body">${{ overview, ledger, prices, settings, monitor: monitorTab, promo: promoTab, funnel: funnelTab }[tab]()}</div></div>`;
        document.querySelectorAll('#finance-panel input[data-qr]').forEach((f) => f.onchange = () => readQr(f.dataset.qr, f.files[0]));
    }

    const pendingQr = {};
    function readQr(way, file) {
        if (!file) return;
        const img = new Image(), url = URL.createObjectURL(file);
        img.onload = () => {
            const side = Math.min(640, Math.max(img.width, img.height)), k = side / Math.max(img.width, img.height);
            const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
            let out = c.toDataURL('image/png'); if (out.length > 380000) out = c.toDataURL('image/jpeg', 0.9);
            pendingQr[way] = out; const pv = document.getElementById('fi-qr-' + way); pv.src = out; pv.style.display = '';
            URL.revokeObjectURL(url); say('fi-s-msg', 'QR ready: press Save payment details.', true);
        };
        img.onerror = () => say('fi-s-msg', 'That file is not an image.');
        img.src = url;
    }

    async function load() {
        const box = document.getElementById('finance-panel');
        if (!box) return;
        loadPromo();   // (beside the ledger, not after it)
        try {
            const [r, t, idx] = await Promise.all([
                fetch('/api/payments?view=ledger', { credentials: 'include', cache: 'no-store' }).then(async (x) => ({ ...(await x.json().catch(() => ({ success: false, error: 'Finance could not load.' }))), status: x.status })),
                topics.length ? null : window.topicsOnce().catch(() => null),
                lessons.length ? null : window.lessonIndexOnce()
            ]);
            // not the Master Account: nothing to show. Anything else that went wrong says so, with a way to try again.
            if (r && !r.success && r.status === 403) { data = null; box.innerHTML = ''; return; }
            if (!r || !r.success) throw new Error((r && r.error) || 'Finance could not load.');
            if (t && t.success) topics = (t.topics || []).filter((x) => !['FLASH CARDS', 'HANDOUTS'].includes(x.key));
            if (idx) lessons = (Array.isArray(idx) ? idx : []).slice().sort((a, b) => String(a.title).localeCompare(String(b.title), undefined, { numeric: true }));
            data = r;
            const bd = document.getElementById('fin-pending-badge'); if (bd) bd.textContent = data.summary && data.summary.pending ? data.summary.pending : '';
            render();
        } catch (e) { box.innerHTML = '<p class="fi-msg bad" role="alert">Finance could not load just now. ' + esc(e.message) + '</p><p><button type="button" class="fi-btn gold" onclick="fiReload()">Try again</button></p>'; }
    }
    const badge = () => fetch('/api/payments?view=ledger', { credentials: 'include', cache: 'no-store' }).then((x) => x.json()).then((r) => {
        const bd = document.getElementById('fin-pending-badge'); if (bd && r && r.success) bd.textContent = r.summary && r.summary.pending ? r.summary.pending : '';
    }).catch(() => {});
    window.fiReload = () => load();

    const markMenu = (k) => document.querySelectorAll('#admin-nav [data-open]').forEach((b) => { if (/^fin-/.test(b.dataset.open)) b.classList.toggle('active', b.dataset.open === 'fin-' + k); });
    window.fiTab = (k) => { tab = k; render(); markMenu(k); if (k === 'funnel') loadFunnel(); if (k === 'monitor') loadMonitor(); };
    window.fiFilter = (v) => { filter = v; render(); };
    window.fiSearch = (v) => { search = v; render(); const el = document.querySelector('.fi-bar-row input[type=search]'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
    window.fiAct = async (action, id) => {
        const p = data.ledger.find((x) => x.id === id) || {};
        const what = `${money(p.amount, p.currency)} from ${p.username} (${p.reference || 'no reference'})`;
        let note = '';
        if (action === 'VERIFY' && !confirm(`Verify ${what}?\n\nCheck the reference in your GCash, GoTyme, bank, Wise or PayPal app first. This unlocks ${itemName(p.item)} for them.`)) return;
        if (action === 'REJECT') { note = prompt(`Reject ${what}? Why (shown in the ledger)`, 'No matching payment found'); if (note === null) return; }
        if (action === 'REFUND') { note = prompt(`Refund ${what}? This locks ${itemName(p.item)} again. Note:`, 'Refunded'); if (note === null) return; }
        try { const out = await api({ action, id, note }); if (out && out.warning) alert(out.warning); await load(); if (tab === 'monitor') loadMonitor(); if (typeof window.loadUnlocks === 'function') window.loadUnlocks(); }
        catch (e) { alert(e.message); }
    };
    let recording = false;
    window.fiRecord = async () => {
        const v = (id) => document.getElementById(id).value;
        if (recording) return; recording = true;   // (a double press is one payment)
        try {
            await api({ action: 'RECORD', username: v('fi-r-user').trim(), item: v('fi-r-item'), currency: v('fi-r-cur'), amount: v('fi-r-amt'), method: v('fi-r-method'), reference: v('fi-r-ref'), note: v('fi-r-note') });
            await load(); say('fi-r-msg', 'Payment recorded and unlocked.', true);
        } catch (e) { say('fi-r-msg', e.message); } finally { recording = false; }
    };
    window.fiPrice = async (item, id) => {
        try { const val = (k) => document.getElementById(id + '-' + k).value;
            const r = await api({ action: 'SET_PRICE', item, php: val('php'), usd: val('usd'), phpWas: val('phpwas'), usdWas: val('usdwas') });
            data.prices[item] = { php: r.php, usd: r.usd, phpWas: r.phpWas, usdWas: r.usdWas }; say(id + '-msg', 'Saved', true); }
        catch (e) { say(id + '-msg', e.message); }
    };
    window.fiSettings = async () => {
        const body = { action: 'SET_SETTINGS', payeeName: document.getElementById('fi-s-payee').value, paymentsNote: document.getElementById('fi-s-note').value };
        WAYS.forEach(([k]) => { body[k] = {}; if (pendingQr[k] !== undefined) body[k].qr = pendingQr[k]; });
        document.querySelectorAll('#finance-panel input[data-w]').forEach((i) => { body[i.dataset.w][i.dataset.f] = i.value; });
        try { const r = await api(body); data.settings = r.settings; WAYS.forEach(([k]) => delete pendingQr[k]); render(); say('fi-s-msg', 'Payment details saved.', true); }
        catch (e) { say('fi-s-msg', e.message); }
    };
    window.fiClearQr = (k) => { pendingQr[k] = ''; const pv = document.getElementById('fi-qr-' + k); if (pv) pv.style.display = 'none'; say('fi-s-msg', 'QR removed: press Save payment details.', true); };
    window.fiCsv = () => {
        const cols = ['id', 'submitted_at', 'decided_at', 'decided_by', 'username', 'payer_name', 'sender_account', 'item', 'item_label', 'currency', 'amount', 'method', 'intent_code', 'reference', 'promo', 'status', 'refunded_part', 'note'];
        const cell = (v) => { const t = String(v == null ? '' : v); return /[",\n]/.test(t) || /^[=+\-@]/.test(t) ? '"' + (/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"' : t; };
        const lines = [cols.join(',')].concat(data.ledger.map((p) => cols.map((c) => cell(c === 'amount' || c === 'refunded_part' ? (p[c] ? (p[c] / 100).toFixed(2) : (c === 'amount' ? '0.00' : '')) : p[c])).join(',')));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
        a.download = 'virtual-circle-payments-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };

    function boot() {
        if (!document.getElementById('finance-panel')) return;
        const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        const orig = window.loadProgramAccess;
        if (typeof orig === 'function') window.loadProgramAccess = async function () { const r = await orig.apply(this, arguments); if (data && arguments[0] !== 'nav') load(); return r; };   // (an access change can change what is behind it here)
        // the Finance panel of the admin dashboard, on the tab asked for (mc-directory.js's Finance rows, /core.html#finance-monitor)
        window.openFinance = (k) => {
            if (typeof window.mcGo === 'function') window.mcGo('finance');
            markMenu(k || 'overview');
            if (data) { window.fiTab(k || 'overview'); load(); }   // (shown at once, then anything newer)
            else { tab = k || 'overview'; load().then(() => { if (data && tab === (k || 'overview')) window.fiTab(tab); }); }
        };
        // the payments waiting to be checked, counted on the menu from the start (the Master Account only: nobody else is asked)
        // (a moment later, and the count alone, unless Finance is what opened: the panel itself is read when it is opened)
        if (typeof PortalNav !== 'undefined' && PortalNav.isMasterView()) setTimeout(() => { if (!data) badge(); }, 1500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
