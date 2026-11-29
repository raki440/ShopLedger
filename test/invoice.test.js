const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function totals({ subtotal, discount, tax, cgst, sgst, total }) {
  return { subtotal, discount, tax, cgst, sgst, total };
}

test('#1001 invoice uses the 5% and 12% HSN slabs', () => {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      { id: 1, name: 'Rice', price: 100, qty: 2, hsn: '1006' },
      { id: 2, name: 'Ghee', price: 300, qty: 1, hsn: '0405' }
    ]
  };

  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(totals(billed), {
    subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546
  });
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(billed.lines.map(({ gstPercent, tax }) => [gstPercent, tax]), [
    [5, 10], [12, 36]
  ]);
  assert.deepEqual(printed.rows.map(({ hsn, gstPercent, lineTax }) => [hsn, gstPercent, lineTax]), [
    ['1006', 5, 10], ['0405', 12, 36]
  ]);
});

test('#1002 invoice applies SAVE10 before GST', () => {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [{ id: 3, name: 'Tea', price: 300, qty: 2, hsn: '0902' }]
  };

  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(totals(billed), {
    subtotal: 600, discount: 60, tax: 97.2, cgst: 48.6, sgst: 48.6, total: 637.2
  });
  assert.deepEqual(totals(printed), totals(billed));
  assert.equal(printed.rows[0].lineTax, 97.2);
});

test('#1004 invoice honors the SAVE10 cap on ₹2,240', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [{ id: 4, name: 'Coffee', price: 560, qty: 4, hsn: '0901' }]
  };

  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(totals(billed), {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2
  });
  assert.deepEqual(totals(printed), totals(billed));
  assert.equal(printed.rows[0].lineTax, 376.2);
});

test('#1008 invoice matches checkout for all 18% lines without a coupon', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      { id: 3, name: 'Tea', price: 100, qty: 1, hsn: '0902' },
      { id: 4, name: 'Coffee', price: 100, qty: 2, hsn: '0901', gstRate: 18 }
    ]
  };

  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(totals(printed), {
    subtotal: 300, discount: 0, tax: 54, cgst: 27, sgst: 27, total: 354
  });
  assert.deepEqual(totals(billed), totals(printed));
  assert.deepEqual(printed.rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]), [
    [18, 18], [18, 36]
  ]);
});

test('invoice prints checkout GST slabs and totals for a capped mixed-rate order', () => {
  const order = {
    id: 2001,
    coupon: 'SAVE10',
    items: [
      { id: 1, name: 'Rice', price: 560, qty: 2, hsn: '1006' },
      { id: 2, name: 'Ghee', price: 1120, qty: 1, hsn: '0405' }
    ]
  };
  const billed = pricing.computeTotals(order.items, order.coupon);
  order.total = billed.total;

  const printed = invoice.computeInvoiceFigures(order);
  assert.deepEqual(totals(printed), {
    subtotal: 2240, discount: 150, tax: 177.65, cgst: 88.83, sgst: 88.82, total: 2267.65
  });
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(printed.rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]), [
    [5, 52.25], [12, 125.4]
  ]);

  const html = invoice.render(order);
  assert.match(html, /5%<\/td><td class="r">₹52\.25/);
  assert.match(html, /12%<\/td><td class="r">₹125\.40/);
  assert.match(html, /Total GST\)<\/td><td class="r">₹177\.65/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹2267\.65/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
