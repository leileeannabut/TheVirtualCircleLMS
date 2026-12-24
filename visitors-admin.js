// 👀 Visitors & Leads (visitors.html): /api/visits (the numbers) and /api/growth-leads (the people). Master Account only; both
// check it themselves. Everything from the server is escaped (esc) before it goes into the page.
(function () {
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = (n) => Number(n || 0).toLocaleString('en-US'), many = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
    const nice = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    async function api(path, body) {
        const r = await fetch(path, body ? { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'include', cache: 'no-store' });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.success) throw new Error(d.error || 'That did not work (' + r.status + ').');
        return d;
    }
    const say = (t) => { $('v-msg').className = 'gr-msg err'; $('v-msg').textContent = t || ''; };
    let master = false;
    try { const raw = sessionStorage.getItem('TVC_SESSION_V1') || localStorage.getItem('TVC_SESSION_V1'), s = raw && raw !== 'null' ? JSON.parse(raw) : null; master = !!s && s.username === 'MASTERLEI'; } catch (e) { /* no session */ }
    if (!master) { document.body.classList.add('gr-not-master'); return; }

    // ---- the numbers
    function chart(days) {
        const W = 1000, H = 200, max = Math.max(1, ...days.map((d) => d.visitors)), step = W / days.length, gap = days.length > 120 ? 0 : Math.min(6, step * .25);
        $('v-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Visitors each day, at most ${max} in one day">${days.map((d, i) => {
            const h = d.visitors ? Math.max(2, (d.visitors / max) * (H - 6)) : 0;
            return `<g data-i="${i}"><rect x="${i * step}" y="0" width="${step}" height="${H}" fill="transparent"/><rect x="${i * step + gap / 2}" y="${H - h}" width="${step - gap}" height="${h}" fill="#2545d3"/></g>`;
        }).join('')}<line x1="0" x2="${W}" y1="${H - .5}" y2="${H - .5}" stroke="#c9bff0"/></svg><div class="vi-axis"><span>${nice(days[0].day)}</span><span>${nice(days[days.length - 1].day)}</span></div>`;
        const best = days.reduce((a, d) => (d.visitors > a.visitors ? d : a), days[0]);
        const line = (d) => `${nice(d.day)}: ${many(d.visitors, 'visitor')}, ${many(d.views, 'view')}, ${many(d.leads, 'lead')}`, rest = best.visitors ? 'Busiest day, ' + line(best) : 'No visitors counted in this period yet.';
        $('v-tip').textContent = rest;
        const svg = $('v-chart').firstElementChild;
        svg.addEventListener('pointermove', (e) => { const g = e.target.closest('g'); if (g) $('v-tip').textContent = line(days[+g.dataset.i]); });
        svg.addEventListener('pointerleave', () => { $('v-tip').textContent = rest; });
    }
    let country = (c) => c;
    try { const n = new Intl.DisplayNames(['en'], { type: 'region' }); country = (c) => n.of(c) || c; } catch (e) { /* the code will do */ }
    const bars = (rows, name) => rows.length ? rows.map((r) => `<li><span>${esc(name(r))}</span><span>${num(r.visitors)}</span><i style="--w:${Math.round((r.visitors / rows[0].visitors) * 100)}%"></i></li>`).join('') : '<li>Nothing yet.</li>';
    async function load() {
        say('');
        let d; try { d = await api('/api/visits?days=' + $('v-days').value); } catch (e) { return say(e.message); }
        const p = d.period, was = d.previous, diff = p.visitors - was.visitors;
        $('v-kpis').innerHTML = [
            ['Visitors today', num(d.today.visitors), `${num(d.yesterday.visitors)} yesterday`],
            [`Visitors, last ${d.days} days`, num(p.visitors), was.visitors ? `${diff >= 0 ? '+' : '−'}${num(Math.abs(diff))} on the ${d.days} days before` : 'Nothing earlier to compare with'],
            ['Page views', num(p.views), p.visitors ? `${(p.views / p.visitors).toFixed(1)} per visitor` : ''],
            ['New leads', num(p.leads), `${num(p.vaLeads)} VA, ${num(p.clientLeads)} client`],
            ['Became leads', p.leadRate == null ? '–' : p.leadRate + '%', 'of visitors']
        ].map(([k, v, s]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join('');
        chart(p.daily);
        $('v-pages').innerHTML = p.pages.length ? p.pages.map((r) => `<tr><td><a href="${esc(r.path)}">${esc(r.name)}</a></td><td class="n">${num(r.visitors)}</td><td class="n">${num(r.views)}</td><td class="n">${num(r.leads)}</td><td class="n">${r.leadRate == null ? '–' : r.leadRate + '%'}</td><td class="n">${num(r.registered)}</td></tr>`).join('')
            : '<tr><td colspan="6">No visitors counted yet. Counting starts the day this page went live.</td></tr>';
        $('v-src').innerHTML = bars(p.sources, (r) => (r.src === 'direct' ? 'Typed the address, or unknown' : r.src));
        $('v-country').innerHTML = bars(p.countries, (r) => country(r.country));
    }

    // ---- the people
    const STATUS = { active: 'Not registered yet', registered: 'Registered', paid: 'Paid', completed: 'All emails sent', unsubscribed: 'Unsubscribed' };
    const local = (t) => t ? new Date(String(t).replace(' ', 'T') + 'Z').toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '';
    async function loadLeads() {
        const qs = new URLSearchParams({ q: $('l-q').value, status: $('l-status').value, kind: $('l-kind').value });
        $('l-csv').href = '/api/growth-leads?format=csv&' + qs;
        let d; try { d = await api('/api/growth-leads?' + qs); } catch (e) { $('l-rows').innerHTML = `<tr><td colspan="5">${esc(e.message)}</td></tr>`; return; }
        $('l-rows').innerHTML = d.leads.length ? d.leads.map((l) => {
            const client = l.kind === 'client', mail = `mailto:${encodeURIComponent(l.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(client ? 'Your request to The Virtual Circle' : 'Your free lesson at The Virtual Circle')}`;
            return `<tr><td><b>${esc(l.first_name || '')}</b><br><small>${esc(l.email)}</small>${l.note ? `<div class="note">${esc(l.note)}</div>` : ''}</td>
                <td><span class="gr-pill ${client ? 'client' : ''}">${client ? 'Client' : 'VA'}</span></td>
                <td>${esc(l.page === '/' ? 'Main page' : l.page || (l.source === 'site' ? 'The site' : '/go/' + l.source))}<br><small>${esc(local(l.created_at))}${l.src && l.src !== 'direct' ? ', from ' + esc(l.src) : ''}</small></td>
                <td>${esc(client && l.status === 'active' ? (l.contacted_at ? 'Replied' : 'Waiting for your reply') : STATUS[l.status] || l.status)}${l.contacted_at ? `<br><small>Contacted ${esc(local(l.contacted_at))}</small>` : ''}</td>
                <td><div class="gr-row">${l.status === 'unsubscribed' ? '' : `<a class="gr-btn blue" href="${esc(mail)}">Email</a>`}<button class="gr-btn ghost" type="button" data-a="CONTACTED" data-on="${l.contacted_at ? '' : 1}" data-id="${l.id}">${l.contacted_at ? 'Not contacted' : 'Mark contacted'}</button><button class="gr-btn red" type="button" data-a="DELETE" data-id="${l.id}">Delete</button></div></td></tr>`;
        }).join('') : '<tr><td colspan="5">No leads here yet. They come from the forms on your pages and your funnels.</td></tr>';
    }
    $('l-rows').addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-a]');
        if (!b || (b.dataset.a === 'DELETE' && !confirm('Delete this lead and their consent record?'))) return;
        b.disabled = true;
        try { await api('/api/growth-leads', { action: b.dataset.a, id: +b.dataset.id, on: !!b.dataset.on }); await loadLeads(); } catch (err) { b.disabled = false; say(err.message); }
    });
    let timer = 0;
    $('l-q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(loadLeads, 300); });
    $('l-kind').addEventListener('change', loadLeads); $('l-status').addEventListener('change', loadLeads);
    $('v-days').addEventListener('change', load);
    load().then(() => { if (location.hash === '#leads') $('leads').scrollIntoView(); });
    loadLeads();
})();
