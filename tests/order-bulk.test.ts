import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BULK_STATUS_MAX_ORDERS,
  describeBulkBlock,
  needsPaymentDetailsToConfirm,
  runBulkStatusJobs,
  type BulkJob
} from '../utils/orderBulk.ts';

const job = (id: string, path: string[], currentStatus = 'PENDING'): BulkJob => ({
  id, orderNumber: `INV-${id}`, currentStatus, path
});

test('the bulk cap is 25 orders', () => {
  assert.equal(BULK_STATUS_MAX_ORDERS, 25);
});

test('needsPaymentDetailsToConfirm blocks only non-website orders that must be confirmed', () => {
  assert.equal(needsPaymentDetailsToConfirm('WALK_IN', ['CONFIRMED', 'PROCESSING']), true);
  assert.equal(needsPaymentDetailsToConfirm('walk_in', ['confirmed']), true);
  assert.equal(needsPaymentDetailsToConfirm('WEBSITE', ['CONFIRMED']), false);
  assert.equal(needsPaymentDetailsToConfirm('WALK_IN', ['PROCESSING', 'PACKAGED']), false);
  assert.equal(needsPaymentDetailsToConfirm('WALK_IN', ['CANCELLED']), false);
  assert.equal(needsPaymentDetailsToConfirm(undefined, ['CONFIRMED']), false);
});

test('describeBulkBlock reports the cap first, then payment-blocked orders, else nothing', () => {
  assert.equal(describeBulkBlock({ selectedCount: 25, paymentBlockedCount: 0 }), '');
  assert.match(describeBulkBlock({ selectedCount: 26, paymentBlockedCount: 3 }), /at most 25 orders/);
  assert.match(describeBulkBlock({ selectedCount: 5, paymentBlockedCount: 1 }), /1 selected order is a point-of-sale order/);
  assert.match(describeBulkBlock({ selectedCount: 5, paymentBlockedCount: 2 }), /2 selected orders are point-of-sale orders/);
});

test('runBulkStatusJobs walks each order through its path in order', async () => {
  const calls: string[] = [];
  const result = await runBulkStatusJobs({
    jobs: [job('1', ['CONFIRMED', 'PROCESSING']), job('2', ['CONFIRMED'])],
    updateStatus: async (id, status) => { calls.push(`${id}:${status}`); }
  });
  assert.deepEqual(calls, ['1:CONFIRMED', '1:PROCESSING', '2:CONFIRMED']);
  assert.equal(result.succeeded, 2);
  assert.deepEqual(result.failed, []);
  assert.deepEqual(result.notProcessed, []);
});

test('a failure part-way records where the order was left and resumes from there', async () => {
  const result = await runBulkStatusJobs({
    jobs: [job('1', ['CONFIRMED', 'PROCESSING', 'PACKAGED'])],
    updateStatus: async (_id, status) => { if (status === 'PACKAGED') throw new Error('boom'); },
    errorMessage: (err) => (err as Error).message
  });
  assert.equal(result.succeeded, 0);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0]!.error, 'Left at PROCESSING. boom');
  assert.deepEqual(result.failed[0]!.retry, { id: '1', orderNumber: 'INV-1', currentStatus: 'PROCESSING' });
});

test('a failure on the first step keeps the original status and a plain message', async () => {
  const result = await runBulkStatusJobs({
    jobs: [job('1', ['CONFIRMED'])],
    updateStatus: async () => { throw new Error('nope'); },
    errorMessage: (err) => (err as Error).message
  });
  assert.equal(result.failed[0]!.error, 'nope');
  assert.equal(result.failed[0]!.retry!.currentStatus, 'PENDING');
});

test('one failing order does not stop the others', async () => {
  const result = await runBulkStatusJobs({
    jobs: [job('1', ['CONFIRMED']), job('2', ['CONFIRMED']), job('3', ['CONFIRMED'])],
    updateStatus: async (id) => { if (id === '2') throw new Error('bad'); }
  });
  assert.equal(result.succeeded, 2);
  assert.deepEqual(result.failed.map(f => f.orderNumber), ['INV-2']);
});

test('stopping finishes the order in progress and skips the rest', async () => {
  const calls: string[] = [];
  let stop = false;
  const result = await runBulkStatusJobs({
    jobs: [job('1', ['CONFIRMED', 'PROCESSING']), job('2', ['CONFIRMED']), job('3', ['CONFIRMED'])],
    updateStatus: async (id, status) => {
      calls.push(`${id}:${status}`);
      if (id === '1' && status === 'CONFIRMED') stop = true;
    },
    shouldStop: () => stop
  });
  assert.deepEqual(calls, ['1:CONFIRMED', '1:PROCESSING']);
  assert.equal(result.succeeded, 1);
  assert.deepEqual(result.notProcessed.map(n => n.id), ['2', '3']);
  assert.equal(result.notProcessed[0]!.currentStatus, 'PENDING');
});

test('an order with no path fails without a retry', async () => {
  const result = await runBulkStatusJobs({
    jobs: [job('1', [])],
    updateStatus: async () => { throw new Error('should not be called'); }
  });
  assert.equal(result.failed[0]!.error, 'No valid path to the target status.');
  assert.equal(result.failed[0]!.retry, null);
});

test('onStep is called once per applied step', async () => {
  let steps = 0;
  await runBulkStatusJobs({
    jobs: [job('1', ['CONFIRMED', 'PROCESSING']), job('2', ['CONFIRMED'])],
    updateStatus: async () => {},
    onStep: () => { steps += 1; }
  });
  assert.equal(steps, 3);
});
