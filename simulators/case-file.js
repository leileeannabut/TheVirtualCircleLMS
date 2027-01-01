/* What the document simulators share (records-docs.js, drafting-docs.js): where the trainee came from, the firm's file name,
   and handing a PDF to the case that is open in CASE CIRCLE. Load this file before either of them.

   The name is the one CASE CIRCLE checks (caseFileName in its app.js, the one source of truth):
       <Case ID>_<Last-First>_<Type>_<YYYY-MM-DD>.pdf
   The date is the real day the file is made, because that is the day it is filed. */
const CaseFile = (function () {
const E = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mdy = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? `${m[2]}/${m[3]}/${m[1]}` : String(iso || ''); };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const part = (v, max) => String(v || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max || 40).replace(/-+$/, '');
function lastFirst(name) {
    const words = String(name || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    while (words.length > 1 && /^(jr|sr|ii|iii|iv)\.?$/i.test(words[words.length - 1])) words.pop();
    return words.length ? part([words[words.length - 1]].concat(words.slice(0, -1)).join(' ')) : 'No-Client-Name';
}
function fileName(caseIdTyped, name, category) {
    const id = String(caseIdTyped || '').trim();
    const caseId = /\d/.test(id) && /^[A-Za-z0-9-]+$/.test(id) ? part(id) : 'NO-CASE-ID';
    return [caseId, lastFirst(name), part(category), today()].join('_') + '.pdf';
}

/* ---------- where the trainee came from ----------
   ?from= (CASE CIRCLE and the courses open their tools with it) or ?program=; an unknown launcher is the Portal itself.
   DESTS: the places this simulator knows; BY_PROGRAM: what each course calls itself; CASE_KEY: where the typed Case ID is kept. */
function destination(DESTS, BY_PROGRAM, CASE_KEY) {
    function dest() {
        const q = new URLSearchParams(location.search);
        const raw = (q.get('from') || q.get('dest') || q.get('program') || '').trim().toLowerCase();
        const key = DESTS[raw] ? raw : (BY_PROGRAM[raw] || 'portal');
        const d = Object.assign({}, DESTS[key]);
        // The Case ID: what the launcher passed, else what the trainee typed here before.
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(CASE_KEY) || 'null'); } catch (e) { /* first visit */ }
        d.caseId = (q.get('case') || q.get('caseId') || '').trim() || ((saved && saved.key === key && saved.caseId) || '');
        d.fromUrl = q.get('return') || d.url;
        return d;
    }
    function setCaseId(id) {
        const d = dest();
        try { localStorage.setItem(CASE_KEY, JSON.stringify({ key: d.key, caseId: String(id || '').trim() })); } catch (e) { /* private window */ }
    }
    return { dest, setCaseId };
}

/* ---------- the PDF ---------- */
const JS = () => (window.jspdf && window.jspdf.jsPDF) || null;
// jsPDF's standard fonts draw Latin-1: straighten the typography, drop what can't be drawn.
const ascii = (x) => String(x == null ? '' : x).replace(/[   ]/g, ' ').replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...')
    .replace(/☐/g, '[  ]').replace(/[☒☑]/g, '[X]').replace(/[^\x20-\x7e\xa1-\xff\n]/g, '');
const save = (pdf, name, onError) => {
    if (!pdf) { (onError || alert)('The PDF maker didn\'t load. Reload the page and try the download again.'); return false; }
    pdf.save(name);
    return true;
};

/* ---------- filing it into the case the trainee came from ----------
   The platform that opened the simulator frames it (window.parent: ⧉ Side by side, the course's tool frame) or opened it
   (window.opener: New tab). It is asked in CASE CIRCLE's own protocol: {tvc:'cms-doc-file', name, category, bytes}, answered with
   {tvc:'cms-doc-filed'}. Nobody listening is not a failure: the trainee downloads the file and adds it on Files themselves. */
const NO_LISTENER = 'nothing-listening';
function targets() {
    const out = [];
    try { if (window.parent && window.parent !== window) out.push(window.parent); } catch (e) { /* cross-origin */ }
    try { if (window.opener && window.opener !== window) out.push(window.opener); } catch (e) { /* cross-origin */ }
    return out;
}
const canSend = () => targets().length > 0;
// msg: { name, category, original, summary }; what: 'simulator' | 'activity'; it: what the file is called in the notes ('it' | 'the letter').
function send(pdf, doc, msg, what, it) {
    if (!pdf) return Promise.resolve({ ok: false, error: 'The PDF maker didn\'t load. Reload the page and try again.' });
    const bytes = pdf.output('arraybuffer'), to = targets();
    if (!to.length) return Promise.resolve({ ok: false, reason: NO_LISTENER,
        error: `This ${what} wasn't opened from ${doc.dest.name}, so there is nowhere to file it. Download ${it} and add it on ${doc.dest.files}.` });
    const id = 'doc' + Math.random().toString(36).slice(2, 10);
    return new Promise(res => {
        let done = false;
        const on = (e) => { if (!e.data || e.data.tvc !== 'cms-doc-filed' || e.data.id !== id) return;
            done = true; window.removeEventListener('message', on); res(e.data); };
        window.addEventListener('message', on);
        // The bytes are transferred, so each target needs its own copy.
        to.forEach(w => { try { w.postMessage(Object.assign({ tvc: 'cms-doc-file', id, mime: 'application/pdf' }, msg, { bytes: bytes.slice(0) }), '*'); } catch (err) { /* that one can't be reached */ } });
        setTimeout(() => { if (done) return; window.removeEventListener('message', on);
            res({ ok: false, reason: NO_LISTENER, error: `${doc.dest.name} didn't answer. Is your own case open in it? You can download ${it === 'it' ? 'the file' : it} and add it on ${doc.dest.files} instead.` }); }, 20000);
    });
}

return { E, money, mdy, today, part, lastFirst, fileName, destination, JS, ascii, save, targets, canSend, send, NO_LISTENER };
})();
