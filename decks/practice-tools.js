/* 🧪 The practice tools a lesson's Practical can open, shared by the lesson player (decks/deck.js) and the lesson cards
   (lessons.js). A Practical names one by key: { "tool": "docket" }, or { "tool": "lab", "pack": "<lab pack>" } for a Skills
   Lab pack (simulators/lab-packs/<pack>.json). Each opens signed in from the Portal's own session and saves its result to the
   trainee's record; with ?program= it also reaches that course's store.
   The checks (.github/scripts/lessons-practice.mjs) fail if a lesson names a tool that isn't here, or a lab pack that doesn't exist. */
(function () {
    'use strict';
    const TOOLS = {
        lab:       { label: 'Skills Lab',               href: '/simulators/lab.html' },
        docket:    { label: 'Due Date Workshop',        href: '/simulators/docket.html' },
        records:   { label: 'Records Chase',            href: '/simulators/records.html' },
        efiling:   { label: 'Filing Counter',           href: '/simulators/efiling.html' },
        mail:      { label: 'Mail Sorting Room',        href: '/simulators/email.html' },
        email:     { label: 'Email Replies',            href: '/simulators/email-replies.html' },
        drafting:  { label: 'Letter Workbench',         href: '/simulators/drafting.html' },
        drive:     { label: 'Folder Blueprint',         href: '/simulators/drive.html' },
        calsim:    { label: 'Schedule Board',           href: '/simulators/calsim.html' },
        gcal:      { label: 'Calendar Sim',             href: '/simulators/gcal.html' },
        packet:    { label: 'Packet Assembly',          href: '/simulators/demand-packet.html', gated: ['CM', 'MD'] },
        call:      { label: 'Phone Room',               href: '/simulators/call.html' },
        messaging: { label: 'Text Thread Lab',          href: '/api/launch?tool=ringchannel&to=messages' },
        followup:  { label: 'Follow-Up Takeover',       href: '/api/launch?tool=ringchannel&to=automessages' },
        petition: { label: 'Petition Circle', href: '/simulators/petition-circle.html' },
        lead:     { label: 'Lead Circle', href: '/simulators/lead-circle.html' },
        matter:   { label: 'Matter Circle', href: '/simulators/matter-circle.html' },
        lien:     { label: 'Lien Circle', href: '/simulators/lien-circle.html' },
        client:   { label: 'Client Circle', href: '/simulators/client-circle.html' },
        campaign: { label: 'Campaign Circle', href: '/simulators/campaign-circle.html' },
        ledger:   { label: 'Ledger Circle', href: '/simulators/ledger-circle.html' },
        realty:   { label: 'Realty Circle', href: '/simulators/realty-circle.html' },
        order:    { label: 'Order Circle', href: '/simulators/order-circle.html' },
        support:  { label: 'Support Circle', href: '/simulators/support-circle.html' },
        care:     { label: 'Care Circle', href: '/simulators/care-circle.html' },
        talent:   { label: 'Talent Circle', href: '/simulators/talent-circle.html' },
        claimant: { label: 'Claimant Circle', href: '/simulators/claimant-circle.html' },
        estate:   { label: 'Estate Circle', href: '/simulators/estate-circle.html' },
        decree:   { label: 'Decree Circle', href: '/simulators/decree-circle.html' },
        mark:     { label: 'Mark Circle', href: '/simulators/mark-circle.html' },
        closing:  { label: 'Closing Circle', href: '/simulators/closing-circle.html' },
        lemon:    { label: 'Lemon Circle', href: '/simulators/lemon-circle.html' },
        site:     { label: 'Site Circle', href: '/simulators/site-circle.html' },
        hub:       { label: 'Simulators hub',           href: '/simulators.html' }
    };
    // the course whose store a practice result also reaches (sim-results.js COURSES), by the lesson's track
    const TRACK_PROGRAM = { 'STANDARD TRAINING': 'FT', 'CM TRAINING': 'CM', 'EA  PA TRAINING-OUTSOURCED MANP': 'EA', 'PROPERTY DAMAGE': 'PD', 'MEDSUM AND DEMAND': 'MD' };
    // Only same-site paths: a value from a lesson file can never send a trainee to another site or run script.
    const safePath = (h) => typeof h === 'string' && /^\/(?!\/)[^\s"'<>\\]*$/.test(h);
    const clean = (v) => String(v || '').replace(/[^A-Za-z0-9_-]/g, '');
    function hrefOf(p, track, lesson) {
        if (!p) return '';
        let base = safePath(p.href) ? p.href : (TOOLS[p.tool] && TOOLS[p.tool].href);
        if (!base) return '';
        const add = (k, v) => { if (v && !new RegExp('[?&]' + k + '=').test(base)) base += (base.indexOf('?') < 0 ? '?' : '&') + k + '=' + encodeURIComponent(v); };
        if (p.tool === 'lab') add('pack', clean(p.pack));
        const prog = clean(p.program || TRACK_PROGRAM[track] || '');
        // (only the four courses with their own store take ?program=: FT, CM, PD, EA, and MD for the gated Packet Assembly)
        if (['FT', 'CM', 'PD', 'EA', 'MD'].includes(prog)) add('program', prog);
        if (lesson && /^\/simulators\/(?!lab\.html)/.test(base)) add('lesson', clean(lesson));   // the way back to the Knowledge Check (a Skills Lab pack knows its own)
        return base;
    }
    const labelOf = (p) => (p && p.tool && TOOLS[p.tool] && TOOLS[p.tool].label) || (p && p.toolLabel) || 'Practice tool';
    window.VC_PRACTICE_TOOLS = { TOOLS, TRACK_PROGRAM, hrefOf, labelOf, safePath };
})();
