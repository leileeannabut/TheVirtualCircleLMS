/* SUPPORT CIRCLE — a help desk (prepares trainees for Zendesk-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Support VA)', TIER2 = 'Hugo Behr (Tier 2)', BILL = 'Sunita Rao (Billing)', BOSS = 'Leona Pike (Support manager)', STAFF = [ME, TIER2, BILL, BOSS];
const PRI = ['Urgent', 'High', 'Normal', 'Low'], name = (r) => [r.first, r.last].filter(Boolean).join(' ');
const { said } = H;

function seed(D) {
    const u = (id, first, last, email, phone, plan) => ({ id, first, last, email, phone, plan, notes: '' });
    const t = (id, no, subject, person, status, priority, team, message, x) => Object.assign({ id, no, subject, person, status, priority, team, message, assignee: '', made: D.today, due: '', topic: '', csat: '', source: 'Email' }, x);
    return {
        person: [u('u1', 'Agnes', 'Doyle', 'agnes.doyle@example.com', '(555) 014-1001', 'Basic'), u('u2', 'Bashir', 'Khoury', 'bashir.khoury@example.com', '(555) 014-1002', 'Plus'), u('u3', 'Cleo', 'Varga', 'cleo.varga@example.com', '(555) 014-1003', 'Plus'), u('u4', 'Desmond', 'Oyelaran', 'desmond.o@example.com', '(555) 014-1004', 'Basic'), u('u5', 'Edie', 'Falk', 'edie.falk@example.com', '(555) 014-1005', 'Business'), u('u6', 'Fabian', 'Lotz', 'fabian.lotz@example.com', '(555) 014-1006', 'Basic'), u('u7', 'Gia', 'Romano', 'gia.romano@example.com', '(555) 014-1007', 'Plus'), u('u8', 'Hank', 'Sorensen', 'hank.sorensen@example.com', '(555) 014-1008', 'Business')],
        ticket: [
            t('k1', '501', 'How do I share my thermostat?', 'u1', 'New', '', 'Support', 'My daughter wants to change the temperature from her phone too. How do I add her?'), t('k2', '502', 'Smoke alarm app says OFFLINE', 'u2', 'New', '', 'Support', 'My smoke alarm has been offline since last night and it does not beep when I press test. I have two small kids. Please help now.'), t('k3', '503', 'Charged twice this month', 'u3', 'New', '', 'Support', 'You charged my card twice for the Plus plan, $14.99 each.'), t('k4', '504', 'Dark mode?', 'u4', 'New', '', 'Support', 'Love the app. Will you ever add a dark mode?'),
            t('k5', '495', 'Doorbell video freezes', 'u5', 'Open', 'High', 'Support', 'The video freezes after 5 seconds, every time. I already restarted it, updated the app and moved the router next to the door. Model DB-200, app version 6.2.', { assignee: ME, made: D.add(-1), topic: 'Doorbell' }), t('k6', '498', 'Hub will not connect', 'u7', 'Open', 'Normal', 'Support', 'My new hub will not connect to the internet.', { assignee: ME, made: D.add(-1), topic: 'Hub' }), t('k7', '499', 'STILL not connected!!', 'u7', 'New', '', 'Support', 'It is Gia again. The light on the hub is red, not blue. Serial number HB-77120. Hello??', { source: 'Chat' }),
            t('k8', '490', 'I want my money back', 'u8', 'Open', 'High', 'Support', 'This is the THIRD broken camera you have sent me. I run a shop and I was robbed last week with no video. I want a full refund of $389 and I want it today.', { assignee: ME, made: D.add(-2), topic: 'Camera' }),
            t('k9', '470', 'Doorbell chime too quiet', 'u1', 'Solved', 'Low', 'Support', 'Can it be louder?', { made: D.add(-6), topic: 'Doorbell', csat: 'Good', assignee: ME }), t('k10', '473', 'Doorbell battery dies', 'u4', 'Solved', 'Normal', 'Support', 'The battery lasts two days.', { made: D.add(-6), topic: 'Doorbell', csat: 'Bad', assignee: ME }), t('k11', '476', 'Change my email', 'u6', 'Solved', 'Low', 'Support', 'New email address, please.', { made: D.add(-5), topic: 'Account', csat: 'Good', assignee: ME }), t('k12', '480', 'Doorbell video is blurry', 'u3', 'Solved', 'Normal', 'Tier 2', 'Everything looks foggy.', { made: D.add(-4), topic: 'Doorbell', csat: 'Good', assignee: TIER2 }), t('k13', '484', 'Hub keeps restarting', 'u2', 'Solved', 'High', 'Tier 2', 'It restarts every hour.', { made: D.add(-3), topic: 'Hub', csat: 'Good', assignee: TIER2 })
        ],
        article: [{ id: 'g1', title: 'Share a device with your family', status: 'Published', body: 'Open the app → Settings → Family → Invite. Type the person’s email address and choose Can control or Can view. They have 24 hours to accept.', link: 'help.nimbushome.example.com/family' }, { id: 'g2', title: 'Set up your hub', status: 'Published', body: 'Plug it in and wait for the blue light.', link: 'help.nimbushome.example.com/hub' }, { id: 'g3', title: 'Refund policy', status: 'Published', body: 'Support can refund up to $50. Anything over $50 needs the support manager’s approval first. Never promise a refund before it is approved.', link: 'help.nimbushome.example.com/refunds' }],
        task: [{ id: 't1', title: 'Update the holiday hours message', ticket: '', assignee: ME, due: D.wd(3), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'ticket', rid: 'k8', type: 'note', body: 'Order history checked: three replacements in 60 days, all confirmed faulty.', date: D.add(-1) }]
    };
}

const objects = {
    ticket: { one: 'Ticket', many: 'Tickets', icon: 'headset', title: (r) => `#${r.no} ${r.subject}`, layout: 'split', acts: ['email', 'note', 'call'], mergeable: true, board: 'status', track: ['status', 'priority', 'team', 'assignee'], pills: ['status', 'priority', 'csat'], cols: ['person', 'status', 'priority', 'team', 'assignee', 'topic', 'made', 'csat'], card: ['person', 'priority'], defaults: (D) => ({ status: 'New', made: D.today, team: 'Support', priority: '' }), sub: (r, q) => q.title('person', r.person),
        fields: [F('no', 'Ticket number', 't', 0, '*'), F('subject', 'Subject', 't', 0, '*'), F('person', 'Requester', 'r', 'person', '*'), F('message', 'Message', 'a'), F('status', 'Status', 's', ['New', 'Open', 'Pending', 'On hold', 'Solved'], '*'), F('priority', 'Priority', 's', PRI), F('team', 'Team', 's', ['Support', 'Tier 2', 'Billing', 'Product ideas'], '*'), F('assignee', 'Assigned to', 's', STAFF), F('topic', 'Topic', 's', ['Doorbell', 'Hub', 'Camera', 'Thermostat', 'Smoke alarm', 'Account', 'Billing', 'Idea']), F('source', 'Came by', 's', ['Email', 'Chat', 'Phone', 'Web form']), F('made', 'Opened', 'd'), F('csat', 'Customer rating', 's', ['Good', 'Bad'])],
        views: [['Not solved', (r) => r.status !== 'Solved'], ['New', (r) => r.status === 'New'], ['Solved', (r) => r.status === 'Solved'], ['All', () => true]] },
    person: { one: 'Customer', many: 'Customers', icon: 'users', title: name, layout: 'tabs', acts: ['note', 'call', 'email'], cols: ['email', 'phone', 'plan'], fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('plan', 'Plan', 's', ['Basic', 'Plus', 'Business']), F('notes', 'Notes', 'a')] },
    article: { one: 'Help article', many: 'Help center', icon: 'book', title: (r) => r.title, cols: ['status', 'link'], pills: ['status'], defaults: () => ({ status: 'Draft' }), fields: [F('title', 'Title', 't', 0, '*'), F('status', 'Status', 's', ['Draft', 'Published'], '*'), F('body', 'Article', 'a', 0, '*'), F('link', 'Link')] },
    task: todo(STAFF, [['ticket', 'Ticket']])
};

const tri = (id, l, pr, team, topic, hint) => [20, l, (q) => { const k = q.get('ticket', id); return [].concat(pr).includes(k.priority) && k.team === team && (!topic || k.topic === topic); }, hint];
const tasks = [
    { id: 1, level: 'Starter', title: 'Turn a voicemail into a ticket', from: 'Leona Pike, Support manager', skill: 'Ticket creation',
        brief: () => `This voicemail came in overnight:\n\n“Hi, this is Fabian Lotz, L-O-T-Z. My thermostat shows 90 degrees but the house is freezing. It started yesterday after the update. You can call me back at 555, 014, 1066. That’s my new number. Thanks.”\n\n• Make a ticket for Fabian: number 505, High priority, topic Thermostat, came by Phone, Support team, assigned to you, status Open.\n• Write the message in your own words with the facts: what it shows, what is really happening, and when it started.\n• Fabian already has a customer record. Update the phone number on it.`,
        checks: [
            [20, 'Ticket 505 is Fabian’s', (q) => q.added('ticket', (k) => k.person === 'u6' && String(k.no).trim() === '505').length > 0, 'Choose Fabian Lotz as the requester.'],
            [15, 'High priority, topic Thermostat', (q) => q.added('ticket', (k) => k.priority === 'High' && k.topic === 'Thermostat').length > 0, ''],
            [15, 'Open, by phone, assigned to you', (q) => q.added('ticket', (k) => k.status === 'Open' && k.source === 'Phone' && k.assignee === ME).length > 0, ''],
            [25, 'The message has the three facts', (q) => q.added('ticket', (k) => /90/.test(k.message || '') && /cold|freez/i.test(k.message) && /yesterday|update/i.test(k.message)).length > 0, '90 degrees on the screen, a cold house, since yesterday’s update.'],
            [20, 'Fabian’s phone number is up to date', (q) => H.phone(q.get('person', 'u6').phone, '5550141066'), '(555) 014-1066'],
            [5, 'No second customer record was made', (q) => !q.added('person').length, '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Answer with a help article', from: 'Leona Pike, Support manager', skill: 'First-contact resolution',
        brief: () => `Please answer ticket 501 from Agnes Doyle. The answer is in our Help center.\n\n• Reply by email from the ticket. Give the steps in plain words, say how long the invitation lasts, and include the article’s link.\n• Sort the ticket: Low or Normal priority, topic Thermostat, assigned to you.\n• The answer is complete, so set it to Solved.`,
        checks: [
            [25, 'The reply gives the steps', (q) => { const t = said(q, 'ticket', 'k1', 'email'); return /settings/i.test(t) && /family/i.test(t) && /invit/i.test(t); }, 'Settings → Family → Invite'],
            [15, 'It says the invitation lasts 24 hours', (q) => /24|one day|a day/i.test(said(q, 'ticket', 'k1', 'email')), ''],
            [20, 'It has the link', (q) => /help\.nimbushome\.example\.com\/family/i.test(said(q, 'ticket', 'k1', 'email')), ''],
            [15, 'The ticket is sorted and yours', (q) => { const k = q.get('ticket', 'k1'); return ['Low', 'Normal'].includes(k.priority) && k.topic === 'Thermostat' && k.assignee === ME; }, ''],
            [20, 'It is Solved', (q) => q.get('ticket', 'k1').status === 'Solved', ''],
            [5, 'No other ticket was changed', (q) => q.untouched('ticket', ['k1']), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Sort the new tickets', from: 'Leona Pike, Support manager', skill: 'Triage',
        brief: (D) => `Four new tickets need sorting: 501, 502, 503 and 504. Give each one a priority, a team and a topic.\n\n• Urgent: someone could be hurt. High: money or a device that doesn’t work at all. Normal or Low: questions and ideas.\n• Teams: Tier 2 for a device that has failed, Billing for charges, Product ideas for suggestions, Support for the rest.\n\nFor the urgent one, also reply right away: tell the customer to use another working smoke alarm tonight, and give Hugo a High priority task for today on the ticket.`,
        checks: [
            tri('k1', '501 is a Low or Normal question for Support', ['Low', 'Normal'], 'Support', 'Thermostat', 'How to share a device. Topic: Thermostat.'),
            tri('k2', '502 is Urgent, for Tier 2', 'Urgent', 'Tier 2', 'Smoke alarm', 'A smoke alarm that doesn’t work is a safety problem.'),
            tri('k3', '503 is High, for Billing', 'High', 'Billing', 'Billing', 'It is about money.'),
            tri('k4', '504 is a Low or Normal idea', ['Low', 'Normal'], 'Product ideas', 'Idea', ''),
            [10, 'Bashir was told to use another working alarm', (q) => /another|different|spare|backup|back-up|second|working/i.test(said(q, 'ticket', 'k2', 'email')) && /alarm|detector/i.test(said(q, 'ticket', 'k2', 'email')), ''],
            [10, 'Hugo has a High priority task on it today', (q, D) => H.todo(q, /Hugo/, D.today, (t) => t.priority === 'High' && t.ticket === 'k2'), '']
        ] },
    { id: 4, level: 'Core', title: 'Merge two tickets from one person', from: 'Leona Pike, Support manager', skill: 'Duplicate tickets',
        brief: () => `Gia Romano wrote twice about the same hub: tickets 498 and 499.\n\n• Read both. The second one has details we need.\n• Keep 498, the first one, and merge 499 into it.\n• Raise 498 to High.\n• Add an internal note with the light’s color and the serial number, so they aren’t lost.\n• Send Gia one reply: say sorry for the wait, say that you have both messages, and give one next step. Then set the ticket to Pending while we wait for the answer.`,
        checks: [
            [25, 'One ticket is left: 498', (q) => !!q.get('ticket', 'k6') && !q.get('ticket', 'k7'), 'Open 498 → Merge a duplicate.'],
            [10, '498 is High', (q) => q.get('ticket', 'k6').priority === 'High', ''],
            [25, 'The note has the red light and the serial number', (q) => { const t = said(q, 'ticket', 'k6', 'note'); return /red/i.test(t) && /77120/.test(t); }, 'Red light, HB-77120'],
            [25, 'Gia got one reply with an apology and a next step', (q) => { const a = q.logged('ticket', 'k6', 'email'), t = H.text(a); return a.length === 1 && /sorry|apolog/i.test(t) && /please|could you|can you|try|next/i.test(t); }, ''],
            [10, 'It is Pending', (q) => q.get('ticket', 'k6').status === 'Pending', ''],
            [5, 'No other ticket was changed', (q) => q.untouched('ticket', ['k6', 'k7']), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Escalate a technical problem', from: 'Leona Pike, Support manager', skill: 'Clean handoffs',
        brief: () => `Edie Falk’s doorbell (ticket 495) needs Tier 2. Hugo shouldn’t have to ask Edie anything twice.\n\n• Write an internal note for Hugo: the problem, the model, the app version, and everything Edie has already tried.\n• Move the ticket to the Tier 2 team, assign it to Hugo, and leave it Open.\n• Email Edie: Tier 2 has it now, no need to repeat the steps, and when to expect an answer (within one business day). Don’t promise that it will be fixed or replaced.`,
        checks: [
            [15, 'The note names the problem, the model and the version', (q) => { const t = said(q, 'ticket', 'k5', 'note'); return /freez|froze|\b(5|five) sec/i.test(t) && /DB-?200/i.test(t) && /6\.2/.test(t); }, ''],
            [20, 'The note lists all three things Edie tried', (q) => { const t = said(q, 'ticket', 'k5', 'note'); return /restart/i.test(t) && /updat/i.test(t) && /router/i.test(t); }, 'Restarted it, updated the app, moved the router.'],
            [20, 'It is with Hugo on Tier 2', (q) => { const k = q.get('ticket', 'k5'); return k.team === 'Tier 2' && k.assignee === TIER2; }, ''],
            [10, 'It is still Open', (q) => q.get('ticket', 'k5').status === 'Open', '', 'g'],
            [25, 'Edie knows who has it and when to expect an answer', (q) => { const t = said(q, 'ticket', 'k5', 'email'); return /tier 2|speciali|technical|hugo/i.test(t) && /business day|24 hours|tomorrow/i.test(t); }, ''],
            [10, 'The email promises no fix and no replacement', (q) => { const t = said(q, 'ticket', 'k5', 'email'); return t.length > 20 && !/(will|we.ll) (fix|replace|send you (a |an |the |your )?(new|replacement|another|free))|guarantee|promise/i.test(H.claims(t)); }, '']
        ] },
    { id: 6, level: 'Core', title: 'Calm an angry customer', from: 'Leona Pike, Support manager', skill: 'De-escalation and limits',
        brief: () => `Hank Sorensen is very upset (ticket 490), and has good reason. Read the ticket, the note on it, and our refund policy in the Help center.\n\n• Email Hank: name what went wrong, say sorry, and say what happens next and when. Don’t promise the refund, because it’s over your limit. Don’t blame anyone.\n• Give me an approval task: High priority, due today, on the ticket, with the amount and why you think it should be approved.\n• Raise the ticket to Urgent and set it to On hold until I answer.`,
        checks: [
            [20, 'The email says sorry and names the problem', (q) => { const t = said(q, 'ticket', 'k8', 'email'); return /sorry|apolog/i.test(t) && /camera|third|three/i.test(t); }, 'Three broken cameras.'],
            [20, 'It says what happens next, and when', (q) => { const t = said(q, 'ticket', 'k8', 'email'); return /manager|review|approv/i.test(t) && /today|tomorrow|hour|\bby\b/i.test(t); }, ''],
            [15, 'It doesn’t promise the refund', (q) => { const t = said(q, 'ticket', 'k8', 'email'); return t.length > 30 && !/(will|we.ll|have|we.ve|going to) (be )?(refund|(issue|process)(ed|ing)? (a|the|your|you)\b|giv(e|ing) you (a |the |your |back )?(full )?(refund|money|\$))|refund (is|has been|will be) (approved|on|issued|processed|sent)/i.test(H.claims(t)); }, 'Refunds over $50 need approval first.'],
            [25, 'Leona has the approval task: $389 and the reason', (q, D) => H.todo(q, /Leona/, D.today, (t, x) => t.priority === 'High' && t.ticket === 'k8' && H.money(x, 389) && /three|third|3|faulty|broken/i.test(x)), ''],
            [20, 'The ticket is Urgent and On hold', (q) => { const k = q.get('ticket', 'k8'); return k.priority === 'Urgent' && k.status === 'On hold'; }, '']
        ] },
    { id: 7, level: 'Advanced', title: 'Write a help article', from: 'Leona Pike, Support manager', skill: 'Knowledge base',
        brief: () => `People keep asking what the hub’s light means. Please write an article so they can help themselves.\n\nFacts from Tier 2:\n• Blue: connected.\n• Yellow, blinking: starting up. Wait 2 minutes.\n• Red: no internet. Unplug the hub, wait 30 seconds, plug it in again. If it’s still red, contact support and have the serial number ready (it’s on the bottom).\n\nCall it “What the light on your hub means”. Use short lines and simple words. Save it as a Draft with the link help.nimbushome.example.com/hub-light. Then give Hugo a task to check the facts before it goes live.`,
        checks: [
            [10, 'The article is there with the title and link', (q) => q.added('article', (g) => /light/i.test(g.title) && /hub/i.test(g.title) && /hub-light/i.test(g.link || '')).length > 0, ''],
            [20, 'It explains all three colors', (q) => q.added('article', (g) => /blue/i.test(g.body) && /yellow/i.test(g.body) && /red/i.test(g.body)).length > 0, ''],
            [20, 'It has the waiting times: 2 minutes and 30 seconds', (q) => q.added('article', (g) => /\b2\b|two/i.test(g.body) && /30|thirty/i.test(g.body)).length > 0, ''],
            [15, 'It says where the serial number is', (q) => q.added('article', (g) => /serial/i.test(g.body) && /bottom|under/i.test(g.body)).length > 0, ''],
            [10, 'It is in short lines', (q) => q.added('article', (g) => String(g.body).split('\n').filter((l) => l.trim()).length >= 4).length > 0, 'Put each color or step on its own line.'],
            [10, 'It is a Draft', (q) => q.added('article', (g) => g.status === 'Draft').length > 0, 'Hugo checks the facts first.'],
            [15, 'Hugo has the task to check it', (q) => H.todo(q, /Hugo/, '', (t, x) => /article|light|fact|check|review/i.test(x)), '']
        ] },
    { id: 8, level: 'Advanced', title: 'Report on last week’s tickets', from: 'Leona Pike, Support manager', skill: 'Support metrics',
        brief: (D) => `Please look at Tickets → Solved and send me a short report.\n\nGive me a task called “Weekly support report”, due ${D.long(D.wd(1))}, with:\n• how many tickets we solved\n• the satisfaction score: Good ratings ÷ all ratings, as a percentage\n• the topic people asked about most, and how many times\n• the one Bad rating: whose it was and what it was about\n• one idea to get fewer of those tickets\n\nThen email the customer who gave the Bad rating, from their ticket, and offer to help again.`,
        checks: [
            [10, 'Leona has the task, on time', (q, D) => H.todo(q, /Leona/, D.wd(1), (t) => /report/i.test(t.title)), (D) => D.long(D.wd(1))],
            [15, 'Five tickets were solved', (q) => H.todo(q, /Leona/, '', (t, x) => /\b5\b|five/i.test(x)), ''],
            [20, 'The satisfaction score is 80%', (q) => H.todo(q, /Leona/, '', (t, x) => /\b80\b/.test(x)), '4 Good ÷ 5 ratings'],
            [15, 'Doorbells came up most, 3 times', (q) => H.todo(q, /Leona/, '', (t, x) => /doorbell/i.test(x) && /\b3\b|three/i.test(x)), ''],
            [15, 'It names Desmond and the battery', (q) => H.todo(q, /Leona/, '', (t, x) => /desmond|oyelaran/i.test(x) && /batter/i.test(x)), 'Ticket 473'],
            [20, 'Desmond got an offer to help again', (q) => /sorry|help|batter/i.test(said(q, 'ticket', 'k10', 'email') + said(q, 'person', 'u4', 'email')), ''],
            [5, 'No rating or ticket was changed', (q) => q.untouched('ticket'), '', 'g']
        ] }
];

define({ id: 'support', name: 'SUPPORT CIRCLE', sim: 'Support Circle', niche: 'Customer Support', like: 'Zendesk', firm: 'Nimbus Home', icon: 'headset', accent: '#0e7490', dark: '#0c2f3a', tint: '#e8f7fb',
    intro: 'Work a help desk: sort and answer tickets, use the help center, hand problems to the right team, calm upset customers and report on the week.',
    nav: [['home', 'Dashboard', 'home'], ['obj:ticket', 'Tickets', 'headset'], ['board:ticket', 'Ticket board', 'layers'], ['obj:person', 'Customers', 'users'], ['obj:article', 'Help center', 'book'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['ticket', 'person', 'article', 'task'], order: { person: ['ticket'], ticket: ['task'] },
    calendar: [{ obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'ticket', date: 'made', cls: 'soft', when: (r) => r.status !== 'Solved' }],
    dash: (q) => ({ tiles: [[q.all('ticket').filter((t) => t.status === 'New').length, 'New tickets', 'obj:ticket'], [q.all('ticket').filter((t) => !t.priority && t.status !== 'Solved').length, 'With no priority', 'obj:ticket'], [q.all('ticket').filter((t) => t.assignee === ME && t.status !== 'Solved').length, 'Assigned to you', 'obj:ticket'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['ticket', 'Tickets by status'], lists: [['New tickets', 'ticket', q.all('ticket').filter((t) => t.status === 'New')], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['How-to answer', 'email', 'Re: [subject]', 'Hello [customer],\n\nThank you for writing to us. Here is how:\n1. [step]\n2. [step]\n\nMore here: [link]\n\nNimbus Home Support'], ['Passed to Tier 2', 'email', 'Re: [subject]', 'Hello [customer],\n\nI’ve passed this to our Tier 2 team with everything you told me, so you won’t need to repeat it. You’ll hear from them [when].\n\nNimbus Home Support']], acts: {} });
})();
