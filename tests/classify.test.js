import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyIssue, normalizeIssue, normalizeConfig, bucketize, summarize } from '../src/lib/classify.js';

const NOW = '2026-12-07T08:00:00.000Z';

function record(overrides = {}) {
  return {
    key: 'CLIN-1',
    summary: 'A ticket',
    status: 'Open',
    statusCategory: 'indeterminate',
    assignee: { accountId: 'u1', name: 'Hana' },
    priority: 'Medium',
    type: 'Task',
    labels: [],
    created: '2026-12-01T08:00:00.000Z',
    updated: '2026-12-07T06:00:00.000Z',
    due: null,
    hoursSinceUpdate: 2,
    hoursSinceCreated: 144,
    daysUntilDue: null,
    ...overrides,
  };
}

test('unassigned work needs action now', () => {
  const result = classifyIssue(record({ assignee: null }), {});
  assert.equal(result.bucket, 'needsAction');
  assert.ok(result.reasons.some((r) => r.code === 'unassigned'));
});

test('overdue work is at risk', () => {
  const result = classifyIssue(record({ due: '2026-12-04T00:00:00.000Z', daysUntilDue: -3 }), {});
  assert.equal(result.bucket, 'atRisk');
  assert.ok(result.reasons.some((r) => r.code === 'overdue' && r.days === 3));
});

test('stale high priority work is at risk', () => {
  const result = classifyIssue(record({ priority: 'High', hoursSinceUpdate: 72 }), {});
  assert.equal(result.bucket, 'atRisk');
  assert.ok(result.reasons.some((r) => r.code === 'staleHighPriority'));
});

test('waiting status is waiting, not needs action', () => {
  const result = classifyIssue(record({ status: 'Waiting for customer' }), {});
  assert.equal(result.bucket, 'waiting');
  assert.ok(result.reasons.some((r) => r.code === 'waitingStatus'));
});

test('waiting label is waiting', () => {
  const result = classifyIssue(record({ labels: ['waiting-on-vendor'] }), {});
  assert.equal(result.bucket, 'waiting');
  assert.ok(result.reasons.some((r) => r.code === 'waitingLabel'));
});

test('plain in-progress work is active', () => {
  const result = classifyIssue(record({ status: 'In Progress' }), {});
  assert.equal(result.bucket, 'active');
});

test('done work lands in the done bucket', () => {
  const result = classifyIssue(record({ statusCategory: 'done', status: 'Done' }), {});
  assert.equal(result.bucket, 'done');
});

test('every issue lands in exactly one bucket and buckets are ordered by score', () => {
  const records = [
    record({ key: 'A-1' }),
    record({ key: 'A-2', assignee: null }),
    record({ key: 'A-3', due: '2026-12-01T00:00:00.000Z', daysUntilDue: -6 }),
    record({ key: 'A-4', statusCategory: 'done' }),
  ];
  const buckets = bucketize(records, {});
  const total = Object.values(buckets).reduce((n, list) => n + list.length, 0);
  assert.equal(total, 4);
  assert.equal(buckets.atRisk[0].key, 'A-3');
  assert.equal(summarize(buckets).total, 4);
});

test('config normalisation clamps bad values and keeps arrays', () => {
  const cfg = normalizeConfig({ shiftHours: -4, staleHours: 'x', waitingStatuses: [] });
  assert.equal(cfg.shiftHours, 8);
  assert.equal(cfg.staleHours, 48);
  assert.ok(cfg.waitingStatuses.includes('Waiting for customer'));
});

test('normalizeIssue reads a Jira issue and computes ageing', () => {
  const issue = {
    key: 'CLIN-9',
    fields: {
      summary: 'Refund',
      status: { name: 'Open', statusCategory: { key: 'indeterminate' } },
      assignee: null,
      priority: { name: 'High' },
      duedate: '2026-12-05',
      created: '2026-12-01T08:00:00.000Z',
      updated: '2026-12-05T08:00:00.000Z',
      labels: ['billing'],
      issuetype: { name: 'Task' },
    },
  };
  const r = normalizeIssue(issue, NOW);
  assert.equal(r.key, 'CLIN-9');
  assert.equal(r.assignee, null);
  assert.equal(r.hoursSinceUpdate, 48);
  assert.equal(r.daysUntilDue, -2);
  assert.deepEqual(r.labels, ['billing']);
});
