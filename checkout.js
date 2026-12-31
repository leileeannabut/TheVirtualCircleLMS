// 💰 Checkout (functions/api/payments.js): payment is per Suite. A subscriber pays for a Suite or the Full Suite straight to the
// Master Account: GCash, GoTyme or bank transfer (QR) in pesos, Wise or PayPal in dollars, then types the reference from the receipt.
// 🛡 Each way to pay gets its own payment code and exact amount (₱499.37) from the server (START): the subscriber sends that
// exact amount with the code in the message, then gives the reference, the account they paid from and a receipt screenshot.
// 🌐 When PayMongo is switched on (PAYMONGO_ENABLED=1 with its key: functions/api/paymongo.js), "Pay online" comes first: the subscriber pays on PayMongo's secure
// page (GCash, Maya, card, GrabPay) and the Suite unlocks by itself, with nothing to type.
// Account details are shown masked (the server never sends them in full). A payment made with a typed reference (GCash QR, GoTyme,
// bank, Wise, PayPal) cannot be confirmed by a machine, so the Master Account is emailed at once, checks it by hand and confirms it;
// the Suite then unlocks, and the Suites page (programs.html) shows it opening without a refresh.
// 🎁 A trainee's prices are their own (functions/_promo.js): after their best offer (a referral's 50% off, a referral reward, the
// launch promo). A Suite that is free for them opens a "Claim it free" panel instead of the payment steps (promo.js VCPromo.claim).
// window.VCCheckout = { load() → the payments data, priceOf(item), pendingFor(item), open(item, title, onDone) }
(function () {
    if (window.VCCheckout) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = (minor, cur) => minor ? (cur === 'USD' ? '$' : '₱') + (minor / 100).toLocaleString('en-US', { minimumFractionDigits: minor % 100 ? 2 : 0, maximumFractionDigits: 2 }) : '';
    let data = null, loading = null, sheet = null, current = null;
    // 📈 the sales funnel (funnel.js): checkout opened, payment submitted, a free Suite claimed (never in the way)
    const track = (step) => { try { if (window.VCFunnel) window.VCFunnel.track(step); } catch (e) { /* ignore */ } };

    async function load(force) {
        if (data && !force) return data;
        if (loading && !force) return loading;
        loading = fetch('/api/payments', { credentials: 'include', cache: 'no-store' }).then((r) => r.json()).then((d) => { data = d && d.success ? d : null; loading = null; return data; })
            .catch(() => { loading = null; return null; });
        return loading;
    }
    const isSession = (item) => String(item || '').startsWith('session:');   // a facilitated session's fee (facilitated.js): confirmed, not unlocked
    const priceOf = (item) => (data && data.prices && data.prices[isSession(item) ? 'session' : item]) || null;
    const pendingFor = (item) => !!(data && (data.mine || []).some((p) => p.item === item && p.status === 'Submitted'));
    const label = (item) => { const p = priceOf(item); return p ? [money(p.php, 'PHP'), money(p.usd, 'USD')].filter(Boolean).join(' · ') : ''; };
    // the same, as HTML: a discounted price shows its original struck through (<s>₱499</s> ₱299)
    const was = (now, before, cur) => before && before > now ? `<s class="co-was">${money(before, cur)}</s> ` : '';
    const off = (now, before) => before && now && before > now ? `<span class="co-off">${Math.round((1 - now / before) * 100)}% off</span>` : '';
    const labelHtml = (item) => { const p = priceOf(item); if (p && p.free) return `${p.phpWas ? `<s class="co-was">${money(p.phpWas, 'PHP')}</s> ` : ''}Free 🎁`;
        return p ? [p.php ? was(p.php, p.phpWas, 'PHP') + money(p.php, 'PHP') : '', p.usd ? was(p.usd, p.usdWas, 'USD') + money(p.usd, 'USD') : ''].filter(Boolean).join(' · ') : ''; };
    const promoNote = (p) => p && p.promo ? `<p class="co-promo">🎁 ${esc(p.promo.label)}</p>` : '';

    const CSS = `
    #vc-co{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(15,27,77,.55);backdrop-filter:blur(6px)}
    #vc-co.open{display:flex}
    .co-panel{width:100%;max-width:520px;max-height:calc(100vh - 32px);overflow:auto;background:#fff;border-radius:22px;box-shadow:0 30px 80px rgba(15,27,77,.35);font-family:var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);color:var(--tvc-ink,#0f1b4d)}
    .co-top{position:relative;padding:22px 24px 18px;background:linear-gradient(135deg,#0f1b4d,#2545d3);color:#fff;border-radius:22px 22px 0 0}
    .co-top small{display:block;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--tvc-gold,#f5b915)}
    .co-top h2{margin:6px 40px 0 0;font:800 22px/1.2 var(--font-display,'Outfit',sans-serif)}
    .co-x{position:absolute;top:16px;right:16px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:16px;cursor:pointer}
    .co-body{padding:20px 24px 24px}
    .co-cur{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
    .co-ways{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 16px}
    .co-ways button{border:1.5px solid var(--tvc-line,#e4e2f0);background:#fff;border-radius:999px;padding:8px 14px;font:800 13px var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);cursor:pointer;color:inherit}
    .co-ways button[aria-pressed="true"]{background:var(--tvc-ink,#0f1b4d);border-color:var(--tvc-ink,#0f1b4d);color:#fff}
    .co-lock{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;color:#127a52;margin:0 0 10px}
    .co-cur button{border:1.5px solid var(--tvc-line,#e4e2f0);background:#fff;border-radius:14px;padding:12px;font:inherit;cursor:pointer;text-align:left;color:inherit}
    .co-cur button b{display:block;font:800 22px var(--font-display,'Outfit',sans-serif)}
    .co-cur button b s,.co-was{font-weight:600;opacity:.6;text-decoration-thickness:2px}.co-cur button b s{font-size:15px;margin-right:4px}
    .co-off,.co-cur button .co-off{display:inline-block;margin-left:6px;padding:2px 7px;border-radius:999px;background:#127a52;color:#fff;font:800 10px var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);vertical-align:middle}
    .co-cur button span{font-size:12px;font-weight:700;color:var(--tvc-muted,#5b6178)}
    .co-cur button .co-off{color:#fff;font-size:10px;font-weight:800}
    .co-cur button[aria-pressed="true"]{border-color:var(--tvc-blue,#2545d3);box-shadow:0 0 0 3px rgba(37,69,211,.15);background:#f5f7ff}
    .co-cur button:disabled{opacity:.4;cursor:not-allowed}
    .co-step{display:flex;gap:12px;margin:0 0 14px}
    .co-n{flex:none;width:26px;height:26px;border-radius:50%;background:var(--tvc-gold,#f5b915);color:#0f1b4d;font-weight:800;font-size:13px;display:grid;place-items:center}
    .co-step p{margin:2px 0 0;font-size:14px;line-height:1.55}
    .co-gcash{display:flex;gap:16px;align-items:center;padding:14px;border-radius:16px;background:#f5f7ff;border:1px solid #dfe5ff;margin:0 0 14px}
    .co-gcash img{width:200px;height:200px;object-fit:contain;border-radius:10px;background:#fff;flex:none}
    .co-gcash dl{margin:0;font-size:13px}.co-gcash dt{color:var(--tvc-muted,#5b6178);font-weight:700;font-size:11px;letter-spacing:.06em;text-transform:uppercase}
    .co-gcash dd{margin:0 0 8px;font-weight:800;font-size:16px}
    .co-copy{border:0;background:none;color:var(--tvc-blue,#2545d3);font:700 12px var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);cursor:pointer;padding:0 0 0 6px}
    .co-field{display:block;margin:0 0 12px}.co-field span{display:block;font-size:12px;font-weight:800;margin-bottom:6px}
    .co-field input{width:100%;box-sizing:border-box;padding:12px 14px;border:1.5px solid var(--tvc-line,#e4e2f0);border-radius:12px;font:600 16px var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);color:inherit}
    .co-field input:focus{outline:none;border-color:var(--tvc-blue,#2545d3);box-shadow:0 0 0 3px rgba(37,69,211,.15)}
    .co-go{width:100%;border:0;border-radius:999px;padding:15px;font:800 16px var(--font-body,'Plus Jakarta Sans',system-ui,sans-serif);background:linear-gradient(135deg,#f5b915,#ffd24d);color:#0f1b4d;cursor:pointer}
    .co-go:disabled{opacity:.5;cursor:wait}
    .co-link{display:inline-block;margin-top:4px;padding:10px 16px;border-radius:999px;background:#0f1b4d;color:#fff;text-decoration:none;font-weight:800;font-size:14px}
    .co-msg{min-height:20px;margin:10px 0 0;font-size:13px;font-weight:700}.co-msg.bad{color:#b42318}.co-msg.good{color:#127a52}
    .co-fine{font-size:12px;color:var(--tvc-muted,#5b6178);margin:12px 0 0;line-height:1.5}
    .co-exact{position:relative;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:#fff6cf;border:1.5px solid #f2d98a}
    .co-exact.code{background:#f5f7ff;border-color:#dfe5ff}
    .co-exact span{display:block;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--tvc-muted,#5b6178)}
    .co-exact>b{font:800 26px/1.2 var(--font-display,'Outfit',sans-serif);letter-spacing:.02em}
    .co-exact small{display:block;margin-top:4px;font-size:12px;line-height:1.45;color:var(--tvc-muted,#5b6178)}
    .co-field input[type=file]{padding:9px;font-size:13px}
    .co-promo{margin:0 0 12px;padding:8px 12px;border-radius:12px;background:#ecfdf3;color:#127a52;font-size:13px;font-weight:800}
    .co-done{text-align:center;padding:10px 0}.co-done b{display:block;font:800 20px var(--font-display,'Outfit',sans-serif);margin:8px 0}
    @media (max-width:480px){.co-gcash{flex-direction:column;text-align:center}.co-top h2{font-size:19px}}`;

    function build() {
        const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        sheet = document.createElement('div'); sheet.id = 'vc-co';
        sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'co-title');
        sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('.co-x')) close(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('open')) close(); });
        document.body.appendChild(sheet);
    }
    function close() { if (sheet) sheet.classList.remove('open'); }

    const WAYS = { PHP: ['online', 'gcash', 'gotyme', 'bank'], USD: ['wise', 'paypal'] };
    const WAY_NAME = { online: 'Pay online', gcash: 'GCash', gotyme: 'GoTyme', bank: 'Bank transfer', wise: 'Wise', paypal: 'PayPal' };
    const ways = (cur) => WAYS[cur].filter((k) => data && data.settings && (k === 'online' ? data.settings.online && !(current && isSession(current.item)) : data.settings.methods && data.settings.methods[k]));
    // a PayPal.me link can carry the amount (paypal.me/name/49USD)
    const payLink = (k, m, amount) => k === 'paypal' && /^https:\/\/(www\.)?paypal\.me\/[^/?#]+\/?$/i.test(m.link) ? m.link.replace(/\/?$/, '/') + (amount / 100).toFixed(2) + 'USD' : m.link;

    function top(title) {
        return `<div class="co-top"><small>${current && isSession(current.item) ? 'Pay for your session' : 'Unlock the Suite'}</small><h2 id="co-title">${esc(title)}</h2><button type="button" class="co-x" aria-label="Close">✕</button></div>`;
    }
    function curButtons(p, cur) {
        return `<div class="co-cur" role="group" aria-label="Currency">
              <button type="button" data-cur="PHP" aria-pressed="${cur === 'PHP'}"${p.php && ways('PHP').length ? '' : ' disabled'}><b>${p.php ? was(p.php, p.phpWas, 'PHP') : ''}${money(p.php, 'PHP') || '—'}${off(p.php, p.phpWas)}</b><span>Pesos · ${data.settings.online ? 'GCash, Maya or card' : 'GCash, GoTyme or bank'}</span></button>
              <button type="button" data-cur="USD" aria-pressed="${cur === 'USD'}"${p.usd && ways('USD').length ? '' : ' disabled'}><b>${p.usd ? was(p.usd, p.usdWas, 'USD') : ''}${money(p.usd, 'USD') || '—'}${off(p.usd, p.usdWas)}</b><span>Dollars · Wise or PayPal</span></button>
            </div>
            <div class="co-ways" role="group" aria-label="Pay with">${ways(cur).map((k) => `<button type="button" data-way="${k}" aria-pressed="${k === current.way}">${WAY_NAME[k]}</button>`).join('')}</div>`;
    }
    function wire() {
        sheet.querySelectorAll('[data-cur]').forEach((b) => b.onclick = () => { current.cur = b.dataset.cur; current.way = ways(current.cur)[0]; render(); });
        sheet.querySelectorAll('[data-way]').forEach((b) => b.onclick = () => { current.way = b.dataset.way; render(); });
    }
    // 🌐 Pay online: off to PayMongo's checkout page; it sends the subscriber back to /paid.html, which unlocks the Suite
    function renderOnline() {
        const { title, cur } = current, p = priceOf(current.item) || {}, s = (data && data.settings) || {};
        sheet.innerHTML = `<div class="co-panel">${top(title)}<div class="co-body">${promoNote(p)}${curButtons(p, cur)}
            <div class="co-step"><span class="co-n">1</span><p>Pay <b>${money(p.php, 'PHP')}</b> on PayMongo's secure page with <b>GCash, Maya, a card or GrabPay</b>.</p></div>
            <div class="co-step"><span class="co-n">2</span><p>That's it. <b>${esc(title)}</b> unlocks by itself as soon as your payment is confirmed, usually within seconds. Nothing to type, nothing to wait for.</p></div>
            <button type="button" class="co-go" id="co-go">Pay ${money(p.php, 'PHP')} securely &rarr;</button>
            <p class="co-msg" id="co-msg"></p>
            <span class="co-lock">🔒 Payments go to ${esc(s.payeeName || 'TVC Learning Suite')}, processed by PayMongo</span>
          </div></div>`;
        wire();
        sheet.querySelector('#co-go').onclick = async () => {
            const btn = sheet.querySelector('#co-go'), msg = sheet.querySelector('#co-msg');
            btn.disabled = true; msg.className = 'co-msg'; msg.textContent = 'Opening the secure payment page…';
            try {
                const r = await fetch('/api/paymongo', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'START', item: current.item }) });
                const out = await r.json().catch(() => ({}));
                if (!r.ok || !out.success || !out.url) throw new Error(out.error || 'The payment page could not be opened. Please try again.');
                track('payment_submitted');
                location.href = out.url;
            } catch (e) { msg.className = 'co-msg bad'; msg.textContent = e.message; btn.disabled = false; }
        };
    }

    // 🛡 this attempt's own payment code and exact amount (POST /api/payments START), kept while the sheet is open
    async function intentFor(item, way) {
        const k = item + '|' + way;
        current.intents = current.intents || {};
        if (current.intents[k]) return current.intents[k];
        const r = await fetch('/api/payments', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'START', item, method: WAY_NAME[way] }) });
        const out = await r.json().catch(() => ({}));
        if (!r.ok || !out.success) throw new Error(out.error || 'Payment could not be started. Please try again.');
        return (current.intents[k] = out);
    }
    const copyBtn = (v) => `<button type="button" class="co-copy" data-copy="${esc(v)}">Copy</button>`;

    async function render() {
        if (current.way === 'online') return renderOnline();
        const { item, title, cur, way } = current, p = priceOf(item) || {};
        sheet.innerHTML = `<div class="co-panel">${top(title)}<div class="co-body">${promoNote(p)}${curButtons(p, cur)}<p class="co-msg">Preparing your payment…</p></div></div>`;
        wire();
        let it;
        try { it = await intentFor(item, way); }
        catch (e) { if (current.way !== way || current.item !== item) return;
            sheet.querySelector('.co-msg').className = 'co-msg bad'; sheet.querySelector('.co-msg').textContent = e.message; return; }
        if (current.way !== way || current.item !== item) return;   // (they switched while it loaded)
        const s = (data && data.settings) || {}, m = (s.methods || {})[way] || {};
        const amount = it.amount, amt = money(amount, cur);
        const rows = [m.bank ? ['Bank', esc(m.bank)] : null, ['Pay to', esc(m.name || s.payeeName || 'TVC Learning Suite')],
            m.number ? [way === 'gcash' ? 'GCash number' : way === 'gotyme' ? 'GoTyme account number' : 'Account number', esc(m.number)] : null,
            m.routing ? ['Routing number', esc(m.routing)] : null, m.swift ? ['SWIFT / BIC', esc(m.swift)] : null].filter(Boolean);
        const link = m.link ? payLink(way, m, amount) : '';
        const app = way === 'gcash' ? 'GCash' : way === 'gotyme' ? 'GoTyme or banking' : way === 'bank' ? 'banking or GCash' : WAY_NAME[way];
        const refLabel = way === 'gcash' ? 'GCash reference number (13 digits)' : way === 'gotyme' ? 'GoTyme reference number' : way === 'wise' ? 'Wise transfer number' : way === 'bank' ? 'Bank reference / transaction number' : WAY_NAME[way] + ' transaction ID';
        const refPh = way === 'gcash' ? 'e.g. 1009 876 543 210' : way === 'wise' ? 'e.g. #123456789' : 'from your receipt';
        const senderLabel = way === 'gcash' ? 'GCash number you paid from' : way === 'gotyme' ? 'GoTyme mobile or account number you paid from' : 'Name or email of the account you paid from';
        const exp = new Date(String(it.expiresAt).replace(' ', 'T') + 'Z');
        sheet.innerHTML = `<div class="co-panel">${top(title)}
          <div class="co-body">${promoNote(p)}${curButtons(p, cur)}
            <div class="co-exact"><span>Send exactly</span><b>${amt}</b>${copyBtn((amount / 100).toFixed(2))}
              <small>Your payment's own amount${it.base && it.amount !== it.base ? ` (${money(it.base, cur)} + ${money(it.amount - it.base, cur)} so we can find it)` : ''}. Send this exact amount, centavos included.</small></div>
            <div class="co-exact code"><span>Your payment code</span><b>${esc(it.code)}</b>${copyBtn(it.code)}<small>Put it in the payment's <b>message / note / reference</b> field.${isNaN(exp) ? '' : ' It works until ' + exp.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '.'}</small></div>
            <div class="co-step"><span class="co-n">1</span><p>${m.qr ? `Scan the QR with your ${app} app and send` : link ? `Open the ${WAY_NAME[way]} link and send` : 'Send'} exactly <b>${amt}</b>${m.qr || link ? '' : ' to the account below'}, with <b>${esc(it.code)}</b> in the message.</p></div>
            <div class="co-gcash">${m.qr ? `<img src="${esc(m.qr)}" alt="${WAY_NAME[way]} QR code">` : ''}<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}<dt>Amount</dt><dd>${amt}</dd></dl></div>
            ${m.qr ? `<p class="co-fine" style="margin:-4px 0 14px"><a class="co-link" href="${esc(m.qr)}" download="${way}-qr.${/^data:image\/jpeg/.test(m.qr) ? 'jpg' : /^data:image\/webp/.test(m.qr) ? 'webp' : 'png'}">Save QR</a> Paying on this same phone? Save the QR, open your ${app} app, choose to scan a QR, then upload the saved picture.</p>` : ''}
            ${link ? `<p style="margin:-4px 0 14px 38px"><a class="co-link" href="${esc(link)}" target="_blank" rel="noopener">Pay ${amt} with ${WAY_NAME[way]} &rarr;</a></p>` : ''}
            <span class="co-lock">🔒 Payments go to ${esc(s.payeeName || 'TVC Learning Suite')}. Account details are masked for your security</span>
            <div class="co-step"><span class="co-n">2</span><p>Fill in what your receipt shows and add a screenshot of it.</p></div>
            <label class="co-field"><span>${refLabel}</span><input id="co-ref" ${way === 'gcash' ? 'inputmode="numeric" maxlength="20"' : 'maxlength="40"'} placeholder="${refPh}" autocomplete="off"></label>
            <label class="co-field"><span>${senderLabel}</span><input id="co-sender" ${way === 'gcash' || way === 'gotyme' ? 'inputmode="tel" placeholder="09XX XXX XXXX"' : 'placeholder="as it shows on the transfer"'} maxlength="80" autocomplete="off"></label>
            <label class="co-field"><span>Receipt screenshot</span><input id="co-receipt" type="file" accept="image/png,image/jpeg,image/webp"><small class="co-fine" id="co-receipt-msg" style="display:block;margin:6px 0 0"></small></label>
            <label class="co-field"><span>Name on the payment <small style="font-weight:600;color:#5b6178">(optional)</small></span><input id="co-name" autocomplete="name" maxlength="80"></label>
            <button type="button" class="co-go" id="co-go">I've paid: confirm my payment</button>
            <p class="co-msg" id="co-msg"></p>
            <p class="co-fine">🛡 This way of paying is checked by hand: every payment is checked against our own ${WAY_NAME[way]} account by its exact amount and code. A screenshot alone is not enough, and a payment we can't find is rejected and the account is flagged. ${cur === 'PHP' && s.online ? 'Want it open right away? Choose <b>Pay online</b> above: it unlocks by itself. ' : ''}${esc(s.paymentsNote || 'We usually confirm within the day. Every reference number can be used once.')}</p>
          </div></div>`;
        wire();
        sheet.querySelectorAll('[data-copy]').forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); } catch (e) { /* select it by hand */ } });
        sheet.querySelector('#co-receipt').onchange = (e) => readReceipt(e.target.files[0]);
        sheet.querySelector('#co-go').onclick = () => submit(it);
        current.receipt = '';
    }

    // the receipt, shrunk in the browser to a JPEG the server takes (under 1 MB)
    function readReceipt(file) {
        const msg = sheet.querySelector('#co-receipt-msg');
        current.receipt = '';
        if (!file) { msg.textContent = ''; return; }
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { msg.textContent = 'Choose a PNG or JPG screenshot.'; return; }
        const img = new Image(), url = URL.createObjectURL(file);
        img.onload = () => {
            const k = Math.min(1, 1400 / Math.max(img.width, img.height));
            const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
            let q = 0.85, out = c.toDataURL('image/jpeg', q);
            while (out.length > 1300000 && q > 0.4) { q -= 0.15; out = c.toDataURL('image/jpeg', q); }
            URL.revokeObjectURL(url);
            if (out.length > 1300000) { msg.textContent = 'That image is too large. Crop it to the receipt and try again.'; return; }
            current.receipt = out; msg.textContent = '✓ Receipt added';
        };
        img.onerror = () => { URL.revokeObjectURL(url); msg.textContent = 'That file is not an image.'; };
        img.src = url;
    }

    async function submit(it) {
        const btn = sheet.querySelector('#co-go'), msg = sheet.querySelector('#co-msg');
        const v = (id) => sheet.querySelector(id).value;
        const bad = (t) => { msg.className = 'co-msg bad'; msg.textContent = t; };
        if (!v('#co-ref').trim()) return bad('Type the reference number from your receipt first.');
        if (!v('#co-sender').trim()) return bad('Type the account you paid from.');
        if (!current.receipt) return bad('Add a screenshot of your receipt.');
        btn.disabled = true; msg.className = 'co-msg'; msg.textContent = 'Sending…';
        try {
            const r = await fetch('/api/payments', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'SUBMIT', item: current.item, method: WAY_NAME[current.way], code: it.code, reference: v('#co-ref'), sender: v('#co-sender'), receipt: current.receipt, payerName: v('#co-name') }) });
            const out = await r.json().catch(() => ({}));
            if (!r.ok || !out.success) throw new Error(out.error || 'That did not go through. Please try again.');
            track('payment_submitted');
            current.intents = {};
            await load(true);
            sheet.querySelector('.co-body').innerHTML = `<div class="co-done"><div style="font-size:40px">✓</div><b>Thank you! Your payment is being checked</b>
                <p class="co-fine" style="font-size:14px">We look for <b>${money(it.amount, it.currency)}</b> with code <b>${esc(it.code)}</b> in our ${WAY_NAME[current.way]} account. ${isSession(current.item) ? 'Your session is confirmed once we find it, usually within the day, and we email you.' : `<b>${esc(current.title)}</b> opens once we find it, usually within the day, and we email you. Keep this page open if you like: you will see it unlock here.`}</p>
                <button type="button" class="co-go" style="margin-top:12px" onclick="VCCheckout.close()">Done</button></div>`;
            if (typeof current.onDone === 'function') current.onDone();
        } catch (e) { bad(e.message); btn.disabled = false; }
    }

    // 🎁 a Suite that is free for this trainee: one button, no payment
    function renderFree() {
        const { title, item } = current, p = priceOf(item) || {};
        sheet.innerHTML = `<div class="co-panel">${top(title)}<div class="co-body">${promoNote(p)}
            <div class="co-done"><div style="font-size:40px">🎁</div><b>${esc(title)} is free for you</b>
            <p class="co-fine" style="font-size:14px">${p.phpWas ? `Normally ${money(p.phpWas, 'PHP')}. ` : ''}Claim it now and it unlocks straight away, nothing to pay.</p></div>
            <button type="button" class="co-go" id="co-go">Claim it free &rarr;</button><p class="co-msg" id="co-msg"></p></div></div>`;
        sheet.querySelector('#co-go').onclick = async () => {
            const btn = sheet.querySelector('#co-go'), msg = sheet.querySelector('#co-msg');
            btn.disabled = true; msg.className = 'co-msg'; msg.textContent = 'Unlocking…';
            try {
                if (!window.VCPromo) throw new Error('Please reload the page and try again.');
                await VCPromo.claim(item); track('free_claimed'); await load(true);
                sheet.querySelector('.co-body').innerHTML = `<div class="co-done"><div style="font-size:40px">✓</div><b>${esc(title)} is unlocked</b>
                    <p class="co-fine" style="font-size:14px">Enjoy, at your own pace. Share your referral link to earn more free Suites.</p>
                    <button type="button" class="co-go" style="margin-top:12px" onclick="VCCheckout.close()">Start learning</button></div>`;
                if (typeof current.onDone === 'function') current.onDone();
            } catch (e) { msg.className = 'co-msg bad'; msg.textContent = e.message; btn.disabled = false; await load(true); }
        };
    }

    // Nothing to pay with yet: offer to email the bootcamp instead of a message that only says "contact us"
    function askByEmail(why, title) {
        if (confirm(why + ' Press OK to email us about it.')) location.href = 'mailto:thevirtualcirclevabootcamp@gmail.com?subject=' + encodeURIComponent('How do I pay for ' + (title || 'a Suite') + '?');
    }
    async function open(item, title, onDone) {
        track('checkout_open');
        if (!sheet) build();
        await load();
        const p = priceOf(item);
        if (!p) { askByEmail('This Suite has no price yet.', title); return; }
        if (p.free) { current = { item, title, onDone }; renderFree(); sheet.classList.add('open'); return; }
        const cur = p.php && ways('PHP').length ? 'PHP' : p.usd && ways('USD').length ? 'USD' : '';
        if (!cur) { askByEmail('Payments are not set up yet.', title); return; }
        current = { item, title, onDone, cur, way: ways(cur)[0], intents: {} };
        render(); sheet.classList.add('open');
    }
    window.VCCheckout = { load, priceOf, pendingFor, label, labelHtml, money, open, close };
})();
