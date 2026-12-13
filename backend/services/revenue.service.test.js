import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthlyRevenueRows, buildRevenueDashboardData, normalizePaymentMethod } from './revenue.service.js';

const createOrder = (overrides = {}) => ({
  _id: 'order-1',
  status: 'served',
  totalAmount: 1200,
  cGst: 60,
  sGst: 60,
  tipAmount: 80,
  roundOff: 0,
  createdAt: new Date('2026-08-01T12:00:00.000Z'),
  payment: [{ method: 'card', status: 'paid' }],
  orderType: 'dine-in',
  ...overrides,
});

test('normalizes payment methods to the supported labels', () => {
  assert.equal(normalizePaymentMethod('upi'), 'UPI');
  assert.equal(normalizePaymentMethod('wallet'), 'Wallet');
  assert.equal(normalizePaymentMethod('online payment'), 'Online Payment');
});

test('builds a dashboard payload with revenue, tax, and best-performing day data', () => {
  const orders = [
    createOrder({ totalAmount: 1200, createdAt: new Date('2026-08-01T12:00:00.000Z') }),
    createOrder({ totalAmount: 900, createdAt: new Date('2026-08-02T12:00:00.000Z'), payment: [{ method: 'cash', status: 'paid' }], orderType: 'delivery' }),
    createOrder({ totalAmount: 500, createdAt: new Date('2026-08-02T12:00:00.000Z'), payment: [{ method: 'cash', status: 'pending' }] }),
  ];

  const result = buildRevenueDashboardData(orders, { range: 'custom', startDate: '2026-08-01', endDate: '2026-08-02' });

  assert.equal(result.overview.totalRevenue, 2100);
  assert.equal(result.taxSummary.subtotal, 1700);
  assert.equal(result.taxSummary.tips, 160);
  assert.equal(result.taxSummary.roundOff, 0);
  assert.equal(result.taxSummary.totalTaxCollected, 240);
  assert.equal(result.paymentBreakdown.length, 2);
  assert.equal(result.paymentBreakdown.find((payment) => payment.label === 'Cash')?.amount, 900);
  assert.equal(result.bestPerformingDays.topDays[0].date, '2026-08-01');
});

test('excludes the round-off adjustment when calculating order subtotal', () => {
  const result = buildRevenueDashboardData([
    createOrder({
      totalAmount: 120,
      cGst: 5,
      sGst: 5,
      tipAmount: 10,
      roundOff: 0.2,
    }),
  ], { range: 'custom', startDate: '2026-08-01', endDate: '2026-08-01' });

  assert.equal(result.taxSummary.subtotal, 99.8);
  assert.equal(result.taxSummary.roundOff, 0.2);
});

test('builds monthly export rows with served and cancelled order counts', () => {
  const orders = [
    createOrder({ totalAmount: 1200, createdAt: new Date('2026-08-01T12:00:00.000Z') }),
    createOrder({ status: 'cancelled', totalAmount: 900, createdAt: new Date('2026-08-02T12:00:00.000Z') }),
    createOrder({ status: 'pending', totalAmount: 700, createdAt: new Date('2026-08-03T12:00:00.000Z') }),
    createOrder({ totalAmount: 500, payment: [{ method: 'cash', status: 'pending' }], createdAt: new Date('2026-08-04T12:00:00.000Z') }),
  ];

  const [row] = buildMonthlyRevenueRows(orders, { range: 'custom', startDate: '2026-08-01', endDate: '2026-08-31' });

  assert.equal(row.totalRevenue, 1200);
  assert.equal(row.totalOrders, 4);
  assert.equal(row.servedOrders, 2);
  assert.equal(row.cancelledOrders, 1);
  assert.equal(row.averageOrderValue, 1200);
});
