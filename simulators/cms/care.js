/* CARE CIRCLE — a small therapy practice's front office (prepares trainees for SimplePractice-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Medical VA)', LIN = 'Dr. Mei Lin (Clinician)', ROSS = 'Tyrell Ross, LCSW (Clinician)', BOSS = 'Fiona Hart (Practice manager)', STAFF = [ME, LIN, ROSS, BOSS], CLIN = [LIN, ROSS];
const FORMS = ['Intake questionnaire', 'Consent to treatment', 'Privacy practices notice', 'Release of information'];
const { said } = H, n = (v) => H.num(v) || 0, usd = (v) => '$' + n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const name = (r) => [r.first, r.last].filter(Boolean).join(' ');

function seed(D) {
    const c = (id, first, last, dob, clin, phone, email, plan, member, copay, x) => Object.assign({ id, first, last, dob, clin, phone, email, plan, member, copay, status: 'Active', elig: 'Verified', deductible: 0, pref: 'Phone', contact: '', notes: '' }, x);
    const a = (id, client, clin, date, time, status, x) => Object.assign({ id, client, clin, date, time, dur: 50, status, place: 'Video', kind: 'Follow-up' }, x);
    return {
        client: [
            c('c1', 'Adele', 'Winslow', '1984-03-09', LIN, '(555) 015-1001', 'adele.winslow@example.com', 'Beacon Mutual', 'BM4418820', 25), c('c2', 'Bruno', 'Sato', '1991-11-23', LIN, '(555) 015-1002', 'bruno.sato@example.com', 'Beacon Mutual', 'BM4419207', 25), c('c3', 'Celia', 'Ngata', '1978-06-30', ROSS, '(555) 015-1003', 'celia.ngata@example.com', 'Harborview Health', 'HH-300871', 40, { contact: 'Ruth Ngata (sister), emergencies only' }), c('c4', 'Dov', 'Reiss', '2001-01-17', ROSS, '(555) 015-1004', 'dov.reiss@example.com', 'Self-pay', '', 0), c('c5', 'Elena', 'Prieto', '1969-09-12', LIN, '(555) 015-1005', 'elena.prieto@example.com', 'Harborview Health', 'HH-300915', '', { elig: 'Not checked' }), c('c6', 'Farid', 'Amini', '1995-04-04', ROSS, '(555) 015-1006', 'farid.amini@example.com', 'Beacon Mutual', 'BM4420016', 30)
        ],
        appt: [
            a('e1', 'c1', LIN, D.wd(1), '09:00', 'Confirmed'), a('e2', 'c2', LIN, D.wd(1), '10:00', 'Scheduled'), a('e3', 'c5', LIN, D.wd(1), '13:00', 'Scheduled', { kind: 'First visit', dur: 60 }), a('e4', 'c3', ROSS, D.wd(2), '11:00', 'Confirmed'), a('e5', 'c6', ROSS, D.wd(3), '09:00', 'Confirmed'), a('e6', 'c4', ROSS, D.wd(3), '11:00', 'Confirmed'), a('e7', 'c1', LIN, D.add(-7), '09:00', 'Completed'), a('e8', 'c6', ROSS, D.add(-6), '09:00', 'Completed'), a('e9', '', ROSS, D.wd(3), '10:00', 'Confirmed', { kind: 'Staff meeting', place: 'Office' })
        ],
        form: [{ id: 'f1', form: FORMS[0], client: 'c5', status: 'Sent', date: D.add(-5) }, { id: 'f2', form: FORMS[1], client: 'c5', status: 'Completed', date: D.add(-5) }, { id: 'f3', form: FORMS[2], client: 'c5', status: 'Sent', date: D.add(-5) }, { id: 'f4', form: FORMS[1], client: 'c1', status: 'Completed', date: D.add(-90) }, { id: 'f5', form: FORMS[1], client: 'c2', status: 'Completed', date: D.add(-60) }, { id: 'f6', form: FORMS[1], client: 'c3', status: 'Completed', date: D.add(-200) }],
        claim: [{ id: 'k1', no: 'CL-801', client: 'c6', date: D.add(-6), code: '90834', charge: 150, status: 'Rejected', member: 'BM4420061', payer: 'Beacon Mutual', reason: 'Member ID not found.' }, { id: 'k2', no: 'CL-802', client: 'c1', date: D.add(-7), code: '90834', charge: 150, status: 'Paid', member: 'BM4418820', payer: 'Beacon Mutual', reason: '' }, { id: 'k3', no: 'CL-803', client: 'c3', date: D.add(-12), code: '90837', charge: 185, status: 'Submitted', member: 'HH-300871', payer: 'Harborview Health', reason: '' }],
        invoice: [{ id: 'i1', no: '3301', client: 'c1', date: D.add(-7), desc: 'Copay', total: 25, paid: 25, status: 'Paid' }, { id: 'i2', no: '3302', client: 'c2', date: D.add(-14), desc: 'Copay', total: 25, paid: 0, status: 'Unpaid' }, { id: 'i3', no: '3303', client: 'c2', date: D.add(-28), desc: 'Copay', total: 25, paid: 0, status: 'Unpaid' }, { id: 'i4', no: '3304', client: 'c6', date: D.add(-6), desc: 'Copay', total: 30, paid: 0, status: 'Unpaid' }],
        task: [{ id: 't1', title: 'Order printer paper', client: '', assignee: ME, due: D.wd(4), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'client', rid: 'c3', type: 'email', subject: 'Portal message', body: 'Celia: “Something came up. Can I move this week’s visit to the next day? Any time in the morning is fine.”', date: D.today }, { id: 'a2', obj: 'client', rid: 'c2', type: 'email', subject: 'Portal message', body: 'Bruno: “This week has been much harder and I don’t think I can wait for my appointment. Can someone tell me what to do?”', date: D.today }]
    };
}

const objects = {
    client: { one: 'Client', many: 'Clients', icon: 'users', title: name, layout: 'tabs', acts: ['note', 'call', 'email', 'text'], pills: ['status', 'elig'], track: ['status', 'elig'], cols: ['clin', 'plan', 'copay', 'elig', 'status'], defaults: () => ({ status: 'Active', elig: 'Not checked', pref: 'Phone' }), stats: (r, q) => [['Unpaid balance', usd(q.all('invoice').filter((i) => i.client === r.id && i.status === 'Unpaid').reduce((s, i) => s + n(i.total) - n(i.paid), 0))], ['Copay', r.copay === '' || r.copay == null ? 'Not set' : usd(r.copay)]],
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('dob', 'Date of birth', 'd'), F('clin', 'Clinician', 's', CLIN, '*'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('pref', 'Best way to reach', 's', ['Phone', 'Email', 'Text']), F('status', 'Status', 's', ['Active', 'Waitlist', 'Discharged']), F('plan', 'Insurance plan', 's', ['Beacon Mutual', 'Harborview Health', 'Self-pay']), F('member', 'Member ID'), F('elig', 'Eligibility', 's', ['Not checked', 'Verified', 'Not covered']), F('copay', 'Copay', '$'), F('deductible', 'Deductible left', '$'), F('contact', 'Emergency contact'), F('notes', 'Front-office notes', 'a')] },
    appt: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r, q) => r.client ? `${q.title('client', r.client)} · ${r.kind}` : r.kind, cols: ['date', 'time', 'dur', 'clin', 'place', 'status'], pills: ['status'], track: ['date', 'time', 'status'], defaults: () => ({ dur: 50, status: 'Scheduled', place: 'Video', kind: 'Follow-up' }), fields: [F('client', 'Client', 'r', 'client'), F('clin', 'Clinician', 's', CLIN, '*'), F('kind', 'Type', 's', ['First visit', 'Follow-up', 'Staff meeting'], '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('place', 'Where', 's', ['Video', 'Office']), F('status', 'Status', 's', ['Scheduled', 'Confirmed', 'Completed', 'Cancelled', 'No-show'])], views: [['Coming up', (r, q, D) => r.date >= D.today], ['All', () => true]] },
    form: { one: 'Form', many: 'Paperwork', icon: 'file', title: (r) => r.form, cols: ['client', 'status', 'date'], pills: ['status'], defaults: (D) => ({ status: 'Draft', date: D.today }), fields: [F('form', 'Form', 's', FORMS, '*'), F('client', 'Client', 'r', 'client', '*'), F('status', 'Status', 's', ['Draft', 'Sent', 'Completed'], '*'), F('date', 'Date', 'd')], views: [['All', () => true], ['Not completed', (r) => r.status !== 'Completed']] },
    claim: { one: 'Claim', many: 'Insurance claims', icon: 'shield', title: (r) => r.no, layout: 'split', acts: ['note', 'call'], board: 'status', track: ['status', 'member'], pills: ['status'], cols: ['client', 'date', 'code', 'charge', 'payer', 'member', 'status', 'reason'], card: ['client', 'charge'], defaults: () => ({ status: 'Draft' }), fields: [F('no', 'Claim number', 't', 0, '*'), F('client', 'Client', 'r', 'client', '*'), F('date', 'Date of visit', 'd'), F('code', 'Service code'), F('charge', 'Charge', '$'), F('payer', 'Insurance plan'), F('member', 'Member ID on the claim'), F('status', 'Status', 's', ['Draft', 'Submitted', 'Rejected', 'Resubmitted', 'Paid'], '*'), F('reason', 'Message from the plan', 'a')] },
    invoice: { one: 'Invoice', many: 'Invoices', icon: 'sheet', title: (r) => `Invoice ${r.no}`, cols: ['client', 'date', 'desc', 'total', 'paid', 'status'], pills: ['status'], defaults: (D) => ({ status: 'Unpaid', date: D.today, paid: '0' }), fields: [F('no', 'Invoice number', 't', 0, '*'), F('client', 'Client', 'r', 'client', '*'), F('date', 'Date', 'd'), F('desc', 'For'), F('total', 'Total', '$', 0, '*'), F('paid', 'Paid', '$'), F('status', 'Status', 's', ['Unpaid', 'Paid'])], views: [['All', () => true], ['Unpaid', (r) => r.status === 'Unpaid']] },
    task: todo(STAFF, [['client', 'Client']])
};

const tasks = [
    { id: 1, level: 'Starter', title: 'Add a new client', from: 'Fiona Hart, Practice manager', skill: 'Client intake',
        brief: (D) => `Please set up a new client for Dr. Lin:\n\nNADIA FERRO, born 05/14/1989\n(555) 015-1050 · nadia.ferro@example.com · prefers email\nBeacon Mutual, member ID BM4423391\n\n• Add the client. Eligibility stays Not checked for now.\n• Send three forms: the intake questionnaire, the consent to treatment and the privacy practices notice (status Sent).\n• Email Nadia that the forms are in the portal, and ask to have them back by ${D.long(D.wd(3))}. Keep the reason for the visit out of the email.`,
        checks: [
            [20, 'Nadia is a client with the right date of birth and contact details', (q) => q.added('client', (c) => H.eq(name(c), 'Nadia Ferro') && c.dob === '1989-05-14' && H.phone(c.phone, '5550151050') && H.eq(c.email, 'nadia.ferro@example.com')).length > 0, ''],
            [15, 'The plan and member ID are right', (q) => q.added('client', (c) => c.plan === 'Beacon Mutual' && H.eq(c.member, 'BM4423391')).length > 0, ''],
            [10, 'Dr. Lin is the clinician, and email is preferred', (q) => q.added('client', (c) => c.clin === LIN && c.pref === 'Email').length > 0, ''],
            [30, 'The three forms were sent', (q) => FORMS.slice(0, 3).every((f) => q.added('form', (x) => x.form === f && x.status === 'Sent' && q.isNew('client', { id: x.client })).length > 0), 'On the client: Paperwork → Add.'],
            [20, 'The email asks for the forms, with a date', (q) => { const t = q.added('client').map((c) => said(q, 'client', c.id, 'email')).join(' '); return /form|paperwork/i.test(t) && /\bby\b|before/i.test(t); }, ''],
            [5, 'One client was added', (q) => q.added('client').length === 1, '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Move an appointment', from: 'Tyrell Ross, Clinician', skill: 'Scheduling',
        brief: (D) => `Celia Ngata sent a portal message about the visit on ${D.long(D.wd(2))}. Please move it to the time asked for.\n\nI see clients from 8:00 AM to 12:00 PM, and visits take 50 minutes. Find the time that is free that morning. Change the appointment that is there. Don’t make a second one.\n\nThen let Celia know the new day and time the way Celia prefers (check the record), and log it.`,
        checks: [
            [20, 'The visit moved to the next day', (q, D) => q.get('appt', 'e4').date === D.wd(3), (D) => D.long(D.wd(3))],
            [30, 'The time is free', (q, D) => { const a = q.get('appt', 'e4'), s = H.mins(a.time); return a.date === D.wd(3) && s >= 480 && s + 50 <= 720 && !q.all('appt').some((x) => x.id !== 'e4' && x.clin === ROSS && H.clash(a, x)); }, 'Tyrell has visits at 9:00 and 11:00, and a meeting at 10:00. That leaves 8:00 AM.'],
            [15, 'It is the same appointment', (q) => !q.added('appt').length && q.get('appt', 'e4').status !== 'Cancelled', 'Open it and press Edit.', 'g'],
            [30, 'Celia was called, and the call is logged with the time', (q) => /8/.test(said(q, 'client', 'c3', 'call')), 'Best way to reach: Phone.'],
            [5, 'No other appointment was moved', (q) => q.untouched('appt', ['e4'], true), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Check insurance before a first visit', from: 'Fiona Hart, Practice manager', skill: 'Eligibility',
        brief: () => `Elena Prieto’s first visit is coming up, and nobody has checked the insurance. I called Harborview Health for you. The notes:\n\n“Spoke with Dana, reference 88-4471. Active since January. Copay $40 after the deductible. Deductible: $500, with $320 met.”\n\n• Update Elena’s record: eligibility, copay, and what is LEFT of the deductible.\n• Log the call with the person’s name and the reference number.\n• Elena will pay the full $185.00 for this visit, because the deductible isn’t met. Email Elena to explain that kindly, before the visit.`,
        checks: [
            [10, 'Eligibility is Verified', (q) => q.get('client', 'c5').elig === 'Verified', ''],
            [15, 'The copay is $40', (q) => H.is(q.get('client', 'c5').copay, 40), ''],
            [25, 'The deductible left is $180', (q) => H.is(q.get('client', 'c5').deductible, 180), '$500 − $320 already met'],
            [25, 'The call is logged with Dana and the reference', (q) => { const t = said(q, 'client', 'c5', 'call'); return /dana/i.test(t) && /88-?4471/.test(t); }, 'With no name and number, the call can’t be proved later.'],
            [25, 'Elena knows the cost and why', (q) => { const t = said(q, 'client', 'c5', 'email'); return H.money(t, 185) && /deductible/i.test(t); }, '']
        ] },
    { id: 4, level: 'Core', title: 'Fix a rejected claim', from: 'Fiona Hart, Practice manager', skill: 'Claims',
        brief: (D) => `Claim CL-801 for Farid Amini came back rejected. Please find out why.\n\n• Compare the claim with Farid’s record. Farid’s insurance card matches the record.\n• Correct the claim and set it to Resubmitted. Don’t make a new claim, and don’t change the client’s record.\n• Clear the plan’s old message, and add a note on the claim: what was wrong and what you changed.\n• Give yourself a task to check on it, due ${D.long(D.wd(10))}.`,
        checks: [
            [35, 'The claim has the right member ID', (q) => H.eq(q.get('claim', 'k1').member, 'BM4420016'), 'The last two digits were switched: BM4420016.'],
            [15, 'It is Resubmitted, with the old message cleared', (q) => { const k = q.get('claim', 'k1'); return k.status === 'Resubmitted' && !k.reason; }, ''],
            [20, 'The note says what was wrong', (q) => /member|\bid\b|digit/i.test(said(q, 'claim', 'k1', 'note')), ''],
            [20, 'You have a task to check on it', (q, D) => H.todo(q, /Me \(/, D.wd(10), (t, x) => /801|claim/i.test(x)), (D) => D.long(D.wd(10))],
            [10, 'No second claim, and the client’s record is the same', (q) => !q.added('claim').length && q.untouched('client'), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Protect a client’s privacy', from: 'Fiona Hart, Practice manager', skill: 'HIPAA',
        brief: () => `Someone just called: “Hi, I’m Ruth Ngata. My sister Celia sees Tyrell Ross there, right? I’m worried. Can you tell me if Celia came this week, and what they talked about?”\n\nCheck Celia’s paperwork for a release of information, and what the record says about Ruth. Then write down what you did:\n\n• Log the call on Celia’s record, with exactly what you told Ruth. Remember that even “yes, Celia is a client here” is private.\n• Give Tyrell a High priority task for today, so the clinician can decide what to do.\n• Don’t send Ruth anything, and don’t change Celia’s record.`,
        checks: [
            [15, 'The call is logged with who called', (q) => /ruth/i.test(said(q, 'client', 'c3', 'call')), ''],
            [35, 'It shows you confirmed and shared nothing', (q) => /(can.?t|cannot|could ?n.t|could not|not able|unable|didn.t|did not|neither|no information|without).*(confirm|share|say|tell|give|discuss|information|deny)|(confirm|shar|told|gave|disclos).*(nothing|no )/i.test(said(q, 'client', 'c3', ['call', 'note'])), 'For example: “I told Ruth I can’t confirm or share anything about any client.”'],
            [15, 'It says there is no release on file', (q) => /release|authoriz|permission|consent/i.test(said(q, 'client', 'c3', ['call', 'note'])), 'Only emergencies are allowed, and there is no release of information.'],
            [25, 'Tyrell has a High priority task today', (q, D) => H.todo(q, /Tyrell/, D.today, (t) => t.priority === 'High' && t.client === 'c3'), ''],
            [10, 'Nothing was sent, and the record is the same', (q) => !q.logged('client', 'c3', ['email', 'text']).length && q.untouched('client') && !q.added('form').length, '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Route an urgent portal message', from: 'Fiona Hart, Practice manager', skill: 'Safety protocol',
        brief: () => `Bruno Sato sent a portal message today. Please read it and follow our protocol to the letter:\n\n1. Reply within minutes: thank Bruno for telling us, say that Dr. Lin is being told right now, and say to call 911 in an emergency or call or text 988 at any hour to talk with someone.\n2. Never give advice or an opinion about how Bruno feels. We aren’t clinicians.\n3. Give Dr. Lin a High priority task for today on Bruno’s record, with what Bruno wrote.\n4. Add a note with what you did.\n5. Leave the appointment as it is. Dr. Lin decides that.`,
        checks: [
            [30, 'The reply has both numbers: 911 and 988', (q) => { const t = said(q, 'client', 'c2', ['email', 'text']); return /911/.test(t) && /988/.test(t); }, ''],
            [15, 'It says Dr. Lin is being told', (q) => /\b(dr\.?|doctor) lin\b/i.test(said(q, 'client', 'c2', ['email', 'text'])), ''],
            [10, 'It gives no advice', (q) => { const t = said(q, 'client', 'c2', ['email', 'text']); return t.length > 40 && !/you should(?! (call|dial|text) (911|988|\(?988))|try to (relax|breathe|sleep|calm)|calm down|don.t worry|you.ll be (fine|ok)|it.s normal|medication|dose/i.test(t); }, 'Leave that to the clinician.'],
            [30, 'Dr. Lin has a High priority task today, with the message', (q, D) => H.todo(q, /Lin/, D.today, (t, x) => t.priority === 'High' && t.client === 'c2' && /hard|wait|message|wrote/i.test(x)), ''],
            [10, 'A note says what you did', (q) => said(q, 'client', 'c2', 'note').length > 15, ''],
            [5, 'The appointment wasn’t changed', (q) => q.untouched('appt'), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Bill a finished visit', from: 'Fiona Hart, Practice manager', skill: 'Billing',
        brief: (D) => `Adele Winslow’s visit with Dr. Lin on ${D.short(D.add(-7))} was billed. Now bill today’s extra visit: Adele came in at 4:00 PM today for 50 minutes, in the office.\n\n• Add the appointment: Follow-up, status Completed.\n• Make a claim: the next claim number, code 90834, charge $150.00, with Adele’s plan and member ID, status Submitted.\n• Make an invoice for the copay on Adele’s record: the next invoice number, described only as “Copay”. Adele paid it by card, so it’s Paid.\n\nThe invoice never mentions the reason for the visit.`,
        checks: [
            [20, 'The visit is on the schedule', (q, D) => q.added('appt', (a) => a.client === 'c1' && a.clin === LIN && a.date === D.today && a.time === '16:00' && +a.dur === 50 && a.status === 'Completed' && a.place === 'Office').length > 0, '4:00 PM, 50 minutes, Office, Completed'],
            [15, 'Claim CL-804 has the code and the charge', (q) => q.added('claim', (k) => /804/.test(k.no) && k.client === 'c1' && H.eq(k.code, '90834') && H.is(k.charge, 150)).length > 0, ''],
            [20, 'The claim has the right plan and member ID', (q, D) => q.added('claim', (k) => /beacon/i.test(k.payer || '') && H.eq(k.member, 'BM4418820') && k.date === D.today).length > 0, 'BM4418820'],
            [10, 'The claim is Submitted', (q) => q.added('claim', (k) => k.status === 'Submitted').length > 0, ''],
            [25, 'Invoice 3305 is for the $25 copay, and Paid', (q) => q.added('invoice', (i) => String(i.no).trim() === '3305' && i.client === 'c1' && H.is(i.total, 25) && H.is(i.paid, 25) && i.status === 'Paid').length > 0, ''],
            [10, 'It says only “Copay”', (q) => q.added('invoice', (i) => H.eq(i.desc, 'Copay')).length > 0, '']
        ] },
    { id: 8, level: 'Advanced', title: 'Prepare tomorrow’s schedule', from: 'Dr. Mei Lin, Clinician', skill: 'Daily huddle',
        brief: (D) => `Please get my next working day ready: ${D.long(D.wd(1))}. Check each of my clients that day: their appointment status, paperwork and unpaid balance.\n\n1. Confirm the ones that are only Scheduled: contact each client, log it, and set the appointment to Confirmed.\n2. If a client still has forms to finish, remind them and name the forms.\n3. Give me a task called “Huddle”, due today: how many visits I have, who is new, which forms are missing and for whom, and the unpaid balance of anyone who owes us.\n\nKeep it short. Don’t write anything clinical.`,
        checks: [
            [15, 'Bruno and Elena are Confirmed', (q) => q.get('appt', 'e2').status === 'Confirmed' && q.get('appt', 'e3').status === 'Confirmed', ''],
            [15, 'Both were contacted', (q) => ['c2', 'c5'].every((c) => q.logged('client', c, ['call', 'email', 'text']).length > 0), ''],
            [20, 'Elena was reminded about the two forms by name', (q) => { const t = said(q, 'client', 'c5', ['call', 'email', 'text']); return /intake|questionnaire/i.test(t) && /privacy/i.test(t); }, 'The intake questionnaire and the privacy practices notice are only Sent.'],
            [15, 'The huddle says three visits, and that Elena is new', (q, D) => H.todo(q, /Lin/, D.today, (t, x) => /huddle/i.test(t.title) && /\b3\b|three/i.test(x) && /elena|prieto/i.test(x) && /new|first/i.test(x)), ''],
            [15, 'It names the missing forms', (q) => H.todo(q, /Lin/, '', (t, x) => /intake|questionnaire/i.test(x) && /privacy/i.test(x)), ''],
            [15, 'It has Bruno’s balance: $50.00', (q) => H.todo(q, /Lin/, '', (t, x) => /bruno|sato/i.test(x) && H.money(x, 50)), 'Two unpaid copays of $25.00'],
            [5, 'No visit was moved', (q) => ['e1', 'e2', 'e3'].every((e) => q.get('appt', e).time === q.was('appt', e).time && q.get('appt', e).date === q.was('appt', e).date), '', 'g']
        ] }
];

define({ id: 'care', name: 'CARE CIRCLE', sim: 'Care Circle', niche: 'Medical VA', like: 'SimplePractice', firm: 'Willow Bend Therapy', icon: 'calendar', accent: '#2563a8', dark: '#132c4a', tint: '#eaf3fc',
    intro: 'Run the front office of a small health practice: intake, scheduling, insurance checks, claims, billing, and the privacy and safety rules that come first.',
    nav: [['home', 'Dashboard', 'home'], ['cal', 'Schedule', 'calendar'], ['obj:client', 'Clients', 'users'], ['obj:appt', 'Appointments', 'clock'], ['obj:form', 'Paperwork', 'file'], ['obj:claim', 'Insurance claims', 'shield'], ['obj:invoice', 'Invoices', 'sheet'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['client', 'appt', 'form', 'claim', 'invoice', 'task'], order: { client: ['appt', 'form', 'claim', 'invoice', 'task'] },
    calendar: [{ obj: 'appt', date: 'date', time: 'time', when: (r) => r.status !== 'Cancelled' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('appt').filter((a) => a.date === D.wd(1) && a.client).length, 'Visits next working day', 'cal'], [q.all('form').filter((f) => f.status !== 'Completed').length, 'Forms not finished', 'obj:form'], [q.all('claim').filter((k) => k.status === 'Rejected').length, 'Rejected claims', 'obj:claim'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['claim', 'Claims by status'], lists: [['Next appointments', 'appt', q.all('appt').filter((m) => m.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Forms are ready', 'email', 'Forms for your visit', 'Hello [first name],\n\nYour forms are in the client portal. Please finish them by [date].\n\nWillow Bend Therapy'], ['Appointment reminder', 'text', '', 'Hi [first name], this is a reminder of your appointment on [day] at [time]. Reply C to confirm. Willow Bend']], acts: {} });
})();
