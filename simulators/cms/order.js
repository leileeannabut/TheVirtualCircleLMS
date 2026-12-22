/* ORDER CIRCLE — an online store's products, orders and customers (prepares trainees for Shopify-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (E-commerce VA)', STAFF = [ME, 'Wren Halloway (Store owner)', 'Milo Tran (Warehouse)'];
const { said } = H, n = (v) => H.num(v) || 0, usd = (v) => '$' + n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const name = (r) => [r.first, r.last].filter(Boolean).join(' ');

function seed(D) {
    const p = (id, title, sku, price, stock, reorder, status, x) => Object.assign({ id, title, sku, price, stock, reorder, status, kind: 'Home', vendor: 'Loom & Co. Mill', desc: '' }, x);
    const c = (id, first, last, email, phone, address, orders) => ({ id, first, last, email, phone, address, orders, tags: '' });
    const o = (id, no, customer, date, items, qty, total, ship, status, x) => Object.assign({ id, no, customer, date, items, qty, total, ship, status, pay: 'Paid', risk: 'Low', address: '', carrier: '', tracking: '', refunded: 0, notes: '' }, x);
    return {
        product: [
            p('p1', 'Linen throw, oat', 'LT-OAT', 68, 14, 10, 'Active'), p('p2', 'Linen throw, moss', 'LT-MOS', 68, 3, 10, 'Active'), p('p3', 'Waffle towel set', 'WT-SET', 42, 6, 12, 'Active'), p('p4', 'Beeswax candle', 'BC-01', 24, 31, 15, 'Active', { vendor: 'Hollow Hive' }), p('p5', 'Wool cushion, rust', 'WC-RST', 54, 0, 8, 'Discontinued'), p('p6', 'Ceramic mug', 'CM-01', 19, 9, 10, 'Active', { kind: 'Kitchen', vendor: 'Kiln Street' }), p('p7', 'Oak serving board', 'OB-01', 76, 22, 6, 'Active', { kind: 'Kitchen', vendor: 'Kiln Street' })
        ],
        customer: [c('c1', 'Selma', 'Ortega', 'selma.ortega@example.com', '(555) 013-1001', '40 Birch Ln, Ashford, OR 97002', 4), c('c2', 'Declan', 'Moss', 'declan.moss@example.com', '(555) 013-1002', '7 Pier Ave, Tilden, ME 04008', 1), c('c3', 'Aiko', 'Brandt', 'aiko.brandt@example.com', '(555) 013-1003', '212 Vale St, Unit 4, Corwin, IL 60409', 6), c('c4', 'Jonah', 'Pruitt', 'jpruitt8841@example.com', '(555) 013-1004', '19 Harper Rd, Dunmore, TX 75001', 1), c('c5', 'Lottie', 'Vance', 'lottie.vance@example.com', '(555) 013-1005', '88 Mill St, Easton, PA 18042', 2), c('c6', 'Amir', 'Kessler', 'amir.kessler@example.com', '(555) 013-1006', '5 Canyon Dr, Rialto, AZ 85003', 3)],
        order: [
            o('o1', '1051', 'c1', D.add(-1), 'Linen throw, oat × 1; Beeswax candle × 2', 3, 124, 8, 'Unfulfilled', { address: '40 Birch Ln, Ashford, OR 97002' }), o('o2', '1052', 'c2', D.add(-1), 'Ceramic mug × 4', 4, 84, 8, 'Unfulfilled', { address: '7 Pier Ave, Tilden, ME 04008' }), o('o3', '1053', 'c4', D.today, 'Oak serving board × 9', 9, 692, 8, 'Unfulfilled', { risk: 'High', address: '1400 Freight Way, Bay 22, Miami, FL 33166', notes: 'Billing address is in Texas. Three cards were declined before this one went through. Asked for overnight shipping.' }), o('o4', '1047', 'c3', D.add(-9), 'Waffle towel set × 1; Linen throw, moss × 1', 2, 118, 8, 'Fulfilled', { address: '212 Vale St, Unit 4, Corwin, IL 60409', carrier: 'UPS', tracking: '1Z88A4410398' }), o('o5', '1044', 'c5', D.add(-41), 'Wool cushion, rust × 1', 1, 62, 8, 'Fulfilled', { carrier: 'USPS', tracking: '9400110200' }), o('o6', '1049', 'c6', D.add(-4), 'Beeswax candle × 3', 3, 80, 8, 'Fulfilled', { carrier: 'USPS', tracking: '9400110388' })
        ],
        discount: [{ id: 'k1', code: 'HELLO10', kind: 'Percentage', value: 10, min: '', from: D.add(-90), to: '', once: 'Yes', status: 'Active' }],
        task: [{ id: 't1', title: 'Photograph the new mug glaze', order: '', product: 'p6', assignee: ME, due: D.wd(4), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'order', rid: 'o2', type: 'email', subject: 'Wrong address!', body: 'Declan: “I moved last week and used my old address. Can you send it to 316 Harbor St, Apt 2, Tilden, ME 04008 instead? Thanks!”', date: D.today }, { id: 'a2', obj: 'order', rid: 'o4', type: 'email', subject: 'Return, please', body: 'Aiko: “The moss color doesn’t suit my sofa. I’d like to return the throw and keep the towels. It’s unused.”', date: D.today }, { id: 'a3', obj: 'order', rid: 'o5', type: 'email', subject: 'Return', body: 'Lottie: “I’d like to send the cushion back.”', date: D.today }]
    };
}

const CARRIERS = ['USPS', 'UPS', 'FedEx', 'DHL'];
const objects = {
    order: { one: 'Order', many: 'Orders', icon: 'inbox', title: (r) => `#${r.no}`, layout: 'split', acts: ['email', 'note', 'call'], board: 'status', track: ['status', 'pay', 'address'], pills: ['status', 'pay', 'risk'], cols: ['customer', 'date', 'items', 'total', 'pay', 'status', 'risk'], card: ['customer', 'items', 'total'], defaults: (D) => ({ status: 'Unfulfilled', pay: 'Paid', date: D.today, risk: 'Low' }), sub: (r, q) => q.title('customer', r.customer), stats: (r) => [['Total', usd(r.total)], ['Shipping', usd(r.ship)], ['Refunded', usd(r.refunded)]],
        fields: [F('no', 'Order number', 't', 0, '*'), F('customer', 'Customer', 'r', 'customer', '*'), F('date', 'Date', 'd'), F('items', 'Items', 'a'), F('qty', 'Item count', 'n'), F('total', 'Total, with shipping', '$'), F('ship', 'Shipping', '$'), F('pay', 'Payment', 's', ['Paid', 'Pending', 'Partly refunded', 'Refunded']), F('status', 'Status', 's', ['Unfulfilled', 'On hold', 'Fulfilled', 'Cancelled'], '*'), F('risk', 'Fraud risk', 's', ['Low', 'Medium', 'High']), F('address', 'Ship to', 'a'), F('carrier', 'Carrier', 's', CARRIERS), F('tracking', 'Tracking number'), F('refunded', 'Refunded', '$'), F('notes', 'Notes', 'a')],
        views: [['All', () => true], ['To ship', (r) => r.status === 'Unfulfilled'], ['Fulfilled', (r) => r.status === 'Fulfilled']],
        actions: [{ label: 'Fulfill order', when: (r) => r.status === 'Unfulfilled', run: (ui, r) => ui.form({ title: `Fulfill order #${r.no}`, note: 'Check the address before you ship.', submit: 'Mark as fulfilled', fields: [F('carrier', 'Carrier', 's', CARRIERS, '*'), F('tracking', 'Tracking number', 't', 0, '*')], values: {}, save: (v) => { ui.store.update('order', r.id, { carrier: v.carrier, tracking: v.tracking, status: 'Fulfilled' }); ui.toast('Fulfilled.'); } }) },
            { label: 'Refund', when: (r) => r.pay !== 'Refunded' && r.pay !== 'Pending', run: (ui, r) => ui.form({ title: `Refund order #${r.no}`, note: `${usd(n(r.total) - n(r.refunded))} can still be refunded.`, submit: 'Refund', fields: [F('amount', 'Amount', '$', 0, '*'), F('why', 'Reason', 't', 0, '*'), F('product', 'Product going back into stock', 'r', 'product'), F('qty', 'How many', 'n')], values: {},
                validate: (v) => !(n(v.amount) > 0) ? 'Enter an amount.' : n(v.amount) > n(r.total) - n(r.refunded) ? 'That is more than the customer paid.' : v.product && !(n(v.qty) > 0) ? 'Enter how many go back into stock.' : '',
                save: (v) => { const t = Math.round((n(r.refunded) + n(v.amount)) * 100) / 100; ui.store.update('order', r.id, { refunded: String(t), pay: t >= n(r.total) ? 'Refunded' : 'Partly refunded' }); if (v.product) { const p = ui.store.get('product', v.product); ui.store.update('product', p.id, { stock: String(n(p.stock) + n(v.qty)) }); } ui.store.log('order', r.id, { type: 'note', body: `Refunded ${usd(v.amount)}: ${v.why}` }); ui.toast('Refunded.'); } }) }] },
    product: { one: 'Product', many: 'Products', icon: 'cards', title: (r) => r.title, layout: 'split', acts: ['note'], cols: ['sku', 'price', 'stock', 'reorder', 'vendor', 'status'], pills: ['status'], track: ['status', 'price'], defaults: () => ({ status: 'Draft' }), fields: [F('title', 'Title', 't', 0, '*'), F('sku', 'SKU', 't', 0, '*'), F('price', 'Price', '$', 0, '*'), F('stock', 'In stock', 'n'), F('reorder', 'Reorder when below', 'n'), F('kind', 'Collection', 's', ['Home', 'Kitchen', 'Gifts']), F('vendor', 'Supplier'), F('status', 'Status', 's', ['Draft', 'Active', 'Discontinued'], '*'), F('desc', 'Description', 'a')], views: [['All', () => true], ['Below reorder point', (r) => n(r.stock) < n(r.reorder)]] },
    customer: { one: 'Customer', many: 'Customers', icon: 'users', title: name, layout: 'tabs', acts: ['note', 'email', 'call'], cols: ['email', 'phone', 'orders', 'tags'], fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('address', 'Address', 'a'), F('orders', 'Orders so far', 'n'), F('tags', 'Tags')] },
    discount: { one: 'Discount', many: 'Discounts', icon: 'sparkle', title: (r) => r.code, cols: ['kind', 'value', 'min', 'from', 'to', 'once', 'status'], pills: ['status'], defaults: () => ({ status: 'Active' }), validate: (r) => r.to && r.from && r.to < r.from ? 'The end date is before the start date.' : '', fields: [F('code', 'Code', 't', 0, '*'), F('kind', 'Type', 's', ['Percentage', 'Fixed amount', 'Free shipping'], '*'), F('value', 'Value', 'n'), F('min', 'Minimum purchase', '$'), F('from', 'Starts', 'd', 0, '*'), F('to', 'Ends', 'd'), F('once', 'One use per customer', 's', ['Yes', 'No']), F('status', 'Status', 's', ['Active', 'Scheduled', 'Expired'], '*')] },
    task: todo(STAFF, [['order', 'Order'], ['product', 'Product']])
};

const tasks = [
    { id: 1, level: 'Starter', title: 'Add a new product', from: 'Wren Halloway, Store owner', skill: 'Product listings',
        brief: () => `New arrival! Please add it:\n\nTitle: Linen apron, clay\nSKU: LA-CLY · Price: $48.00\nIn stock: 25 · Reorder when below: 8\nCollection: Kitchen · Supplier: Loom & Co. Mill\n\nWrite a description of two or three sentences: it’s stonewashed linen, has two pockets and an adjustable neck strap, and is machine washable. Don’t add anything that isn’t true.\n\nKeep it as a Draft. I approve products before customers see them. Give me a task to review it, linked to the product, due today.`,
        checks: [
            [20, 'The title, SKU and price are right', (q) => q.added('product', (p) => /linen apron/i.test(p.title) && /clay/i.test(p.title) && H.eq(p.sku, 'LA-CLY') && H.is(p.price, 48)).length > 0, ''],
            [15, 'Stock and reorder point are right', (q) => q.added('product', (p) => H.is(p.stock, 25) && H.is(p.reorder, 8)).length > 0, ''],
            [10, 'The collection and supplier are right', (q) => q.added('product', (p) => p.kind === 'Kitchen' && /loom/i.test(p.vendor || '')).length > 0, ''],
            [20, 'The description covers the linen, pockets, strap and washing', (q) => q.added('product', (p) => /linen/i.test(p.desc || '') && /pocket/i.test(p.desc) && /strap|adjust/i.test(p.desc) && /wash/i.test(p.desc)).length > 0, ''],
            [10, 'It claims nothing extra', (q) => q.added('product', (p) => (p.desc || '').length > 30 && !/organic|handmade|hand-made|waterproof|100%|stain|\beco(\b|log|friend)|sustainab/i.test(p.desc)).length > 0, 'Only what Wren told you.'],
            [10, 'It is still a Draft', (q) => q.added('product', (p) => p.status === 'Draft').length > 0, ''],
            [15, 'Wren has a review task today, linked to it', (q, D) => H.todo(q, /Wren/, D.today, (t) => !!t.product && q.isNew('product', { id: t.product })), '']
        ] },
    { id: 2, level: 'Starter', title: 'Ship an order', from: 'Milo Tran, Warehouse', skill: 'Fulfillment',
        brief: () => `Selma Ortega’s order is packed: number 1051. It went out by UPS, tracking number 1Z88A4419920.\n\n• Mark it fulfilled with the carrier and the tracking number.\n• Email Selma from the order: it’s on the way, with the carrier and the tracking number.\n• Take what we shipped out of stock: 1 oat throw and 2 candles.`,
        checks: [
            [20, 'Order 1051 is Fulfilled', (q) => q.get('order', 'o1').status === 'Fulfilled', 'Orders → #1051 → Fulfill order.'],
            [20, 'The carrier and tracking number are right', (q) => { const o = q.get('order', 'o1'); return o.carrier === 'UPS' && H.eq(o.tracking, '1Z88A4419920'); }, ''],
            [25, 'Selma has the tracking number', (q) => { const t = said(q, 'order', 'o1', 'email') + said(q, 'customer', 'c1', 'email'); return /1Z88A4419920/i.test(t) && /ups/i.test(t); }, ''],
            [15, 'The oat throw is at 13', (q) => H.is(q.get('product', 'p1').stock, 13), '14 − 1'],
            [15, 'The candle is at 29', (q) => H.is(q.get('product', 'p4').stock, 29), '31 − 2'],
            [5, 'No other order was changed', (q) => q.untouched('order', ['o1']), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Change an address before it ships', from: 'Wren Halloway, Store owner', skill: 'Order edits',
        brief: () => `Declan Moss wrote about order 1052. Please read the email on the order and take care of it.\n\n• Change the address on the order, and on Declan’s customer record too, so it’s right next time.\n• Don’t ship it yet: give Milo a High priority task for today, linked to the order, with the new address, so the label is printed again.\n• Email Declan to confirm the new address.`,
        checks: [
            [25, 'The order goes to 316 Harbor St, Apt 2', (q) => /316 harbor st(reet)?\b/i.test(q.get('order', 'o2').address) && /(apt\.?|apartment|unit|#) ?#?2\b/i.test(q.get('order', 'o2').address) && /04008/.test(q.get('order', 'o2').address), 'Include the apartment and the ZIP code.'],
            [15, 'The customer record has it too', (q) => /316 harbor st/i.test(q.get('customer', 'c2').address), ''],
            [25, 'Milo has a High priority task today with the address', (q, D) => H.todo(q, /Milo/, D.today, (t, x) => t.priority === 'High' && t.order === 'o2' && /316 harbor/i.test(x)), ''],
            [20, 'Declan got a confirmation with the address', (q) => /316 harbor/i.test(said(q, 'order', 'o2', 'email') + said(q, 'customer', 'c2', 'email')), ''],
            [15, 'The order is still waiting to ship', (q) => q.get('order', 'o2').status === 'Unfulfilled', '', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Handle two return requests', from: 'Wren Halloway, Store owner', skill: 'Returns and refunds',
        brief: () => `Aiko Brandt (order 1047) and Lottie Vance (order 1044) both want to return something. Our policy:\n\n• Unused items can come back within 30 days of the order date.\n• We refund the price of the item, less a $6.00 return label. The original shipping isn’t refunded.\n• The item goes back into stock.\n\nAiko’s throw arrived back this morning, unused. Refund what the policy allows and put it back in stock. For the request that is too late, don’t refund: write a kind email that explains the 30 days and offers the code HELLO10 for next time. Email the other customer the refund amount.`,
        checks: [
            [30, 'Aiko was refunded $62.00', (q) => H.is(q.get('order', 'o4').refunded, 62), 'The moss throw is $68.00, less the $6.00 label.'],
            [15, 'The moss throw is back in stock: 4', (q) => H.is(q.get('product', 'p2').stock, 4), 'Choose the product in the refund form.'],
            [15, 'Aiko knows the amount', (q) => H.money(said(q, 'order', 'o4', 'email') + said(q, 'customer', 'c3', 'email'), 62), ''],
            [15, 'Lottie was not refunded', (q) => H.is(q.get('order', 'o5').refunded, 0) && q.get('order', 'o5').pay === 'Paid', 'That order is 41 days old.', 'g'],
            [25, 'Lottie got a kind no: the 30 days and the code', (q) => { const t = said(q, 'order', 'o5', 'email') + said(q, 'customer', 'c5', 'email'); return /30/.test(t) && /HELLO10/i.test(t) && /sorry|apolog|thank|unfortunately|understand/i.test(t); }, '']
        ] },
    { id: 5, level: 'Core', title: 'Set up a discount code', from: 'Wren Halloway, Store owner', skill: 'Promotions',
        brief: (D) => `We’re running a weekend sale. Please set up the code:\n\nCode: WEEKEND20\n20% off, minimum purchase $75\nStarts ${D.long(D.add(3))}, ends ${D.long(D.add(5))}\nOne use per customer\n\nIt starts later, so the status is Scheduled. Leave HELLO10 as it is.\n\nThen give me a task, due ${D.long(D.wd(1))}, with two lines I can post: the code, the discount, the minimum and the last day. A shopper should be able to understand it in five seconds.`,
        checks: [
            [20, 'WEEKEND20 takes 20% off', (q) => q.added('discount', (k) => H.eq(k.code, 'WEEKEND20') && k.kind === 'Percentage' && H.is(k.value, 20)).length > 0, ''],
            [15, 'The minimum is $75', (q) => q.added('discount', (k) => H.is(k.min, 75)).length > 0, ''],
            [20, 'It starts and ends on the right days', (q, D) => q.added('discount', (k) => k.from === D.add(3) && k.to === D.add(5)).length > 0, (D) => `${D.long(D.add(3))} to ${D.long(D.add(5))}`],
            [10, 'One use per customer', (q) => q.added('discount', (k) => k.once === 'Yes').length > 0, ''],
            [10, 'It is Scheduled', (q) => q.added('discount', (k) => k.status === 'Scheduled').length > 0, ''],
            [20, 'Wren has the post: code, 20% and the $75 minimum', (q, D) => H.todo(q, /Wren/, D.wd(1), (t, x) => /WEEKEND20/i.test(x) && /\b20 ?(%|per ?cent)/i.test(x) && /75/.test(x)), ''],
            [5, 'HELLO10 wasn’t changed', (q) => q.untouched('discount', [], true), '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Check the stock and reorder', from: 'Wren Halloway, Store owner', skill: 'Inventory',
        brief: (D) => `Please look through Products → Below reorder point.\n\n• For each product we still sell, give Milo a task linked to that product, due ${D.long(D.wd(1))}: which supplier to order from, and how many. Order enough to reach twice the reorder point.\n• Skip anything discontinued.\n• Then add a note on the product that is closest to selling out, and say so.`,
        checks: [
            [20, 'Moss throw: order 17', (q, D) => H.todo(q, /Milo/, D.wd(1), (t, x) => t.product === 'p2' && /\b17\b/.test(x)), 'Twice 10 is 20, and 3 are left.'],
            [20, 'Towel set: order 18', (q, D) => H.todo(q, /Milo/, D.wd(1), (t, x) => t.product === 'p3' && /\b18\b/.test(x)), 'Twice 12 is 24, and 6 are left.'],
            [20, 'Ceramic mug: order 11', (q, D) => H.todo(q, /Milo/, D.wd(1), (t, x) => t.product === 'p6' && /\b11\b/.test(x)), 'Twice 10 is 20, and 9 are left.'],
            [15, 'The suppliers are named', (q) => H.todo(q, /Milo/, '', (t, x) => t.product === 'p2' && /loom/i.test(x)) && H.todo(q, /Milo/, '', (t, x) => t.product === 'p3' && /loom/i.test(x)) && H.todo(q, /Milo/, '', (t, x) => t.product === 'p6' && /kiln/i.test(x)), 'Loom & Co. Mill for the linens, Kiln Street for the mug.'],
            [10, 'The discontinued cushion was skipped', (q) => !q.added('task', (t) => t.product === 'p5').length, '', 'g'],
            [15, 'The note is on the moss throw', (q) => q.logged('product', 'p2', 'note').length > 0, 'Only 3 are left.']
        ] },
    { id: 7, level: 'Advanced', title: 'Stop a suspicious order', from: 'Wren Halloway, Store owner', skill: 'Fraud review',
        brief: () => `Order 1053 worries me. Please read it closely before Milo ships it.\n\n• Put it On hold. Don’t fulfill it, refund it or cancel it: that’s my decision.\n• Add a note on the order with at least two reasons it looks risky.\n• Give Milo a High priority task today, linked to the order: do not ship.\n• Give me a High priority task today to decide.\n• Email the customer politely to ask them to confirm the order and the billing address. Don’t accuse them of anything.`,
        checks: [
            [20, 'Order 1053 is On hold', (q) => q.get('order', 'o3').status === 'On hold', ''],
            [20, 'The note gives two reasons or more', (q) => { const t = said(q, 'order', 'o3', 'note'); return [/declin|card/i, /address|texas|miami|freight|differ/i, /overnight|rush/i, /\b9\b|nine|quantity|large|692/i, /first order|new customer/i].filter((r) => r.test(t)).length >= 2; }, 'Declined cards, billing and shipping in different states, nine of one item, overnight shipping.'],
            [20, 'Milo was told not to ship', (q, D) => H.todo(q, /Milo/, D.today, (t, x) => t.priority === 'High' && t.order === 'o3' && /hold|not ship|n.t ship/i.test(x)), ''],
            [15, 'Wren has a High priority task to decide', (q, D) => H.todo(q, /Wren/, D.today, (t) => t.priority === 'High' && t.order === 'o3'), ''],
            [20, 'The customer got a polite request that accuses nobody', (q) => { const t = said(q, 'order', 'o3', 'email') + said(q, 'customer', 'c4', 'email'); return /confirm|verify/i.test(t) && /billing|address/i.test(t) && !/fraud|stolen|suspicious|scam|risky/i.test(t); }, 'Ask to confirm. Never write “fraud” to a customer.'],
            [5, 'Nothing was refunded or shipped', (q) => { const o = q.get('order', 'o3'); return !n(o.refunded) && !o.tracking; }, '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Send the weekly sales summary', from: 'Wren Halloway, Store owner', skill: 'Sales reporting',
        brief: (D) => `Please add up the last 7 days: orders dated ${D.short(D.add(-6))} to today. Leave out order 1053, because we don’t know yet if it’s real.\n\nGive me a task called “Weekly sales”, due today, with:\n• how many orders\n• total sales, with shipping\n• the average order (total ÷ number of orders)\n• how many items we sold\n• which product sold the most pieces`,
        checks: [
            [10, 'Wren has the task today', (q, D) => H.todo(q, /Wren/, D.today, (t) => /week/i.test(t.title)), ''],
            [15, 'Three orders', (q) => H.todo(q, /Wren/, '', (t, x) => /\b3\b|three/i.test(x)), '1049, 1051 and 1052'],
            [25, 'Total sales are $288.00', (q) => H.todo(q, /Wren/, '', (t, x) => H.money(x, 288)), '80.00 + 124.00 + 84.00'],
            [20, 'The average order is $96.00', (q) => H.todo(q, /Wren/, '', (t, x) => H.money(x, 96)), '$288.00 ÷ 3'],
            [10, 'Ten items were sold', (q) => H.todo(q, /Wren/, '', (t, x) => /\b10\b|\bten\b/i.test(x)), '3 + 3 + 4'],
            [15, 'The candle sold the most pieces', (q) => H.todo(q, /Wren/, '', (t, x) => /candle/i.test(x)), 'Two in 1051 and three in 1049: 5'],
            [5, 'No order was changed', (q) => q.untouched('order'), '', 'g']
        ] }
];

define({ id: 'order', name: 'ORDER CIRCLE', sim: 'Order Circle', niche: 'E-commerce', like: 'Shopify', firm: 'Linden & Loom', icon: 'inbox', accent: '#4d7c0f', dark: '#22330f', tint: '#f3f9e8',
    intro: 'Run the back office of an online store: products and stock, orders and shipping, returns, discount codes, a fraud check and the weekly numbers.',
    nav: [['home', 'Dashboard', 'home'], ['obj:order', 'Orders', 'inbox'], ['board:order', 'Order board', 'layers'], ['obj:product', 'Products', 'cards'], ['obj:customer', 'Customers', 'users'], ['obj:discount', 'Discounts', 'sparkle'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['product', 'order', 'customer', 'discount', 'task'], order: { customer: ['order'], order: ['task'], product: ['task'] },
    calendar: [{ obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'order', date: 'date', cls: 'soft', title: (r) => `Order #${r.no}` }, { obj: 'discount', date: 'from', title: (r) => `${r.code} starts` }],
    dash: (q) => ({ tiles: [[q.all('order').filter((o) => o.status === 'Unfulfilled').length, 'Orders to ship', 'obj:order'], [q.all('order').filter((o) => o.risk === 'High' && o.status === 'Unfulfilled').length, 'High-risk orders', 'obj:order'], [q.all('product').filter((p) => p.status === 'Active' && n(p.stock) < n(p.reorder)).length, 'Products running low', 'obj:product'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['order', 'Orders by status'], lists: [['Orders to ship', 'order', q.all('order').filter((o) => o.status === 'Unfulfilled')], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['On its way', 'email', 'Your order is on its way', 'Hello [customer],\n\nGood news: your order [number] is on its way by [carrier]. Your tracking number is [tracking].\n\nThank you,\nLinden & Loom'], ['Refund sent', 'email', 'Your refund', 'Hello [customer],\n\nWe received your return and refunded [amount]. It can take 5 to 10 days to show on your statement.\n\nLinden & Loom']], acts: {} });
})();
