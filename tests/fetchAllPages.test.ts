import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchAllPages } from '../utils/fetchAllPages.ts';

const makeSource = (total: number, pageSize: number) => {
  const calls: number[] = [];
  const fetchPage = async (page: number, size: number) => {
    calls.push(page);
    const all = Array.from({ length: total }, (_, i) => ({ id: i + 1 }));
    const start = (page - 1) * size;
    return { results: all.slice(start, start + size), next: start + size < total ? `?page=${page + 1}` : null };
  };
  return { calls, fetchPage };
};

test('follows next so rows beyond the first page are returned', async () => {
  const { calls, fetchPage } = makeSource(250, 100);
  const rows = await fetchAllPages(fetchPage);
  assert.equal(rows.length, 250);
  assert.equal(rows[249]?.id, 250);
  assert.deepEqual(calls, [1, 2, 3]);
});

test('a single page makes a single request', async () => {
  const { calls, fetchPage } = makeSource(3, 100);
  assert.equal((await fetchAllPages(fetchPage)).length, 3);
  assert.deepEqual(calls, [1]);
});

test('stops at the page limit when next never ends', async () => {
  let n = 0;
  const rows = await fetchAllPages(async () => ({ results: [{ id: ++n }], next: 'more' }), 100, 4);
  assert.equal(rows.length, 4);
});

test('a failing page rejects', async () => {
  await assert.rejects(fetchAllPages(async () => { throw new Error('down'); }), /down/);
});
