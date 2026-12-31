// The client management simulators (simulators/cms/): every graded task is solved here the way a careful trainee would, and must
// score 100; untouched it must score 0; and the usual mistakes must cost points on the right check. Run on several start dates
// (weekends, holidays, the end of a year), because every date in a task moves with the day it was started.
// Usage: node .github/scripts/cms-sims.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import keys2 from './cms-keys-2.mjs';
import keys3 from './cms-keys-3.mjs';
import { FAIR, WRONG } from './cms-wordings.mjs';
const dir = path.join(process.cwd(), 'simulators', 'cms');
const ctx = vm.createContext({ console }); ctx.window = ctx;
for (const f of ['cms-core.js', 'petition.js', 'lead.js', 'matter.js', 'lien.js', 'client.js', 'campaign.js', 'ledger.js', 'realty.js', 'order.js', 'support.js', 'care.js', 'claimant.js', 'estate.js', 'decree.js', 'mark.js', 'closing.js', 'lemon.js', 'site.js', 'talent.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const { SYSTEMS, Store, grade } = ctx.CMSCore;
let bad = 0; const fail = (m) => { bad++; console.log('  FAIL ' + m); };
const act = (sys, o, r, label) => { const a = sys.objects[o].actions.find((x) => x.label === label); if (!a) throw new Error('no action ' + label); if (a.when && !a.when(r.s.get(o, r.id))) throw new Error('action not offered: ' + label); let form = null; a.run({ store: r.s, D: r.s.D, toast() {}, open() {}, form: (f) => { form = f; } }, r.s.get(o, r.id)); return form; };
const note = (s, o, id, body, type = 'note') => s.log(o, id, { type, body });
const VA = 'Me (VA)', EA = 'Me (EA)';

const SOLVE = {
petition: {
    1: (s, D) => { const c = s.add('contact', { first: 'Amara', last: 'Osei', type: 'Client', dob: '1987-04-12', birth: 'Ghana', citizen: 'Ghana', status: 'Permanent resident', anum: 'A212-604-977', phone: '555-010-4120', email: 'amara.osei@example.com', address: '215 Chestnut St, Riverton, NJ 07011' }); const m = s.add('matter', { name: 'Osei', client: c.id, type: 'Naturalization (N-400)', stage: 'Intake', attorney: 'Atty. Marisol Vega' }); note(s, 'matter', m.id, 'Retainer signed today.'); },
    2: (s, D) => { const q = s.add('quest', { template: 'N-400 client questionnaire', contact: 'c1', matter: 'm1', lang: 'Polish', status: 'Draft' }); act(SYSTEMS.petition, 'quest', { s, id: q.id }, 'Send to the client’s portal'); for (const name of ['Green card, front and back', 'Passport travel pages', 'Tax transcripts, last 5 years']) s.add('doc', { name, matter: 'm1', status: 'Requested', due: D.wd(10) }); s.update('matter', 'm1', { stage: 'Gathering documents' }); note(s, 'matter', 'm1', 'The questionnaire is in your portal. Please send your green card, passport pages and tax transcripts.', 'email'); },
    3: (s, D) => { s.update('contact', 'c2', { address: '260 Garden Ter, Apt 5B, Riverton, NJ 07018', phone: '(555) 010-4177', marital: 'Married' }); s.update('quest', 'q1', { status: 'Reviewed' }); note(s, 'matter', 'm2', 'Updated address, phone, marital status. The A-Number the client wrote does not match the card.'); s.add('task', { title: 'Confirm A-Number with Lucía', matter: 'm2', assignee: 'Owen Hart (Paralegal)', due: D.wd(1) }); },
    4: (s, D) => { s.add('receipt', { number: 'IOE0924173380', matter: 'm8', form: 'N-400', received: D.add(-9), status: 'Biometrics scheduled' }); s.add('event', { title: 'Biometrics', kind: 'Biometrics', date: D.wd(12), time: '09:00', matter: 'm8', location: '1200 Route 46, Elm Grove, NJ', reminder: '1 week before' }); note(s, 'matter', 'm8', 'Your appointment is at 9:00 AM at 1200 Route 46. Bring the notice and a photo ID.', 'email'); },
    5: (s, D) => { s.update('matter', 'm4', { stage: 'RFE received' }); s.update('receipt', 'rc1', { status: 'RFE issued' }); s.add('event', { title: 'RFE', kind: 'RFE deadline', date: D.add(60), matter: 'm4', reminder: '2 weeks before' }); s.add('event', { title: 'Internal', kind: 'Internal deadline', date: D.add(46), matter: 'm4' }); s.add('doc', { name: 'Certified translation of police report', matter: 'm4', status: 'Requested', due: D.add(46) }); s.add('doc', { name: 'Country conditions report', matter: 'm4', status: 'Requested', due: D.add(46) }); s.add('task', { title: 'Draft RFE response', matter: 'm4', assignee: 'Owen Hart (Paralegal)', priority: 'High', due: D.add(46) }); note(s, 'matter', 'm4', 'We need a certified translation of the police report and an updated country conditions report.', 'email'); },
    6: (s) => { s.add('relation', { contact: 'c3', kind: 'Spouse', relative: 'c4' }); s.update('matter', 'm3', { beneficiary: 'c4', stage: 'Preparing forms' }); s.add('form', { form: 'I-130', matter: 'm3', contact: 'c3', status: 'Draft' }); s.add('doc', { name: 'Marriage certificate', matter: 'm3', status: 'Requested' }); note(s, 'matter', 'm3', 'Asked Minh for the marriage certificate.'); },
    7: (s, D) => { [['c5', 71], ['c6', 83], ['c7', 58]].forEach(([contact, n]) => s.add('event', { title: 'Expires', kind: 'Expiry reminder', contact, date: D.add(n), reminder: '2 weeks before' })); s.add('task', { title: 'Expiring in 90 days: Moreira, Mbarga, Delgado', assignee: 'Atty. Marisol Vega', due: D.wd(1) }); },
    8: (s) => { s.update('contact', 'c9', { last: 'Nowicka', dob: '1991-08-21', email: 'ewa.nowicka@example.com' }); note(s, 'matter', 'm6', 'Corrected the last name to Nowicka, added the date of birth and the email.'); s.update('form', 'f1', { status: 'Ready for review' }); s.update('matter', 'm6', { stage: 'Attorney review' }); }
},
lead: {
    1: (s, D) => { const l = s.add('lead', { first: 'Marcus', last: 'Ellery', phone: '555-010-5230', email: 'marcus.ellery@example.com', area: 'Personal Injury', stage: 'Contacted', assigned: 'Atty. Dana Whitlock', source: 'Google Ads', incident: D.add(-5), opposing: 'Dunmore Supply', conflict: 'Not run' }); note(s, 'lead', l.id, 'Hit by a forklift, broken foot.', 'call'); },
    2: (s, D) => { s.update('lead', 'l1', { conflict: 'Possible conflict' }); s.add('task', { title: 'Possible conflict: Harmon Logistics, Inc.', lead: 'l1', assignee: 'Atty. Dana Whitlock', priority: 'High', due: D.today }); note(s, 'lead', 'l1', 'Searched Renata Flores (no client match) and Harmon Logistics (current client).'); },
    3: (s, D) => { s.add('appt', { title: 'Consult: Curtis Bell', lead: 'l2', kind: 'Video consult', attorney: 'Atty. Rafael Sorel', date: D.wd(2), time: '14:45', dur: '30', status: 'Scheduled' }); s.update('lead', 'l2', { stage: 'Consult booked' }); note(s, 'lead', 'l2', 'You are confirmed at 2:45 PM by video.', 'email'); },
    4: (s, D) => { s.update('appt', 'ap1', { status: 'No-show' }); s.update('lead', 'l3', { stage: 'Contacted', followup: 'No-show: 3 touches' }); note(s, 'lead', 'l3', 'Hi Imani, we missed you. Would another time work better?', 'text'); s.add('task', { title: 'Call Imani', lead: 'l3', assignee: VA, due: D.wd(1) }); },
    5: (s) => { s.merge('lead', 'l4', 'l5'); s.update('lead', 'l4', { phone: '(555) 010-5244' }); note(s, 'lead', 'l4', 'Duplicate from today’s web form merged; phone number changed.'); },
    6: (s, D) => { const g = s.add('agree', { title: 'Flat fee agreement', lead: 'l6', signer: 'helen.marsh@example.com', fee: '1200', status: 'Draft' }); act(SYSTEMS.lead, 'agree', { s, id: g.id }, 'Send for signature'); s.update('lead', 'l6', { stage: 'Agreement sent' }); s.update('lead', 'l7', { stage: 'Hired' }); note(s, 'lead', 'l7', 'Welcome to Northlight!', 'email'); s.add('task', { title: 'Open the matter', lead: 'l7', assignee: 'Atty. Dana Whitlock', due: D.wd(1) }); },
    7: (s) => { s.update('lead', 'l8', { stage: 'Not hired', lost: 'Outside our practice areas' }); note(s, 'lead', 'l8', 'We are not able to represent you in this matter. Legal deadlines may apply, so please speak with another lawyer soon. The Oregon State Bar has a referral service.', 'email'); note(s, 'lead', 'l8', 'Decline sent.'); },
    8: (s, D) => { const W = 'Atty. Dana Whitlock', R = 'Atty. Rafael Sorel', N = 'New lead: 5 touches'; s.update('lead', 'l9', { priority: 'Urgent', assigned: W }); s.update('lead', 'l11', { priority: 'Urgent', assigned: W }); s.update('lead', 'l10', { priority: 'Low', assigned: R, followup: N }); s.update('lead', 'l12', { priority: 'Normal', assigned: R, followup: N }); s.add('task', { title: 'Victor Osman: two-year limit is days away', lead: 'l9', assignee: W, priority: 'High', due: D.today }); s.add('task', { title: 'Andre Kimball: first court appearance tomorrow', lead: 'l11', assignee: W, priority: 'High', due: D.today }); }
},
matter: {
    1: (s, D) => { const c = s.add('contact', { name: 'Tidewater Kayaks LLC', kind: 'Company', phone: '(555) 010-6120', email: 'hello@tidewaterkayaks.example.com' }); const m = s.add('matter', { no: '00107', name: 'Tidewater Kayaks – supplier contract', client: c.id, area: 'Business', attorney: 'Atty. Isaac Rowe', status: 'Pending', billing: 'Hourly' }); s.add('task', { title: 'Send engagement letter', matter: m.id, assignee: VA, due: D.wd(1) }); },
    2: (s, D) => { const t = (matter, hours, billable = 'Yes') => s.add('time', { type: 'Time', matter, date: D.add(-1), user: 'Atty. Simone Calder', hours, rate: 325, desc: 'x', billable, bill: '' }); t('m1', '0.8'); t('m4', '0.3'); t('m6', '1.2'); t('m1', '0.2', 'No'); s.add('time', { type: 'Expense', matter: 'm4', date: D.add(-1), user: 'Atty. Simone Calder', amount: '62.50', desc: 'Filing fee', billable: 'Yes', bill: '' }); },
    3: (s, D) => { const e = (title, kind, n, time, reminder, location) => s.add('event', { title, kind, matter: 'm1', date: D.wd(n), time, reminder, location }); e('Discovery cut-off', 'Deadline', 60, '', '2 weeks before', ''); e('Dispositive motions due', 'Deadline', 80, '', '2 weeks before', ''); e('Final pretrial', 'Hearing', 105, '13:30', '1 month before', 'Courtroom 2A'); e('Jury trial', 'Trial', 120, '09:00', '1 month before', 'Courtroom 2A'); note(s, 'matter', 'm1', 'The trial is set for 9:00 AM.', 'email'); },
    4: (s, D) => { s.update('event', 'e1', { date: D.wd(9), time: '14:00', location: 'Courtroom 6A' }); s.update('task', 't1', { due: D.wd(7) }); note(s, 'matter', 'm4', 'The hearing is now at 2:00 PM in Courtroom 6A.', 'email'); note(s, 'matter', 'm4', 'Hearing moved.'); },
    5: (s) => { s.update('time', 'h3', { matter: 'm6' }); act(SYSTEMS.matter, 'matter', { s, id: 'm5' }, 'Generate draft bill'); const b = s.added('bill')[0]; act(SYSTEMS.matter, 'bill', { s, id: b.id }, 'Send for attorney approval'); note(s, 'matter', 'm5', `Bill ${b.no} is ready: $587.00.`); },
    6: (s, D) => { s.add('trust', { matter: 'm4', type: 'Deposit', date: D.today, amount: '900', memo: 'Check 2208' }); const f = act(SYSTEMS.matter, 'bill', { s, id: 'b1' }, 'Apply trust funds'); if (!f.validate({ amount: '2000' })) fail('trust can be overdrawn'); if (f.validate({ amount: '1450' })) fail('trust payment refused'); f.save({ amount: '1450' }); note(s, 'matter', 'm4', 'We received $900.00. Bill 1041 is paid. You have $450.00 left in trust.', 'email'); },
    7: (s, D) => { s.update('doc', 'd1', { name: `${D.add(-6)} – Answer – Pellman.pdf`, folder: 'Pleadings' }); s.update('doc', 'd2', { name: `${D.add(-4)} - Letter - Farrow.pdf`, folder: 'Correspondence' }); s.update('doc', 'd3', { name: `${D.add(-3)} – Notice of Hearing – Torres.pdf`, folder: 'Court notices', matter: 'm4' }); note(s, 'matter', 'm1', 'A Torres hearing notice was misfiled here.'); },
    8: (s, D) => { s.update('task', 't2', { status: 'Done' }); s.add('trust', { matter: 'm7', type: 'Refund to client', date: D.today, amount: '640', memo: 'Refund of unused retainer' }); note(s, 'matter', 'm7', 'Your matter is complete. We are returning $640.00 and keep your file for 7 years.', 'email'); s.update('task', 't3', { status: 'Done' }); s.update('matter', 'm7', { status: 'Closed', closed: D.today }); }
},
lien: {
    1: (s, D) => { const r = s.add('request', { project: 'p1', provider: 'v1', what: 'Records and bills', from: D.add(-210), to: D.add(-35), method: 'Fax', hipaa: 'Yes', status: 'Draft', follow: D.wd(10) }); act(SYSTEMS.lien, 'request', { s, id: r.id }, 'Send request'); note(s, 'project', 'p1', 'Requested from Eastgate.'); },
    2: (s, D) => { note(s, 'request', 'q1', 'Spoke with Dina in HIM.', 'call'); s.update('request', 'q1', { follow: D.wd(5) }); note(s, 'request', 'q2', 'Spoke with Paul: authorization missing.', 'call'); s.update('request', 'q2', { follow: D.wd(2), status: 'Rejected' }); s.add('task', { title: 'Resend to Summerlin', project: 'p2', assignee: VA, priority: 'High', due: D.today }); },
    3: (s) => { const a = s.add('lien', { project: 'p3', holder: 'Harborview Health Plan', kind: 'Health plan (subrogation)', acct: 'HHP-778120', claimed: '5384.16', status: 'Verification requested', letter: 'Yes' }), b = s.add('lien', { project: 'p3', holder: 'Summerlin Imaging', kind: 'Medical provider', acct: 'SI-1407', claimed: '1275', status: 'Verification requested', letter: 'Yes' }); [a, b].forEach((l) => note(s, 'lien', l.id, 'Please send an itemized statement.', 'email')); note(s, 'project', 'p3', 'Two liens, $6,659.16 in all.'); },
    4: (s) => { s.update('lien', 'l1', { verified: '3740', status: 'Verified' }); note(s, 'lien', 'l1', 'We dispute $1,120.00: it is from before the accident.', 'email'); note(s, 'project', 'p4', 'Claimed $4,860, removed $1,120, verified $3,740.'); },
    5: (s, D) => { [['Their counter', 4650], ['Our offer', 3900], ['Agreed', 3900]].forEach(([side, amount]) => s.add('offer', { lien: 'l2', side, amount, date: D.today, who: 'Trent' })); s.update('lien', 'l2', { final: '3900', status: 'Negotiating' }); s.add('task', { title: 'Get the signed letter', project: 'p5', assignee: VA, due: D.wd(3) }); note(s, 'project', 'p5', 'Saved $2,300.'); },
    6: (s, D) => { s.update('request', 'q6', { status: 'Received' }); s.update('project', 'p6', { phase: 'Lien verification' }); s.add('task', { title: 'Review', project: 'p6', assignee: 'Carla Jimenez (Case manager)', due: D.wd(2) }); note(s, 'project', 'p6', 'Complete: Eastgate, Mercy Falls, Blue Heron.'); },
    7: (s, D) => { s.update('lien', 'l6', { status: 'Verification requested' }); note(s, 'lien', 'l6', 'Please send the final demand.', 'email'); s.add('task', { title: 'Medicare final demand is outstanding', project: 'p7', assignee: 'Atty. Reuben Stone', priority: 'High', due: D.wd(1) }); note(s, 'project', 'p7', 'Net to client today: $21,794.60. This is not final.'); },
    8: (s) => { s.update('lien', 'l8', { status: 'Released', notes: 'Duplicate of MF-60034.' }); s.update('lien', 'l9', { final: '1450' }); s.update('project', 'p8', { phase: 'Ready to disburse' }); note(s, 'project', 'p8', 'Net to client $11,350.00.'); }
},
client: {
    1: (s) => { const o = s.add('company', { name: 'Copper Finch Coffee', domain: 'copperfinch.example.com', industry: 'Food and drink', city: 'Portland, OR' }), c = s.add('contact', { first: 'Maeve', last: 'Lockhart', title: 'Director of Brand', company: o.id, email: 'maeve@copperfinch.example.com', phone: '(555) 010-8120', life: 'Lead', source: 'Conference', owner: EA }); note(s, 'contact', c.id, 'Packaging for the cold brew.'); },
    2: (s, D) => { const d = s.add('deal', { name: 'Northbank – member app', stage: 'Qualified', amount: '32,500', close: D.add(45), contact: 'c8', company: 'o7', owner: 'Tara Voss (Sales)' }); s.add('task', { title: 'Send proposal', deal: d.id, assignee: 'Tara Voss (Sales)', priority: 'High', due: D.wd(5) }); },
    3: (s, D) => { note(s, 'deal', 'd1', 'Board wants two phases: phase 1 $11,000, phase 2 $7,500.', 'call'); s.update('deal', 'd1', { amount: '11000', close: D.add(21) }); s.add('task', { title: 'Revised proposal', deal: 'd1', assignee: 'Tara Voss (Sales)', priority: 'High', due: D.wd(4) }); note(s, 'deal', 'd1', 'We will send a revised proposal for phase 1.', 'email'); },
    4: (s, D) => { s.add('meeting', { title: 'Verano', date: D.wd(3), time: '11:15', dur: '45', contact: 'c3', deal: 'd2', location: 'Video', agenda: 'Goals\nBudget\nTimeline' }); note(s, 'contact', 'c3', 'Confirmed for 8:15 AM Pacific / 11:15 AM Eastern.', 'email'); },
    5: (s) => { s.merge('contact', 'c5', 'c6'); s.update('contact', 'c5', { phone: '(555) 010-8155' }); note(s, 'contact', 'c5', 'Merged a duplicate and updated the phone.'); },
    6: (s) => { const t = s.add('ticket', { subject: 'Site down', status: 'New', priority: 'High', contact: 'c1', company: 'o1', owner: EA }); s.add('ticket', { subject: 'Report', status: 'New', priority: 'Low', contact: 'c9', company: 'o8', owner: EA }); note(s, 'ticket', 'k1', 'Simone asked for news.', 'email'); note(s, 'ticket', t.id, 'We are on it. I will update you within 15 minutes.', 'email'); },
    7: (s, D) => { s.update('deal', 'd3', { stage: 'Closed won', close: D.today }); s.update('contact', 'c4', { life: 'Customer' }); s.update('deal', 'd4', { stage: 'Closed lost', close: D.today, lost: 'Price' }); note(s, 'deal', 'd4', 'Thank you for considering us. We hope to work together in the future.', 'email'); s.update('deal', 'd1', { close: D.add(30) }); note(s, 'deal', 'd1', 'Board is slow.'); note(s, 'deal', 'd3', 'Open pipeline: $72,850'); },
    8: (s, D) => { s.update('meeting', 'e5', { agenda: 'Ingrid Solberg, COO. Open deal: annual report, $14,250, Contract sent, closes soon. Fix first: wrong logo on the March invoice.' }); s.add('task', { title: 'Fix the logo on the invoice', assignee: EA, priority: 'High', due: D.today }); note(s, 'contact', 'c8', 'Contract sent, all clients: $61,550.'); }
} };

const MORE = [keys2, keys3].map((k) => k({ note, fail, act: (id, ...a) => act(SYSTEMS[id], ...a) })); MORE.forEach((m) => Object.assign(SOLVE, m.SOLVE));
const DATES = ['2026-12-21', '2026-12-24', '2027-01-02', '2027-02-28', '2027-03-13', '2027-05-31', '2027-07-02', '2027-10-31', '2028-02-29'];
let n = 0;
for (const sys of Object.values(SYSTEMS)) {
    if (sys.tasks.length !== 8) fail(`${sys.id}: ${sys.tasks.length} tasks, not 8`);
    for (const task of sys.tasks) for (const epoch of DATES) {
        const where = `${sys.id} ${task.id} (${epoch})`, brief = task.brief(new Store(sys, { epoch }).D);
        if (/undefined|NaN|Invalid/.test(brief)) fail(`${where}: broken brief: ${brief.slice(0, 200)}`);
        task.checks.forEach(([, t, , hint]) => { if (typeof hint === 'function' && /undefined|NaN|Invalid/.test(hint(new Store(sys, { epoch }).D))) fail(`${where}: broken hint on “${t}”`); });
        const zero = grade(task, new Store(sys, { epoch })); if (zero.score !== 0) fail(`${where}: untouched it scores ${zero.score}: ${zero.items.filter((i) => i.ok).map((i) => i.t).join('; ')}`);
        const s = new Store(sys, { epoch }); SOLVE[sys.id][task.id](s, s.D);
        const saved = new Store(sys, JSON.parse(JSON.stringify(s.S)));   // (as it comes back from the browser's storage)
        const g = grade(task, saved); n++;
        if (g.score !== 100) fail(`${where}: solved it scores ${g.score}: ${g.items.filter((i) => !i.ok).map((i) => i.t).join('; ')}`);
        if (JSON.stringify(s.S).length > 20000) fail(`${where}: a workspace takes ${JSON.stringify(s.S).length} characters`);
    }
    // every reference in the sample data points at a record that exists, and every pick-one value is one of the choices
    const s = new Store(sys, { epoch: DATES[0] });
    for (const o of Object.values(sys.objects)) if (new Set(o.fields.map((f) => f.k)).size !== o.fields.length) fail(`${sys.id}.${o.id}: two fields share a key`);
    for (const o of Object.values(sys.objects)) for (const k of [...(o.cols || []), ...(o.card || []), ...(o.pills || []), ...(o.track || [])]) if (!o.by[k]) fail(`${sys.id}.${o.id}: no field called ${k}`);
    for (const o of Object.values(sys.objects)) for (const r of s.all(o.id)) for (const f of o.fields) {
        const v = r[f.k]; if (v == null || v === '') { if (f.req) fail(`${sys.id}.${o.id}.${r.id}: ${f.k} is required and blank`); continue; }
        if (f.of && !s.get(f.of, v)) fail(`${sys.id}.${o.id}.${r.id}: ${f.k} points at ${v}, which isn't there`);
        if (f.opts && !f.opts.includes(v)) fail(`${sys.id}.${o.id}.${r.id}: ${f.k} "${v}" isn't one of the choices`);
    }
}
// The mistakes the tasks are about must cost points.
const MISTAKES = [
    ['petition', 3, (s) => s.update('contact', 'c2', { anum: 'A209-443-817' }), /wrong A-Number/], ['petition', 7, (s, D) => s.add('event', { kind: 'Expiry reminder', contact: 'c8', date: D.add(97), reminder: '2 weeks before' }), /outside the window/], ['petition', 8, (s) => s.update('form', 'f1', { status: 'Filed' }), /Ready for review/],
    ['lead', 2, (s, D) => s.add('appt', { lead: 'l1', date: D.today }), /Nothing was booked/], ['lead', 3, (s) => s.update('appt', s.added('appt')[0].id, { time: '14:30' }), /clear of the attorney/], ['lead', 7, (s) => note(s, 'lead', 'l8', 'You should file a provisional.', 'email'), /no advice/],
    ['matter', 2, (s) => s.update('time', s.added('time')[1].id, { matter: 'm3' }), /right Torres/], ['matter', 4, (s, D) => s.add('event', { title: 'Hearing', date: D.wd(9) }), /only one hearing/], ['matter', 6, (s) => s.add('trust', { matter: 'm3', type: 'Deposit', amount: 900 }), /Elena/],
    ['lien', 5, (s) => s.update('lien', 'l2', { status: 'Agreed' }), /not Agreed/], ['lien', 7, (s) => s.update('project', 'p7', { phase: 'Ready to disburse' }), /not moved/], ['lien', 8, (s) => s.remove('lien', 'l8'), /Released/],
    ['client', 4, (s) => s.update('meeting', s.added('meeting')[0].id, { time: '08:15' }), /works for both/], ['client', 6, (s) => s.add('ticket', { contact: 'c12', company: 'o7', owner: EA }), /No second ticket/], ['client', 7, (s) => s.update('deal', 'd5', { stage: 'Closed won' }), /No other deal/],
    ...MORE.flatMap((m) => m.MISTAKES)
];
for (const [id, t, spoil, re] of MISTAKES) { const sys = SYSTEMS[id], s = new Store(sys, { epoch: DATES[0] }); SOLVE[id][t](s, s.D); spoil(s, s.D); const g = grade(sys.tasks[t - 1], s), hit = g.items.find((i) => re.test(i.t)); if (!hit || hit.ok) fail(`${id} ${t}: the mistake "${re}" isn't caught`); }
console.log(`${n} solved tasks, ${MISTAKES.length} mistakes checked.`);
const worded = ([id, t, type, rid, body]) => {
    const sys = SYSTEMS[id], s = new Store(sys, { epoch: '2026-12-21' }); SOLVE[id][t](s, s.D); let n = 0;
    if (type === 'cap') { s.update('post', rid, { caption: body }); n = 1; } else if (type === 'addr') { s.update('order', rid, { address: body }); n = 1; }
    else if (type === 'desc') s.added('product').forEach((p) => { s.update('product', p.id, { desc: body }); n++; });
    else if (type === 'task') s.added('task').forEach((p) => { s.update('task', p.id, { notes: body }); n++; });
    else s.all('activity').filter((a) => s.isNew('activity', a) && a.type === type && (!rid || a.rid === rid)).forEach((a) => { s.update('activity', a.id, { body, subject: '' }); n++; });
    const g = grade(sys.tasks[t - 1], s); return { n, score: g.score, lost: g.items.filter((i) => !i.ok).map((i) => i.t).join('; ') };
};
for (const x of FAIR) { const r = worded(x); if (!r.n || r.score !== 100) fail(`${x[0]} ${x[1]}: a fair answer scored ${r.score} (${r.lost || 'nothing to reword'}): “${x[4]}”`); }
for (const x of WRONG) { const r = worded(x); if (!r.n || r.score === 100) fail(`${x[0]} ${x[1]}: a mistake cost nothing: “${x[4]}”`); }
console.log(`${FAIR.length} fair wordings and ${WRONG.length} mistakes in words graded.`);
// every task has both endings ("What happened next")
{ const w = {}; new Function('window', fs.readFileSync(path.join(process.cwd(), 'simulators/cms/outcomes.js'), 'utf8'))(w);
  for (const [id, s] of Object.entries(SYSTEMS)) s.tasks.forEach((t, i) => { const o = (w.CMS_OUTCOMES[id] || [])[i]; if (t.id !== i + 1 || !o || o.length !== 2 || !o.every((x) => x && x.length > 15)) fail(`${id} task ${t.id}: needs its two endings in simulators/cms/outcomes.js`); }); }
// every system is a tool on the Training Hub (beside CASE CIRCLE and RING CIRCLE), on the landing page, and one a lesson can open
const page = (f) => fs.readFileSync(path.join(process.cwd(), f), 'utf8'), hub = page('programs.html'), front = page('index.html'), tools = page('decks/practice-tools.js');
for (const id of Object.keys(SYSTEMS)) {
    if (!hub.includes(`class="sim-banner" href="/simulators/${id}-circle.html"`)) fail(`${id}: no banner on the Training Hub (programs.html)`);
    if (!front.includes(`<li><b>${id.toUpperCase()} CIRCLE</b>`)) fail(`${id}: not in the toolkit on the landing page (index.html)`);
    if (!tools.includes(`/simulators/${id}-circle.html`)) fail(`${id}: not in decks/practice-tools.js`);
}
if (bad) { console.log(`${bad} failure(s).`); process.exit(1); }
console.log('Client management simulators: every answer key holds.');
