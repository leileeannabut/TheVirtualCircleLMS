/* CAMPAIGN CIRCLE — a social media agency's clients, leads and content (prepares trainees for GoHighLevel-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Social Media VA)', STAFF = [ME, 'Priya Lund (Account manager)', 'Cole Bastian (Agency owner)'];
const STAGES = ['New lead', 'Contacted', 'Call booked', 'Won', 'Lost'], FLOWS = ['None', 'New lead: 5-day follow-up', 'Appointment reminders', 'Monthly newsletter'];
const name = (r) => [r.first, r.last].filter(Boolean).join(' ');
const { said } = H;

function seed(D) {
    const c = (id, first, last, account, phone, email, x) => Object.assign({ id, first, last, account, phone, email, source: 'Website form', tags: '', dnd: 'No', flow: 'None', notes: '' }, x);
    const p = (id, title, account, channel, status, date, time, caption, x) => Object.assign({ id, title, account, channel, status, date, time, caption, link: '', reach: '', clicks: '', leads: '' }, x);
    return {
        account: [
            { id: 'a1', name: 'Fern & Flour Bakery', industry: 'Food', owner: 'Odile Marchetti', email: 'odile@fernflour.example.com', phone: '(555) 011-1001', voice: 'Warm and playful. Always say “baked this morning”. No more than 3 hashtags.', link: 'fernflour.example.com/order', budget: 400 },
            { id: 'a2', name: 'Summit Physio', industry: 'Health', owner: 'Dr. Kwame Boadi', email: 'kwame@summitphysio.example.com', phone: '(555) 011-1002', voice: 'Calm and professional. Never promise a cure or a result.', link: 'summitphysio.example.com/book', budget: 900 },
            { id: 'a3', name: 'Harbor Lane Homes', industry: 'Home services', owner: 'Mireille Tan', email: 'mireille@harborlane.example.com', phone: '(555) 011-1003', voice: 'Friendly and practical. Prices only when the owner confirms them.', link: 'harborlane.example.com/quote', budget: 600 }
        ],
        contact: [
            c('c1', 'Joss', 'Whitby', 'a2', '(555) 011-2001', 'joss.whitby@example.com', { source: 'Facebook ad', tags: 'knee pain' }), c('c2', 'Lena', 'Orsini', 'a2', '(555) 011-2002', 'lena.orsini@example.com', { source: 'Instagram' }), c('c3', 'Martin', 'Achebe', 'a3', '(555) 011-2003', 'martin.achebe@example.com', { flow: 'New lead: 5-day follow-up', tags: 'kitchen quote, newsletter' }), c('c4', 'Dalia', 'Renner', 'a3', '(555) 011-2004', 'dalia.renner@example.com', { tags: 'newsletter', flow: 'Monthly newsletter' }),
            c('c5', 'Tobi', 'Lindqvist', 'a1', '(555) 011-2005', 'tobi.l@example.com', { source: 'Instagram' }), c('c6', 'Grace', 'Pemberton', 'a1', '(555) 011-2006', 'grace.p@example.com'), c('c7', 'Rafi', 'Haddad', 'a2', '(555) 011-2007', 'rafi.haddad@example.com', { source: 'Facebook ad' }), c('c8', 'Noor', 'Castell', 'a3', '(555) 011-2008', 'noor.castell@example.com'), c('c9', 'Bram', 'Ellison', 'a1', '(555) 011-2009', 'bram.e@example.com')
        ],
        opp: [
            { id: 'o1', name: 'Joss Whitby – knee assessment', contact: 'c1', account: 'a2', stage: 'Contacted', value: 120 }, { id: 'o2', name: 'Martin Achebe – kitchen quote', contact: 'c3', account: 'a3', stage: 'New lead', value: 8500 }, { id: 'o3', name: 'Dalia Renner – deck repair', contact: 'c4', account: 'a3', stage: 'Won', value: 2400 }, { id: 'o4', name: 'Rafi Haddad – back pain visit', contact: 'c7', account: 'a2', stage: 'New lead', value: 120 }, { id: 'o5', name: 'Grace Pemberton – birthday cake', contact: 'c6', account: 'a1', stage: 'Won', value: 95 }
        ],
        post: [
            p('p1', 'Sourdough Saturday', 'a1', 'Instagram', 'Approved', '', '', 'Baked this morning: our sourdough is out of the oven. Come early! #sourdough #bakery'), p('p2', 'Meet the baker', 'a1', 'Facebook', 'Approved', '', '', 'Odile has been up since 4. Say hello! Baked this morning, as always.'), p('p3', 'Holiday box preorder', 'a1', 'Instagram', 'Needs approval', '', '', 'Holiday boxes are here. Baked this morning, gone by noon. #holidaybox'), p('p4', 'Cinnamon roll reel', 'a1', 'Instagram', 'Approved', '', '', 'Baked this morning. Swirled by hand. #cinnamonroll'),
            p('p5', 'Desk stretches', 'a2', 'LinkedIn', 'Changes requested', D.wd(4), '09:00', 'Three desk stretches that will cure your back pain for good. Free assessment this month for $49!', { link: 'summitphysio.example.com/book' }),
            p('p6', 'Spring gutters', 'a3', 'Facebook', 'Published', D.add(-26), '10:00', 'Is your gutter ready for the rain?', { reach: 4200, clicks: 96, leads: 6 }), p('p7', 'Before and after: the Diaz deck', 'a3', 'Instagram', 'Published', D.add(-19), '12:00', 'From splinters to Sunday lunch.', { reach: 7850, clicks: 214, leads: 11 }), p('p8', 'Paint colors that sell', 'a3', 'Facebook', 'Published', D.add(-12), '10:00', 'Five colors buyers love.', { reach: 9100, clicks: 88, leads: 3 }), p('p9', 'Free quote week', 'a3', 'Instagram', 'Published', D.add(-5), '12:00', 'Book a free quote this week.', { reach: 3650, clicks: 142, leads: 4 }), p('p10', 'Knee myths', 'a2', 'Facebook', 'Published', D.add(-8), '09:00', 'Is running bad for your knees?', { reach: 5100, clicks: 77, leads: 2 })
        ],
        inbox: [
            { id: 'i1', from: 'Bram Ellison', account: 'a1', channel: 'Instagram message', status: 'New', message: 'Hi! Do you do gluten-free birthday cakes? How do I order one?', date: D.today }, { id: 'i2', from: 'Sunny_Side_22', account: 'a1', channel: 'Facebook comment', status: 'New', message: 'Found a piece of plastic in my croissant today. Disgusting. My son nearly swallowed it.', date: D.today }, { id: 'i3', from: 'GrowFast Followers', account: 'a1', channel: 'Instagram message', status: 'New', message: '🔥 10,000 REAL followers for $20!! Click here now', date: D.today }, { id: 'i4', from: 'Grace Pemberton', account: 'a1', channel: 'Facebook comment', status: 'Closed', message: 'The cake was perfect, thank you!', date: D.add(-3) }
        ],
        appt: [{ id: 'e1', title: 'Assessment: Lena Orsini', contact: 'c2', account: 'a2', date: D.wd(3), time: '10:00', dur: 45, status: 'Confirmed' }, { id: 'e2', title: 'Staff meeting', contact: '', account: 'a2', date: D.wd(3), time: '13:00', dur: 60, status: 'Confirmed' }, { id: 'e3', title: 'Assessment: returning patient', contact: '', account: 'a2', date: D.wd(3), time: '14:30', dur: 45, status: 'Confirmed' }],
        task: [{ id: 't1', title: 'Collect October photos from Odile', account: 'a1', contact: '', assignee: ME, due: D.wd(2), priority: 'Normal', status: 'Open', notes: '' }],
        activity: [{ id: 'v1', obj: 'contact', rid: 'c4', type: 'text', body: 'Dalia: “STOP. Please take me off your list.”', date: D.today }, { id: 'v2', obj: 'contact', rid: 'c1', type: 'call', subject: 'Knee assessment', body: 'Joss is free after 1 PM, and would like the first opening.', date: D.add(-1) }, { id: 'v3', obj: 'post', rid: 'p5', type: 'email', subject: 'Changes, please', body: 'Dr. Boadi: “We can’t say cure. And the assessment is $59, not free and not $49. Please fix both and send it back to me.”', date: D.add(-1) }]
    };
}

const objects = {
    account: { one: 'Client account', many: 'Client accounts', icon: 'briefcase', title: (r) => r.name, layout: 'split', acts: ['note', 'call', 'email'], cols: ['industry', 'owner', 'email', 'budget'], fields: [F('name', 'Business name', 't', 0, '*'), F('industry', 'Industry'), F('owner', 'Owner'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('link', 'Booking or order link'), F('budget', 'Ad budget each month', '$'), F('voice', 'Brand voice and rules', 'a')] },
    contact: { one: 'Contact', many: 'Contacts', icon: 'users', title: name, layout: 'three', acts: ['note', 'call', 'email', 'text'], mergeable: true, track: ['flow', 'dnd'], cols: ['account', 'phone', 'email', 'source', 'flow', 'dnd'], defaults: () => ({ dnd: 'No', flow: 'None' }), sub: (r, q) => q.title('account', r.account),
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name'), F('account', 'Client account', 'r', 'account', '*'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('source', 'Source', 's', ['Facebook ad', 'Instagram', 'Website form', 'Referral', 'Walk-in']), F('tags', 'Tags'), F('flow', 'Automated workflow', 's', FLOWS), F('dnd', 'Do not disturb', 's', ['No', 'Yes']), F('notes', 'About', 'a')] },
    opp: { one: 'Opportunity', many: 'Opportunities', icon: 'chart', title: (r) => r.name, layout: 'split', acts: ['note', 'call'], board: 'stage', sum: 'value', track: ['stage'], pills: ['stage'], cols: ['contact', 'account', 'stage', 'value'], card: ['account', 'value'], defaults: () => ({ stage: 'New lead' }), fields: [F('name', 'Opportunity', 't', 0, '*'), F('contact', 'Contact', 'r', 'contact', '*'), F('account', 'Client account', 'r', 'account', '*'), F('stage', 'Stage', 's', STAGES, '*'), F('value', 'Value', '$')], views: [['Open', (r) => !['Won', 'Lost'].includes(r.stage)], ['All', () => true]] },
    post: { one: 'Post', many: 'Posts', icon: 'slides', title: (r) => r.title, layout: 'split', acts: ['note', 'email'], board: 'status', track: ['status'], pills: ['status'], cols: ['account', 'channel', 'status', 'date', 'time', 'reach', 'clicks', 'leads'], card: ['account', 'channel', 'date'], defaults: () => ({ status: 'Draft' }),
        validate: (r) => r.status === 'Scheduled' && !(r.date && r.time) ? 'A scheduled post needs a date and a time.' : '',
        fields: [F('title', 'Post name', 't', 0, '*'), F('account', 'Client account', 'r', 'account', '*'), F('channel', 'Channel', 's', ['Instagram', 'Facebook', 'LinkedIn', 'TikTok'], '*'), F('status', 'Status', 's', ['Draft', 'Needs approval', 'Changes requested', 'Approved', 'Scheduled', 'Published'], '*'), F('date', 'Post date', 'd'), F('time', 'Post time', 'h'), F('caption', 'Caption', 'a'), F('link', 'Link'), F('reach', 'Reach', 'n'), F('clicks', 'Clicks', 'n'), F('leads', 'Leads', 'n')], views: [['All', () => true], ['Not published', (r) => r.status !== 'Published'], ['Published', (r) => r.status === 'Published']] },
    inbox: { one: 'Conversation', many: 'Conversations', icon: 'message', title: (r) => `${r.from} · ${r.channel}`, layout: 'split', acts: ['text', 'note'], board: 'status', track: ['status'], pills: ['status'], cols: ['account', 'message', 'status', 'date'], card: ['account', 'message'], defaults: (D) => ({ status: 'New', date: D.today }), fields: [F('from', 'From', 't', 0, '*'), F('account', 'Client account', 'r', 'account'), F('channel', 'Channel', 's', ['Instagram message', 'Facebook comment', 'Text', 'Email']), F('status', 'Status', 's', ['New', 'Escalated', 'Closed', 'Spam'], '*'), F('message', 'Message', 'a'), F('date', 'Received', 'd')] },
    appt: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'contact', 'account', 'status'], pills: ['status'], defaults: () => ({ dur: 45, status: 'Confirmed' }), fields: [F('title', 'Title', 't', 0, '*'), F('contact', 'Contact', 'r', 'contact'), F('account', 'Client account', 'r', 'account'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('status', 'Status', 's', ['Confirmed', 'Completed', 'No-show', 'Cancelled'])] },
    task: todo(STAFF, [['account', 'Client account'], ['contact', 'Contact']])
};

const tasks = [
    { id: 1, level: 'Starter', title: 'Add a lead from a Facebook ad', from: 'Priya Lund, Account manager', skill: 'Contacts and pipeline',
        brief: () => `A new lead came in from the Summit Physio ad:\n\nESME CALLOWAY\n(555) 011-2050 · esme.calloway@example.com\n“My shoulder has hurt since tennis season.”\n\n• Add Esme as a contact under Summit Physio, source Facebook ad, tag “shoulder pain”.\n• Start the 5-day new lead follow-up.\n• Add an opportunity named “Esme Calloway – shoulder assessment” in New lead, worth $120.\n• Put what Esme said in a note on the contact.`,
        checks: [
            [20, 'Esme is a contact with the right phone and email', (q) => q.added('contact', (c) => H.eq(name(c), 'Esme Calloway') && H.phone(c.phone, '5550112050') && H.eq(c.email, 'esme.calloway@example.com')).length > 0, ''],
            [10, 'The account is Summit Physio and the source is Facebook ad', (q) => q.added('contact', (c) => c.account === 'a2' && c.source === 'Facebook ad').length > 0, ''],
            [10, 'The tag is there', (q) => q.added('contact', (c) => /shoulder pain/i.test(c.tags || '')).length > 0, ''],
            [15, 'The new lead follow-up is on', (q) => q.added('contact', (c) => /^New lead/.test(c.flow)).length > 0, 'Automated workflow, on the contact.'],
            [25, 'The opportunity is linked, in New lead, worth $120', (q) => q.added('opp', (o) => o.account === 'a2' && o.stage === 'New lead' && H.is(o.value, 120) && q.isNew('contact', { id: o.contact })).length > 0, 'Link it to Esme and to Summit Physio.'],
            [15, 'A note keeps what Esme said', (q) => q.added('contact').some((c) => /tennis|shoulder/i.test(said(q, 'contact', c.id, 'note'))), ''],
            [5, 'One contact and one opportunity were added', (q) => q.added('contact').length === 1 && q.added('opp').length === 1, '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Schedule the approved posts', from: 'Priya Lund, Account manager', skill: 'Content calendar',
        brief: (D) => `Please schedule Fern & Flour’s posts for next week. Only the ones Odile has approved.\n\n• Sourdough Saturday: ${D.long(D.wd(3))}, 8:00 AM\n• Meet the baker: ${D.long(D.wd(4))}, 12:00 PM\n• Cinnamon roll reel: ${D.long(D.wd(5))}, 5:30 PM\n• Holiday box preorder: ${D.long(D.wd(6))}, 8:00 AM\n\nSet each one to Scheduled. If one isn’t approved yet, leave it alone and email Odile about it from the post.`,
        checks: [
            [20, 'Sourdough Saturday is scheduled', (q, D) => { const p = q.get('post', 'p1'); return p.status === 'Scheduled' && p.date === D.wd(3) && p.time === '08:00'; }, (D) => `${D.long(D.wd(3))}, 8:00 AM`],
            [20, 'Meet the baker is scheduled', (q, D) => { const p = q.get('post', 'p2'); return p.status === 'Scheduled' && p.date === D.wd(4) && p.time === '12:00'; }, (D) => `${D.long(D.wd(4))}, 12:00 PM`],
            [20, 'The cinnamon roll reel is scheduled', (q, D) => { const p = q.get('post', 'p4'); return p.status === 'Scheduled' && p.date === D.wd(5) && p.time === '17:30'; }, (D) => `${D.long(D.wd(5))}, 5:30 PM`],
            [15, 'The holiday box post was not scheduled', (q) => q.get('post', 'p3').status === 'Needs approval', 'Odile hasn’t approved it.', 'g'],
            [20, 'Odile was asked to approve the holiday box post', (q) => /approv|okay|\bok\b|look|happy with|\byes\b|sign.?off|good to (go|post)|go.ahead/i.test(said(q, 'post', 'p3', 'email') + said(q, 'account', 'a1', 'email')), 'Open Holiday box preorder → Email.'],
            [5, 'No caption was changed', (q) => ['p1', 'p2', 'p3', 'p4'].every((i) => q.get('post', i).caption === q.was('post', i).caption), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Write a post and send it for approval', from: 'Priya Lund, Account manager', skill: 'Captions in a brand voice',
        brief: (D) => `Fern & Flour has a new pistachio croissant, out on ${D.long(D.wd(5))}. Please write the Instagram post.\n\n• Read the brand voice on the Fern & Flour account first and follow it.\n• Tell people what to do (order or visit), and put the order link in the Link field.\n• Post date ${D.long(D.wd(5))}, 8:00 AM.\n• Set it to Needs approval, then email Odile from the post to ask for a yes by ${D.long(D.wd(2))}.`,
        checks: [
            [15, 'The post is there for Fern & Flour, on Instagram', (q) => q.added('post', (p) => p.account === 'a1' && p.channel === 'Instagram').length > 0, ''],
            [20, 'The caption is about the pistachio croissant and says “baked this morning”', (q) => q.added('post', (p) => /pistachio/i.test(p.caption || '') && /baked this morning/i.test(p.caption || '')).length > 0, 'The brand voice asks for that phrase.'],
            [10, 'It has no more than 3 hashtags', (q) => q.added('post', (p) => p.account === 'a1' && p.caption).some((p) => (p.caption.match(/#\w+/g) || []).length <= 3), ''],
            [15, 'It tells people what to do, with the order link', (q) => q.added('post', (p) => /order|visit|come|stop by|tap|grab|pre-?order/i.test(p.caption || '') && /fernflour\.example\.com\/order/i.test((p.link || '') + p.caption)).length > 0, ''],
            [15, 'The date and time are right', (q, D) => q.added('post', (p) => p.date === D.wd(5) && p.time === '08:00').length > 0, (D) => D.long(D.wd(5))],
            [10, 'It waits for approval', (q) => q.added('post', (p) => p.status === 'Needs approval').length > 0, 'Nothing is scheduled before the client says yes.'],
            [15, 'Odile was asked, with a date to answer by', (q) => { const t = q.added('post').map((p) => said(q, 'post', p.id, 'email')).join(' ') + said(q, 'account', 'a1', 'email'); return /approv|yes|okay|\bok\b/i.test(t) && /\bby\b|before|no later than|until|deadline/i.test(t); }, '']
        ] },
    { id: 4, level: 'Core', title: 'Fix a post the client sent back', from: 'Priya Lund, Account manager', skill: 'Revisions and compliance',
        brief: () => `Dr. Boadi sent back Summit Physio’s “Desk stretches” post. The email is on the post.\n\nPlease rewrite the caption with every change the doctor asked for, and check it against the brand voice on the account. Keep the date and time. Then set it back to Needs approval and email Dr. Boadi what you changed.`,
        checks: [
            [25, 'The caption no longer promises a cure', (q) => { const c = q.get('post', 'p5').caption || ''; return c.length > 20 && !/cure|for good|guarantee|forever/i.test(H.claims(c)); }, 'A health business can’t promise a result.'],
            [20, 'The price is $59', (q) => { const c = q.get('post', 'p5').caption || ''; return H.money(c, 59) && !H.money(c, 49); }, ''],
            [15, 'It no longer says the assessment is free', (q) => { const c = q.get('post', 'p5').caption || ''; return c !== q.was('post', 'p5').caption && !/(?<!feel )\bfree\b/i.test(c); }, ''],
            [15, 'It is back in Needs approval', (q) => q.get('post', 'p5').status === 'Needs approval', ''],
            [15, 'Dr. Boadi knows what changed', (q) => { const t = said(q, 'post', 'p5', 'email') + said(q, 'account', 'a2', 'email'); return /59|price/i.test(t) && /cure|claim|promise|wording|for good|guarantee|\bline\b|sentence|phrase/i.test(t); }, 'Name both changes: the wording and the price.'],
            [10, 'The date, time and channel were kept', (q, D) => { const p = q.get('post', 'p5'); return p.date === D.wd(4) && p.time === '09:00' && p.channel === 'LinkedIn'; }, '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Clear the inbox', from: 'Priya Lund, Account manager', skill: 'Community management',
        brief: () => `Three new messages for Fern & Flour. Please open Conversations and handle each one:\n\n• A question we can answer: gluten-free cakes are available with 72 hours’ notice, through the order link on the account. Reply and close it.\n• A complaint about food safety: reply kindly, ask them to message us privately, and don’t admit fault or offer money. Set it to Escalated and give me a High priority task for today.\n• Spam: mark it as Spam and don’t reply.`,
        checks: [
            [20, 'Bram got the answer: 72 hours and the order link', (q) => { const t = said(q, 'inbox', 'i1', 'text'); return /72|three days|3 days/i.test(t) && /fernflour\.example\.com\/order/i.test(t); }, 'Reply with “Text” on the conversation.'],
            [10, 'Bram’s conversation is closed', (q) => q.get('inbox', 'i1').status === 'Closed', ''],
            [20, 'The complaint got a kind reply that moves it to private', (q) => { const t = said(q, 'inbox', 'i2', 'text'); return /sorry|apolog|thank(s| you) for (telling|letting|sharing|reaching|bringing|your)|concern/i.test(t) && /message|\bdm\b|private|call|email/i.test(t); }, ''],
            [10, 'The reply doesn’t admit fault or offer money', (q) => { const t = said(q, 'inbox', 'i2', 'text'); return t.length > 5 && !/our fault|our mistake|we (caused|messed)|refund|compensat|free (box|croissant|cake)|\$\d/i.test(t); }, 'That is for the owner to decide.'],
            [20, 'It is Escalated, and Priya has a High priority task today', (q, D) => q.get('inbox', 'i2').status === 'Escalated' && H.todo(q, /Priya/, D.today, (t) => t.priority === 'High'), ''],
            [10, 'The spam is marked as Spam', (q) => q.get('inbox', 'i3').status === 'Spam', ''],
            [10, 'Nobody replied to the spam', (q) => !q.logged('inbox', 'i3', 'text').length, '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Book a call from the pipeline', from: 'Priya Lund, Account manager', skill: 'Appointments and reminders',
        brief: (D) => `Joss Whitby wants a knee assessment at Summit Physio on ${D.long(D.wd(3))}. It takes 45 minutes. The clinic is open 9:00 AM to 5:00 PM. Read the last call on Joss’s record for the times that suit.\n\n• Book the first time that is free on the calendar and works for Joss.\n• Move the opportunity to Call booked.\n• Start the appointment reminders.\n• Text Joss the day and time.`,
        checks: [
            [15, 'The assessment is booked with Joss for 45 minutes', (q) => q.added('appt', (a) => a.contact === 'c1' && +a.dur === 45).length > 0, ''],
            [10, 'It is on the right day', (q, D) => q.added('appt', (a) => a.contact === 'c1' && a.date === D.wd(3)).length > 0, (D) => D.long(D.wd(3))],
            [30, 'It starts at the first time that works', (q, D) => q.added('appt', (a) => a.contact === 'c1' && a.date === D.wd(3) && a.time === '15:15').length > 0, 'Joss is free after 1:00 PM. The staff meeting ends at 2:00, and 2:00 to 2:45 would run into the 2:30. The next opening is 3:15 PM.'],
            [15, 'The opportunity is in Call booked', (q) => q.get('opp', 'o1').stage === 'Call booked', ''],
            [15, 'The appointment reminders are on', (q) => q.get('contact', 'c1').flow === 'Appointment reminders', ''],
            [10, 'Joss got a text with the time', (q) => /3:15/.test(said(q, 'contact', 'c1', 'text')), ''],
            [5, 'No other appointment was moved', (q) => q.untouched('appt', [], true), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Handle an opt-out', from: 'Cole Bastian, Agency owner', skill: 'Consent and compliance',
        brief: () => `Someone at Harbor Lane Homes texted STOP this morning. Find who it was in the contacts’ history. We have to act on it today:\n\n• Turn on Do not disturb and stop any automated workflow.\n• Take the “newsletter” tag off.\n• Don’t send another text or email, not even to say it’s done.\n• Note on the contact what they asked, when, and what you did.\n• Then check Harbor Lane’s other contacts. Martin Achebe did NOT opt out, so leave Martin’s follow-up running.`,
        checks: [
            [25, 'Dalia’s Do not disturb is on', (q) => q.get('contact', 'c4').dnd === 'Yes', 'Dalia Renner texted STOP. Look at the activity on each Harbor Lane contact.'],
            [20, 'Dalia’s workflow is stopped', (q) => q.get('contact', 'c4').flow === 'None', ''],
            [15, 'The newsletter tag is gone', (q) => !/newsletter/i.test(q.get('contact', 'c4').tags || ''), ''],
            [25, 'The note says what was asked and what you did', (q) => { const t = said(q, 'contact', 'c4', 'note'); return /stop|opt|unsubscrib|remove/i.test(t) && /disturb|dnd|workflow|tag|removed|turned/i.test(t); }, ''],
            [10, 'No message was sent to Dalia', (q) => !q.logged('contact', 'c4', ['text', 'email']).length, 'After STOP, nothing more goes out.', 'g'],
            [5, 'Nobody else was changed', (q) => q.untouched('contact', ['c4']), 'Martin’s follow-up should still be running.', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Write the monthly report', from: 'Cole Bastian, Agency owner', skill: 'Reporting',
        brief: (D) => `Mireille at Harbor Lane Homes wants to know what the last month brought in. Use the four posts we published for them (Posts → Published), and only theirs.\n\nPut a note on the Harbor Lane account with:\n• total reach, total clicks and total leads\n• the cost per lead: their monthly ad budget divided by the leads\n• the post that brought the most leads\n\nThen email Mireille the same numbers in plain words with one suggestion for next month, and give yourself a task on the account, due ${D.long(D.wd(3))}, to draft more posts like the best one.`,
        checks: [
            [15, 'The total reach is right', (q) => H.money(said(q, 'account', 'a3', 'note'), 24800), '4,200 + 7,850 + 9,100 + 3,650 = 24,800. Knee myths belongs to Summit Physio.'],
            [15, 'The total clicks are right', (q) => H.money(said(q, 'account', 'a3', 'note'), 540), '96 + 214 + 88 + 142 = 540'],
            [15, 'The total leads are right', (q) => H.money(said(q, 'account', 'a3', 'note'), 24), '6 + 11 + 3 + 4 = 24'],
            [15, 'The cost per lead is $25', (q) => H.money(said(q, 'account', 'a3', 'note'), 25), '$600 ÷ 24 leads'],
            [15, 'It names the best post for leads', (q) => /diaz|before and after/i.test(said(q, 'account', 'a3', 'note')), 'Paint colors had the most reach, but the Diaz deck brought 11 leads.'],
            [15, 'Mireille got the numbers and a suggestion', (q) => { const t = said(q, 'account', 'a3', 'email'); return H.money(t, 24) && /next month|suggest|recommend|more|idea/i.test(t); }, ''],
            [10, 'You have the task, on time', (q, D) => H.todo(q, /Me \(/, D.wd(3), (t) => t.account === 'a3'), (D) => D.long(D.wd(3))]
        ] }
];

define({ id: 'campaign', name: 'CAMPAIGN CIRCLE', sim: 'Campaign Circle', niche: 'Social Media Management', like: 'GoHighLevel', firm: 'Brightside Social', icon: 'message', accent: '#c02669', dark: '#3b1230', tint: '#fdeef5',
    intro: 'Run a small agency’s client accounts: leads, a content calendar with client approvals, the shared inbox, appointments, automated follow-ups and the monthly report.',
    nav: [['home', 'Dashboard', 'home'], ['obj:account', 'Client accounts', 'briefcase'], ['obj:contact', 'Contacts', 'users'], ['board:opp', 'Pipeline', 'cards'], ['board:post', 'Content board', 'layers'], ['obj:post', 'Posts', 'file'], ['obj:inbox', 'Conversations', 'message'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['contact', 'opp', 'post', 'appt', 'task'], order: { account: ['post', 'contact', 'opp', 'task'], contact: ['opp', 'appt', 'task'] },
    calendar: [{ obj: 'appt', date: 'date', time: 'time' }, { obj: 'post', date: 'date', time: 'time', cls: 'soft' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('post').filter((p) => p.status === 'Needs approval').length, 'Posts waiting for approval', 'board:post'], [q.all('inbox').filter((p) => p.status === 'New').length, 'New conversations', 'obj:inbox'], [q.all('opp').filter((p) => !['Won', 'Lost'].includes(p.stage)).length, 'Open opportunities', 'board:opp'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['opp', 'Opportunities by stage'], lists: [['Next appointments', 'appt', q.all('appt').filter((m) => m.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Approval request', 'email', 'For your approval: [post]', 'Hello [first name],\n\nYour next post is ready: [post]. Could you approve it, or tell me what to change, by [date]?\n\nThank you,\nBrightside Social'], ['Appointment confirmed', 'text', '', 'Hi [first name], you’re booked for [day] at [time]. Reply here if you need to change it.']], acts: {} });
})();
