// 🗨 The community chat's page (community-chat.html). /api/room decides everything (functions/_room.js); this only shows it.
// It asks for what changed every 5 seconds while the page is in view, every 20 once nobody has touched it for 3 minutes, and not at
// all while it is hidden.
(function () {
    const $ = (id) => document.getElementById(id), log = $('cc-log'), form = $('cc-form'), text = $('cc-text'), err = $('cc-err');
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const HUES = ['#2545d3', '#5b3fc4', '#0f766e', '#a8480f', '#9d2463', '#33691e', '#1f5f8b', '#7a3e00'];
    const hue = (n) => HUES[[...n].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7) % HUES.length];
    const links = (s) => esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow ugc">${u}</a>`);
    let me = null, msgs = new Map(), rev = 0, more = false, pins = [], todo = [], open = 0, reply = null, timer = 0, busy = false, touched = Date.now(), sure = '', beat = 0;

    async function api(q, body) {
        let r, d; try { r = await fetch('/api/room' + (q || ''), { credentials: 'include', cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); d = await r.json(); } catch (e) { d = { error: 'You seem to be offline. We’ll keep trying.', offline: true }; }
        if (r && r.status === 401) { location.href = '/trainee-login.html?next=/community-chat.html'; return d; }
        return d;
    }
    const say = (m, ok) => { err.hidden = !m; err.textContent = m || ''; err.classList.toggle('ok', !!ok); };
    const atEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 90;
    const toEnd = () => { log.scrollTop = log.scrollHeight; $('cc-new').hidden = true; };

    /* ---------- drawing */
    const btn = (a, id, label, cls) => `<button type="button" data-a="${a}" data-id="${id}"${cls ? ` class="${cls}"` : ''}>${label}</button>`;
    function acts(m) {
        const k = (a) => sure === a + m.id;
        const out = [m.waiting ? '' : btn('reply', m.id, 'Reply'), m.mine || me.admin ? btn('DELETE', m.id, k('DELETE') ? 'Yes, delete it' : 'Delete', 'bad') : '', !m.mine && !me.admin ? btn('REPORT', m.id, k('REPORT') ? 'Yes, report it' : 'Report') : ''];
        if (me.admin) {
            if (m.waiting || m.reports) out.unshift(btn('ALLOW', m.id, 'Allow', 'go'));
            if (!m.waiting) out.push(btn(m.pinned ? 'UNPIN' : 'PIN', m.id, m.pinned ? 'Unpin' : 'Pin'));
            if (!m.staff) out.push(...(m.muted ? [btn('UNMUTE', m.id, 'Unmute')] : k('MUTE') ? [btn('MUTE:day', m.id, 'Mute 1 day', 'bad'), btn('MUTE:week', m.id, '1 week', 'bad'), btn('MUTE:always', m.id, 'For good', 'bad')] : [btn('MUTE', m.id, 'Mute')]));
        }
        return `<div class="cc-acts">${out.join('')}</div>`;
    }
    const who = (m) => me.admin && m.name ? ` <small>${esc(m.name)} (${esc(m.username)})${m.muted ? ' · muted' : ''}</small>` : '';
    const why = (m) => !m.waiting ? '' : m.waiting === 'reported' ? 'Hidden: people reported it.' : me.admin && !m.mine ? `Waiting for your OK: it has ${m.waiting}.` : `Only you can see this. It has ${m.waiting}, so our team checks it first.`;
    function draw() {
        const list = [...msgs.values()].sort((a, b) => a.id - b.id), end = atEnd(), from = log.scrollHeight - log.scrollTop; let day = '', last = null;
        log.innerHTML = (more ? '<p style="text-align:center;margin:0"><button type="button" data-a="older">Show older messages</button></p>' : '') + (list.length ? list.map((m) => {
            const t = new Date(m.at), d = t.toDateString(), head = d !== day ? `<p class="cc-day">${d === new Date().toDateString() ? 'Today' : t.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>` : '';
            const run = !head && last && last.nick === m.nick && last.mine === m.mine && t - new Date(last.at) < 300000 && !m.reply && !m.waiting; day = d; last = m;
            return `${head}<div class="cc-m${m.mine ? ' mine' : ''}${m.staff ? ' staff' : ''}${run ? ' run' : ''}${m.waiting ? ' wait' : ''}" id="m${m.id}"><span class="cc-av" aria-hidden="true" style="background:${hue(m.nick)}">${esc([...m.nick][0].toUpperCase())}</span><div class="cc-b">
                ${run ? '' : `<div class="cc-w">${m.mine ? 'You' : esc(m.nick)}${m.staff ? ' <i>Team</i>' : ''}${m.mine ? '' : who(m)} <small>${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></div>`}
                ${m.reply ? (m.reply.gone ? '<div class="cc-q">A message that was removed</div>' : `<button type="button" class="cc-q" data-a="jump" data-id="${m.reply.id}"><b>${esc(m.reply.nick)}</b>: ${esc(m.reply.text)}</button>`) : ''}
                <div class="cc-t">${links(m.text)}</div>${m.waiting ? `<p class="cc-s">${esc(why(m))}</p>` : ''}${open === m.id ? acts(m) : ''}</div>
                <button type="button" class="cc-dots" data-a="menu" data-id="${m.id}" aria-expanded="${open === m.id}" aria-label="Options for the message from ${m.mine ? 'you' : esc(m.nick)}">⋯</button></div>`;
        }).join('') : '<p class="cc-note">No messages yet. Say hello and tell everyone what work you’re training for.</p>');
        if (end) toEnd(); else log.scrollTop = log.scrollHeight - from;
        $('cc-pins').hidden = !pins.length; $('cc-pins').innerHTML = pins.map((m) => `<b>📌 ${esc(m.nick)}</b><p>${links(m.text)}</p>`).join('');
        $('cc-todo').hidden = !(me.admin && todo.length);
        $('cc-todo').innerHTML = todo.length ? `<h2>Waiting for you (${todo.length})</h2>${todo.map((m) => `<article><div class="cc-w">${esc(m.nick)}${who(m)}</div><p>${links(m.text)}</p><p class="cc-s">${m.waiting ? esc(why(m)) : `Reported by ${m.reports} ${m.reports === 1 ? 'person' : 'people'}. Everyone can still see it.`}</p>${acts(m)}</article>`).join('')}` : '';
    }
    function bar() {
        $('cc-me').hidden = !me.nick; $('cc-me').textContent = me.nick; $('cc-me').title = 'Change your nickname'; $('cc-me').setAttribute('aria-label', `You are ${me.nick}. Change your nickname`);
        form.hidden = !me.nick; text.disabled = $('cc-send').disabled = !!me.muted;
        text.placeholder = me.muted ? 'You can read, but not post right now' : 'Write a message';
        const r = $('cc-re'); r.hidden = !reply; if (reply) r.innerHTML = `<span>Replying to <b>${esc(reply.nick)}</b>: ${esc(reply.text)}</span><button type="button" data-a="noreply" aria-label="Stop replying">✕</button>`;
    }
    function join(change) {
        $('cc-pins').hidden = $('cc-todo').hidden = form.hidden = true; clearTimeout(timer);
        log.innerHTML = `<form class="cc-join" id="cc-join"><h2>${change ? 'Change your nickname' : 'Welcome to the Community Chat'}</h2>
            ${change ? '' : `<p>Meet other trainees, ask questions and share your wins. Our trainers are here too.</p><ul><li>Be kind. Treat people the way you want a client to treat you.</li><li>Keep it private: no passwords, payment details, phone numbers or real client information.</li><li>Links wait for our OK before others see them.</li><li>If something feels wrong, press ⋯ on the message, then Report.</li></ul>`}
            <label>Choose a nickname<input name="nick" maxlength="24" autocomplete="off" required value="${esc(me.nick)}"></label><small>Other trainees see only your nickname. Our team can see who you are. You can change it once every 30 days.</small>
            <p class="cc-err" role="alert" hidden></p><button type="submit" class="go">${change ? 'Save' : 'Join the chat'}</button>${change ? ' <button type="button" data-a="nojoin">Cancel</button>' : ''}</form>`;
        log.scrollTop = 0; log.querySelector('input').focus();
        $('cc-join').onsubmit = async (e) => {
            e.preventDefault(); const f = e.target, b = f.querySelector('button.go'), p = f.querySelector('.cc-err'); b.disabled = true;
            const d = await api('', { action: 'NICK', nick: f.nick.value }); b.disabled = false;
            if (!d.success) { p.hidden = false; p.textContent = d.error; return; }
            load();
        };
    }

    /* ---------- talking to the server */
    function take(d) {
        me = d.me; rev = d.rev; pins = d.pins || pins; todo = d.todo || [];
        for (const m of d.messages) m.gone ? msgs.delete(m.id) : msgs.set(m.id, m);
        if (open && !msgs.has(open) && !todo.some((m) => m.id === open)) open = 0;
        if (d.more !== undefined) more = d.more;
    }
    async function load() {
        clearTimeout(timer); msgs.clear(); rev = 0; const d = await api('');
        if (!d.success) { log.innerHTML = `<p class="cc-note">${esc(d.error || 'The chat could not be opened.')}</p><p style="text-align:center"><button type="button" data-a="retry">Try again</button></p>`; return; }
        me = d.me; if (!me.nick) return join(false);
        take(d); log.innerHTML = ''; bar(); draw(); toEnd(); next();
    }
    async function poll() {
        if (document.hidden || !me || !me.nick || $('cc-join')) return;
        if (!window.TVCPresence && Date.now() - beat > 60000) { beat = Date.now(); fetch('/api/heartbeat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentCase: 'Community chat' }) }).catch(() => {}); }
        if (!busy) {
            busy = true; const d = await api('?rev=' + rev); busy = false;
            if (d.success && !$('cc-join')) {
                const muted = me.muted, waits = JSON.stringify([todo, pins]), end = atEnd(), fresh = d.messages.some((m) => !m.gone && !m.mine && !msgs.has(m.id));
                take(d); if (me.muted !== muted) bar();
                if (d.messages.length || waits !== JSON.stringify([todo, pins])) { draw(); if (fresh && !end) $('cc-new').hidden = false; }
            }
        }
        next();
    }
    const next = () => { clearTimeout(timer); timer = setTimeout(poll, Date.now() - touched > 180000 ? 20000 : 5000); };
    async function run(a, id) {
        const [action, how] = a.split(':'), d = await api('', { action, id, for: how }); sure = '';
        if (!d.success) { say(d.error); draw(); return; }
        say(action === 'REPORT' ? 'Thank you. Our team will look at it.' : '', true); open = 0; await poll();
    }

    document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = Number(b.dataset.id), m = msgs.get(id) || todo.find((x) => x.id === id);
        if (a === 'retry' || a === 'nojoin') load();
        else if (a === 'menu') { open = open === id ? 0 : id; sure = ''; draw(); const x = document.querySelector(`#m${id} ${open ? '.cc-acts button' : '.cc-dots'}`); if (x) { x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); } }
        else if (a === 'reply') { reply = { id, nick: m.mine ? 'yourself' : m.nick, text: m.text.slice(0, 120) }; open = 0; bar(); draw(); text.focus(); }
        else if (a === 'noreply') { reply = null; bar(); text.focus(); }
        else if (a === 'jump') { const x = $('m' + id); if (x) x.scrollIntoView({ block: 'center' }); }
        else if (a === 'older') older();
        else if (['DELETE', 'REPORT', 'MUTE'].includes(a) && sure !== a + id) { sure = a + id; draw(); const x = document.querySelector(`[data-a^="${a}"][data-id="${id}"]`); if (x) x.focus({ preventScroll: true }); }   // (asked twice: a slip of the thumb does nothing)
        else run(a, id);
    });
    async function older() {
        const first = Math.min(...msgs.keys()), d = await api('?before=' + first); if (!d.success) return say(d.error);
        const h = log.scrollHeight, t = log.scrollTop; for (const m of d.messages) msgs.set(m.id, m); more = d.more; draw(); log.scrollTop = t + log.scrollHeight - h;
    }
    form.addEventListener('submit', async (e) => {
        e.preventDefault(); const t = text.value.trim(); if (!t || $('cc-send').disabled) return;
        $('cc-send').disabled = true; say(''); const d = await api('', { action: 'SEND', text: t, reply: reply ? reply.id : undefined }); $('cc-send').disabled = false;
        if (!d.success) { if (d.code === 'NICK') return load(); return say(d.error); }
        text.value = ''; size(); reply = null; bar(); toEnd(); if (d.waiting) say(`Sent. It has ${d.waiting}, so our team checks it before others see it.`, true);
        await poll(); toEnd(); text.focus();
    });
    const size = () => { text.style.height = 'auto'; text.style.height = Math.min(132, text.scrollHeight + 3) + 'px'; };
    text.addEventListener('input', size);
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); form.requestSubmit(); } });
    log.addEventListener('scroll', () => { if (atEnd()) $('cc-new').hidden = true; }, { passive: true });
    $('cc-new').onclick = toEnd; $('cc-me').onclick = () => { if (!$('cc-join')) join(true); };
    for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, () => { const slept = Date.now() - touched > 180000; touched = Date.now(); if (slept) poll(); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { touched = Date.now(); poll(); } else clearTimeout(timer); });
    load();
})();
