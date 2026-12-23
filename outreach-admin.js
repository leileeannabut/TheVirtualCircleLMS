// 📨 Growth → Law firms: the automatic emails to law firms (/api/outreach, functions/_outreach.js). Master Account only: the server checks.
(function () {
    const $ = (id) => document.getElementById(id), esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const day = (t) => { const d = new Date(t); return !t || isNaN(d) ? '' : d.toLocaleDateString([], { month: 'short', day: 'numeric' }); };
    const say = (id, t, ok) => { $(id).className = 'gr-msg ' + (ok ? 'ok' : 'err'); $(id).textContent = t; };
    async function api(path, body) {
        const r = await fetch(path, body ? { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'include', cache: 'no-store' });
        const d = await r.json().catch(() => ({})); if (!r.ok || !d.success) throw new Error(d.error || 'That did not work (' + r.status + ').'); return d;
    }
    let filled = false;
    async function load() {
        let d, job;
        try { [d, job] = await Promise.all([api('/api/outreach'), api('/api/growth').then((g) => g.jobs.find((j) => j.job === 'outreach') || {})]); }
        catch (e) { $('of-state').innerHTML = `<div class="gr-note">${esc(e.message)}</div>`; return; }
        $('of-on').checked = !!job.enabled;
        $('of-state').innerHTML = `<div class="gr-note">${!job.enabled ? '<b>Off.</b> Nothing goes out until you switch it on.' : d.missing.length ? `<b>Not sending yet.</b> ${d.missing.map(esc).join(' ')}`
            : !d.firms.length ? '<b>Ready.</b> Add firms below and the emails start by themselves.' : `<b>On.</b> ${d.sentToday} of ${d.settings.perDay} sent today.`}${job.lastNote ? `<br>Last run: ${esc(job.lastNote)}` : ''}</div>`;
        $('of-counts').innerHTML = Object.entries(d.labels).filter(([k]) => d.counts[k]).map(([k, t]) => `<span class="gr-chip">${esc(t)}: ${d.counts[k]}</span>`).join('');
        if (!filled) { $('of-sender').value = d.settings.sender; $('of-address').value = d.settings.address; $('of-perday').value = d.settings.address ? d.settings.perDay : 5; filled = true; }
        $('of-preview').innerHTML = d.preview.map((m, i) => `<details class="gr-post" ${i ? '' : 'open'}><summary><b>Email ${i + 1}: ${esc(m.subject)}</b></summary><p style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.55">${esc(m.text)}</p></details>`).join('');
        $('of-rows').innerHTML = d.firms.map((f) => `<tr><td><b>${esc(f.firm)}</b><br><small>${esc(f.email)}${f.area ? ' · ' + esc(f.area) : ''}</small></td><td>${esc(d.labels[f.status] || f.status)}${f.note ? `<br><small>${esc(f.note)}</small>` : ''}</td>
            <td><small>${f.sent1_at ? '1: ' + day(f.sent1_at) : 'None yet'}${f.sent2_at ? '<br>2: ' + day(f.sent2_at) : f.status === 'active' && f.step === 1 ? '<br>2: from ' + day(f.next_at) : ''}</small></td>
            <td>${f.status === 'active' ? `<button class="gr-btn ghost" type="button" data-stop="${f.id}" aria-label="Stop emails to ${esc(f.firm)}">Stop</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4">No firms yet.</td></tr>';
    }
    window.loadFirms = load;
    const press = (id, msg, fn) => $(id).addEventListener('click', async () => { $(id).disabled = true; try { say(msg, await fn(), true); } catch (e) { say(msg, e.message); } $(id).disabled = false; });
    press('of-save', 'of-msg', async () => { await api('/api/outreach', { action: 'SAVE', sender: $('of-sender').value, address: $('of-address').value, perDay: $('of-perday').value }); await load(); return 'Saved.'; });
    press('of-add', 'of-add-msg', async () => {
        const d = await api('/api/outreach', { action: 'ADD', text: $('of-list').value }), bad = d.skipped || [];
        const lines = $('of-list').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean); $('of-list').value = bad.map((b) => lines[b.line - 1]).join('\n'); await load();
        return `Added ${d.added}.` + (bad.length ? ` Not added: ${bad.slice(0, 6).map((b) => `${b.firm} (${b.why})`).join('; ')}${bad.length > 6 ? ` and ${bad.length - 6} more` : ''}.` : '');
    });
    press('of-test', 'of-test-msg', async () => { await api('/api/outreach', { action: 'TEST', to: $('of-to').value, step: $('of-step').value }); return 'Sent. Look in your inbox, and in spam.'; });
    $('of-on').addEventListener('change', async () => { try { await api('/api/growth', { action: 'JOB', job: 'outreach', enabled: $('of-on').checked }); } catch (e) { alert(e.message); } load(); });
    $('of-rows').addEventListener('click', async (e) => { const b = e.target.closest('[data-stop]'); if (!b || !confirm('Stop emails to this firm for good?')) return; try { await api('/api/outreach', { action: 'STOP', id: b.dataset.stop }); } catch (x) { alert(x.message); } load(); });
    if (location.hash === '#firms') load();   // (growth-admin.js opened the tab before this file was here)
}());
