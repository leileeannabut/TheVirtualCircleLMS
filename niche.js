// 🎯 The work a trainee chose (functions/_niche.js), on the pages: the list to choose from (the Front Desk asks: front-desk.js), their
// path on the Training Hub, and the offer to unlock the Suite. The offer shows only after they pass something, says what is in the
// Suite and what it costs, closes with one press, and then stays away until the next day. No countdowns and no pressure.
// window.VCNiche = { GROUPS, name(track), choose(track), path(host, niche), offer(host, 'lesson'|'task') }
(function () {
    if (window.VCNiche) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // (the same Suites as CHOICES in functions/_niche.js: .github/scripts/niche.mjs checks it)
    const GROUPS = [
        ['Injury law firms', 'Intake, records, liens and claims', { 'STANDARD TRAINING': 'Legal VA basics', 'CM TRAINING': 'Case management', 'MEDSUM AND DEMAND': 'Medical records and demands', 'LIEN VERIFICATION': 'Checking liens', 'LIEN NEGOTIATION': 'Negotiating liens', 'HEALTH SUBRO': 'Health insurance claims', 'SETTLEMENTS CLOSING': 'Settlements and closing' }],
        ['Other law firms', 'Immigration, family, court cases and more', { 'IMMIGRATION LAW': 'Immigration', 'FAMILY LAW': 'Family law', 'LITIGATION': 'Litigation', 'ESTATE PLANNING': 'Estate planning', 'REAL ESTATE LAW': 'Real estate law', 'MASS TORT': 'Mass tort', 'INTELLECTUAL PROPERTY LAW': 'Trademarks and patents' }],
        ['Car cases', 'Lemon law, repairs and damage claims', { 'LEMON LAW': 'Lemon law', 'PROPERTY DAMAGE': 'Property damage' }],
        ['Business support', 'Executives, hiring, books and customers', { 'EA  PA TRAINING-OUTSOURCED MANP': 'Executive assistant', 'BOOKKEEPING': 'Bookkeeping', 'CUSTOMER SUPPORT': 'Customer support', 'MEDICAL VA': 'Medical office', 'RECRUITMENT AND HR': 'Recruitment and HR', 'PROJECT MANAGEMENT': 'Project management' }],
        ['Systems and automation', 'Connecting tools, Zapier, AI and better processes', { 'AUTOMATION UPSKILL': 'Zapier and automation', 'SYSTEMS INTEGRATION': 'Systems integrator', 'AGENTIC AI': 'Agentic AI', 'WEB TECH TOOLS': 'Web and tech tools', 'LEAN SIX SIGMA': 'Lean Six Sigma' }],
        ['Marketing and websites', 'Social media, funnels, search and online stores', { 'SOCIAL MEDIA MANAGEMENT': 'Social media', 'LEAD GENERATION OUTREACH': 'Lead generation', 'WEBSITE MANAGEMENT': 'Websites', 'FUNNELS SEO GEO': 'Funnels, SEO and GEO', 'ECOMMERCE': 'Online stores', 'CLIENT INTERVIEW PREP': 'Winning clients' }],
        ['Property and insurance', 'Agents, rentals and insurance offices', { 'REAL ESTATE VA': 'Real estate agents', 'INSURANCE VA': 'Insurance offices', 'PROPERTY MANAGEMENT': 'Rentals and Airbnb' }],
        ['Creative work', 'Design, video and podcasts', { 'GRAPHIC DESIGN': 'Graphic design', 'VIDEO EDITING': 'Video editing', 'PODCAST MANAGEMENT': 'Podcasts' }],
        ['More law firms', 'Work injuries, jobs, benefits, debt, business and criminal cases', { 'WORKERS COMPENSATION': 'Workers’ compensation', 'CRIMINAL DEFENSE': 'Criminal defense', 'EMPLOYMENT LAW': 'Employment law', 'SOCIAL SECURITY DISABILITY': 'Disability benefits', 'BANKRUPTCY': 'Bankruptcy', 'BUSINESS LAW': 'Business law' }]
    ];
    const name = (track) => { for (const g of GROUPS) if (Object.prototype.hasOwnProperty.call(g[2], track)) return g[2][track]; return ''; };
    const CSS = `
    .nf-path{margin:16px 0 0;padding:14px 0 0;border-top:1px solid rgba(255,255,255,.22);color:#fff;font-size:15px}
    .nf-path b.nf-h{display:block;margin:0 0 10px;font-size:15px}.nf-path ol{display:flex;flex-wrap:wrap;gap:8px 22px;margin:0;padding:0;list-style:none}
    .nf-path li{display:flex;align-items:center;gap:8px;color:#e6e9f7}.nf-path li>i{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.55);font:800 13px/1 sans-serif}
    .nf-path li.ok>i{background:#22a559;border-color:#22a559;color:#fff}.nf-path li.now{color:#fff;font-weight:800}.nf-path li.now>i{background:#f5b915;border-color:#f5b915;color:#0f1b4d}
    .nf-path>a,.nf-path>button{display:inline-block;margin-top:8px}.nf-path a,.nf-path button{color:#ffd24d;background:none;border:0;padding:8px 0;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
    @media (max-width:640px){.nf-path ol{flex-direction:column}}
    .nf-offer{position:relative;margin:18px 0 4px;padding:20px 22px;border:2px solid #f5b915;border-radius:18px;background:#fffbea;color:#0f1b4d;text-align:left;font:400 15.5px/1.5 'Plus Jakarta Sans',Arial,sans-serif}
    .nf-offer h3{margin:0 0 6px;font:800 20px/1.25 Outfit,'Plus Jakarta Sans',sans-serif;color:#0f1b4d}.nf-offer p{margin:0 0 10px;color:#334155}.nf-offer ul{margin:0 0 14px;padding:0 0 0 20px;color:#334155}
    .nf-offer .nf-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.nf-offer a.go{display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;padding:11px 20px;border-radius:999px;background:linear-gradient(135deg,#f5b915,#ffd24d);color:#0f1b4d;font-weight:800;text-decoration:none}
    .nf-offer button{min-height:44px;padding:11px 14px;border:0;background:none;color:#0f1b4d;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}`;
    let styled = false; const style = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
    const get = (u) => fetch(u, { credentials: 'include', cache: 'no-store' }).then((r) => r.json()).catch(() => ({}));

    async function choose(track) {
        try {
            const r = await fetch('/api/niche', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ track }) }), d = await r.json();
            return r.ok && d.success ? d : { error: d.error || 'Not saved. Please try again.' };
        } catch (e) { return { error: 'Not saved. Check your connection and try again.' }; }
    }
    const suiteUrl = (track, buy) => `/programs.html?suite=${encodeURIComponent(track)}${buy ? '&unlock=1' : ''}`;

    // the path, in the Hub's welcome box: what is done, what is next, how far to the certificate
    function path(host, n) {
        const old = host.querySelector('.nf-path'); if (old) old.remove();
        if (!n || !n.track) return;
        style();
        const all = n.passedCount >= n.lessons, steps = [['Free lesson', n.passed]];
        if (n.task) steps.push(['Practice task', n.task.done, `<a href="${esc(n.task.href)}">Practice task</a>`]);
        steps.push([`All ${n.lessons} lessons`, all, `${n.passedCount} of ${n.lessons} lessons passed`]);
        steps.push(['Certificate', false]);
        const now = steps.findIndex((s) => !s[1]), box = document.createElement('div'); box.className = 'nf-path';
        box.innerHTML = `<b class="nf-h">Your path: ${esc(name(n.track))}</b><ol>${steps.map((s, i) => `<li class="${s[1] ? 'ok' : i === now ? 'now' : ''}"><i aria-hidden="true">${s[1] ? '✓' : i + 1}</i><span>${i === now && s[2] ? s[2] : esc(s[0])}${s[1] ? '<span style="position:absolute;clip-path:inset(50%)"> (done)</span>' : ''}</span></li>`).join('')}</ol>`
            + (n.passed && !n.unlocked ? `<a href="${esc(suiteUrl(n.track, true))}">Unlock the other ${n.lessons - 1 === 1 ? 'lesson' : n.lessons - 1 + ' lessons'}</a>` : !n.opened && !n.unlocked ? '<button type="button" data-nf="change">Change my work</button>' : '');
        host.appendChild(box);
    }

    // the offer. host: where it goes; after: what they just passed
    async function offer(host, after) {
        const d = await get('/api/my-path'), o = d && d.offer;
        if (!o || !host.isConnected) return false;
        if (after === 'task' && !(o.task && o.task.done && o.task.href.split('?')[0] === location.pathname)) return false;
        const key = 'tvc_offer_off:' + o.track, today = new Date().toDateString();
        try { if (localStorage.getItem(key) === today) return false; } catch (e) { /* no storage: it shows */ }
        const pay = await get('/api/payments'), item = 'topic:' + o.track, p = pay && pay.prices && pay.prices[item];
        if (!p || (pay.mine || []).some((x) => x.item === item && x.status === 'Submitted') || !host.isConnected) return false;
        style();
        const old = host.querySelector('.nf-offer'); if (old) old.remove();
        const peso = (v) => '₱' + (v / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }), usd = (v) => '$' + (v / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
        const price = p.free ? 'free for you' : [p.php ? peso(p.php) : '', p.usd ? usd(p.usd) : ''].filter(Boolean).join(' · ');
        const n = o.left.length, work = name(o.track), box = document.createElement('section'); box.className = 'nf-offer'; box.setAttribute('aria-label', 'Continue with ' + work);
        box.innerHTML = `<h3>${after === 'task' ? 'You just did real VA work' : 'You passed your first lesson'}</h3><p>Ready for the rest of ${esc(work)}? Unlock the Suite to open ${n === 1 ? 'one more lesson' : n + ' more lessons'}:</p>
            <ul>${o.left.slice(0, 5).map((t) => `<li>${esc(t)}</li>`).join('')}${n > 5 ? `<li>and ${n - 5} more</li>` : ''}</ul><p>You pay once and learn at your own pace.</p>
            <div class="nf-b"><a class="go" target="_top" href="${esc(suiteUrl(o.track, true))}">Unlock the Suite · ${esc(price)}</a><button type="button">Not now</button></div>`;
        box.querySelector('button').onclick = () => { try { localStorage.setItem(key, today); } catch (e) { /* closed for this page */ } box.remove(); };
        host.appendChild(box);
        return true;
    }
    window.VCNiche = { GROUPS, name, choose, path, offer };
})();
