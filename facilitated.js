// 🧑‍🏫 "Learn with a facilitator" on the Training Hub: a trainee picks a Saturday or Sunday hour, we accept, they pay the fee at the
// normal checkout (checkout.js), and the session is confirmed. /api/facilitated decides everything; this only shows it.
// window.VCFacilitated = { mount(element) }
(function () {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const peso = (m) => '₱' + (m / 100).toLocaleString('en-US');
    const hour = (h) => (h % 12 || 12) + ':00 ' + (h < 12 ? 'AM' : 'PM');
    const dayOf = (d, o) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
    let box = null, data = null, day = '', time = null, asking = false;
    const CSS = `
    .fa{margin:26px 0 8px;padding:22px;border-radius:20px;background:#fff;border:1px solid #dfe3f3;box-shadow:0 8px 26px rgba(15,27,77,.07);color:#0f1b4d}
    .fa h2{margin:0 0 6px;font:800 22px/1.25 var(--font-display,'Outfit',sans-serif)}
    .fa p{margin:0 0 10px;font-size:15px;line-height:1.55;color:#334155}.fa p b{color:#0f1b4d}
    .fa button,.fa .fa-a{font:700 14.5px/1.2 var(--font-body,'Plus Jakarta Sans',sans-serif);min-height:44px;padding:10px 18px;border-radius:999px;border:1.5px solid #cbd5e1;background:#fff;color:#0f1b4d;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;box-sizing:border-box}
    .fa button.go,.fa .fa-a.go{background:linear-gradient(135deg,#f5b915,#ffd24d);border-color:#f5b915}
    .fa button:disabled{opacity:.45;cursor:not-allowed;text-decoration:line-through}.fa button.go:disabled{text-decoration:none}
    .fa button[aria-pressed="true"]{background:#0f1b4d;border-color:#0f1b4d;color:#fff}
    .fa-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.fa h3{margin:14px 0 8px;font:800 15px var(--font-body,'Plus Jakarta Sans',sans-serif)}
    .fa h4{margin:0 0 6px;width:100%;font:700 13px var(--font-body,'Plus Jakarta Sans',sans-serif);color:#475569}
    .fa label{display:block;margin:0 0 12px;font-weight:700;font-size:14px}.fa input,.fa textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:11px 13px;border:1.5px solid #cbd5e1;border-radius:12px;font:500 16px var(--font-body,'Plus Jakarta Sans',sans-serif);color:#0f1b4d}
    .fa-s{border:1px solid #dfe3f3;border-radius:14px;padding:14px;margin:0 0 10px;background:#f8f9ff}.fa-s b{display:block;font-size:15.5px}.fa-s p{margin:4px 0 8px}
    .fa-msg{min-height:20px;font-weight:700;font-size:14px;margin:10px 0 0}.fa-msg.bad{color:#b42318}.fa-msg.good{color:#127a52}`;

    async function api(body) {
        const r = await fetch('/api/facilitated', { credentials: 'include', cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.success) throw new Error(d.error || 'That did not work. Please try again.');
        return d;
    }
    const by = (iso) => new Date(iso).toLocaleString('en-US', { timeZone: 'Asia/Manila', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    function one(s) {
        const fee = peso(data.fee);
        const words = s.status === 'Requested' ? 'Sent. We will email you when it is accepted. Nothing to pay yet.'
            : s.status === 'Accepted' ? (s.paying ? 'We are checking your payment. We will email you when it is confirmed.' : `Accepted! Pay ${fee} by ${by(s.payBy)} (Manila time) to confirm your place.`)
            : s.status === 'Confirmed' ? (s.link ? 'Confirmed. See you there!' : 'Confirmed. We will email you the link to join.')
            : s.status === 'Declined' ? 'We can\'t do this time.' : s.status === 'Expired' ? 'This request ran out of time. You can ask for another date.' : 'Cancelled.';
        return `<div class="fa-s"><b>${esc(s.when)}</b><p>${esc(s.topic)}</p><p>${esc(words)}${s.reason ? ' ' + esc(s.reason) : ''}</p><div class="fa-row" style="margin:0">
            ${s.status === 'Accepted' && !s.paying ? `<button type="button" class="go" data-pay="${s.id}">Pay ${fee}</button>` : ''}
            ${s.link ? `<a class="fa-a go" href="${esc(s.link)}" target="_blank" rel="noopener noreferrer">Join the session</a>` : ''}
            ${s.calendar ? `<a class="fa-a" href="${esc(s.calendar)}" target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>` : ''}
            ${(s.status === 'Requested' || s.status === 'Accepted') && !s.paying ? `<button type="button" data-cancel="${s.id}">Cancel this request</button>` : ''}</div></div>`;
    }
    function form() {
        const months = {}; for (const d of data.days) (months[d.slice(0, 7)] = months[d.slice(0, 7)] || []).push(d);
        const full = (d) => data.times.every((h) => data.taken.includes(d + '|' + h));
        return `<h3>1. Choose a Saturday or Sunday</h3>${Object.values(months).map((ds) => `<div class="fa-row"><h4>${dayOf(ds[0], { month: 'long', year: 'numeric' })}</h4>${ds.map((d) => `<button type="button" data-day="${d}" aria-pressed="${d === day}"${full(d) ? ' disabled' : ''}>${dayOf(d, { weekday: 'short' })} ${Number(d.slice(8))}</button>`).join('')}</div>`).join('')}
            ${day ? `<h3>2. Choose a time (Manila time, one hour)</h3><div class="fa-row">${data.times.map((h) => { const t = data.taken.includes(day + '|' + h); return `<button type="button" data-hour="${h}" aria-pressed="${h === time}"${t ? ' disabled title="Taken"' : ''}>${hour(h)}</button>`; }).join('')}</div>` : ''}
            ${day && time !== null ? `<h3>3. Tell us what you need</h3><form id="fa-form"><label>What would you like help with?<input id="fa-topic" required minlength="3" maxlength="120" placeholder="For example: practice calls, or Lien lesson 2"></label>
            <label>Anything else we should know? (optional)<textarea id="fa-note" maxlength="600" rows="3"></textarea></label>
            <p>You pay the <b>${peso(data.fee)}</b> fee only after we accept your date.</p><button type="submit" class="go">Send my request</button></form>` : ''}`;
    }
    function render(msg, good) {
        const live = data.mine.filter((s) => !s.past && ['Requested', 'Accepted', 'Confirmed'].includes(s.status)), last = data.mine.filter((s) => !s.past && ['Declined', 'Expired', 'Cancelled'].includes(s.status)).slice(0, live.length ? 0 : 1);
        const keep = { t: (document.getElementById('fa-topic') || {}).value || '', n: (document.getElementById('fa-note') || {}).value || '' };
        box.innerHTML = `<section class="fa" id="facilitated" aria-labelledby="fa-h"><h2 id="fa-h">Learn with a facilitator</h2>
            <p>Your lessons are self-paced. If you would like live help, you can request a one-hour session with a facilitator. <b>Saturdays and Sundays only. ${peso(data.fee)} for each session</b>, on top of your Suite.</p>
            ${live.concat(last).map(one).join('')}
            ${asking ? form() + '<p style="margin:12px 0 0"><button type="button" data-close="1">Close</button></p>' : live.length < 2 ? `<button type="button" class="${live.length ? '' : 'go'}" data-ask="1">${live.length ? 'Request another session' : 'Request a session'}</button>` : ''}
            <p class="fa-msg ${good ? 'good' : 'bad'}" role="status">${esc(msg || '')}</p></section>`;
        if (document.getElementById('fa-topic')) { document.getElementById('fa-topic').value = keep.t; document.getElementById('fa-note').value = keep.n; }
    }
    async function reload(msg, good) { data = await api(); render(msg, good); }
    async function click(e) {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        const d = b.dataset;
        if (d.ask) { asking = true; render(); }
        else if (d.close) { asking = false; day = ''; time = null; render(); }
        else if (d.day) { day = d.day; if (data.taken.includes(day + '|' + time)) time = null; render(); }
        else if (d.hour) { time = Number(d.hour); render(); }
        else if (d.pay) { if (window.VCCheckout) { await window.VCCheckout.load(true); window.VCCheckout.open('session:' + d.pay, 'Facilitated session', () => reload()); } }
        else if (d.cancel) { if (!confirm('Cancel this session request?')) return; b.disabled = true;
            try { await api({ action: 'CANCEL', id: Number(d.cancel) }); await reload('Your request is cancelled.', true); } catch (x) { render(x.message); } }
    }
    async function send(e) {
        if (e.target.id !== 'fa-form') return;
        e.preventDefault();
        const b = e.target.querySelector('button'); b.disabled = true;
        try {
            await api({ action: 'REQUEST', day, hour: time, topic: document.getElementById('fa-topic').value, note: document.getElementById('fa-note').value });
            asking = false; day = ''; time = null;
            await reload('Your request is sent. We will email you when it is accepted.', true);
        } catch (x) { try { data = await api(); } catch (y) { /* keep what we have */ } if (data.taken.includes(day + '|' + time)) time = null; render(x.message); }
    }
    window.VCFacilitated = {
        async mount(el) {
            if (!el || box) return;
            try { data = await api(); } catch (e) { return; }   // (signed out: nothing to show)
            box = el; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
            box.addEventListener('click', click); box.addEventListener('submit', send);
            render();
            if (location.hash === '#facilitated') document.getElementById('facilitated').scrollIntoView({ block: 'start' });
        }
    };
})();
