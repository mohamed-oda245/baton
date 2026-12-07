import test from 'node:test';
import assert from 'node:assert/strict';
import { bucketize } from '../src/lib/classify.js';
import { computeDelta } from '../src/lib/delta.js';
import { renderBriefText } from '../src/lib/brief.js';
import { reasonText } from '../src/lib/i18n.js';

const NOW = '2026-12-07T08:00:00.000Z';
const records = [
  {
    key: 'CLIN-142', summary: 'Patient asked for a refund', status: 'Open', statusCategory: 'indeterminate',
    assignee: null, priority: 'High', labels: [], created: NOW, updated: '2026-12-04T08:00:00.000Z',
    due: '2026-12-05T00:00:00.000Z', hoursSinceUpdate: 72, hoursSinceCreated: 72, daysUntilDue: -2, type: 'Task',
  },
  {
    key: 'CLIN-140', summary: 'Reschedule appointment', status: 'Waiting for customer', statusCategory: 'indeterminate',
    assignee: { name: 'Hana' }, priority: 'Medium', labels: [], created: NOW, updated: NOW,
    due: null, hoursSinceUpdate: 1, hoursSinceCreated: 1, daysUntilDue: null, type: 'Task',
  },
];

test('brief text has every section and the issue keys', () => {
  const buckets = bucketize(records, {});
  const text = renderBriefText({
    projectKey: 'CLIN', projectName: 'Clinic Support', config: { shiftHours: 8 },
    buckets, delta: computeDelta(null, records, NOW), nowIso: NOW, lang: 'en',
  });
  for (const heading of ['AT RISK', 'NEEDS ACTION NOW', 'WAITING ON SOMEONE', 'IN PROGRESS', 'CHANGED SINCE THE LAST HANDOVER']) {
    assert.ok(text.includes(heading), `missing ${heading}`);
  }
  assert.ok(text.includes('CLIN-142'));
  assert.ok(text.includes('CLIN-140'));
  assert.ok(text.includes('unassigned'));
});

test('brief text renders in Arabic with the same facts', () => {
  const buckets = bucketize(records, {});
  const text = renderBriefText({
    projectKey: 'CLIN', projectName: 'دعم العيادة', config: { shiftHours: 8 },
    buckets, delta: computeDelta(null, records, NOW), nowIso: NOW, lang: 'ar',
  });
  assert.ok(text.includes('في خطر'));
  assert.ok(text.includes('CLIN-142'));
  assert.ok(text.includes('بدون مسؤول'));
});

test('brief text lists handover notes when present', () => {
  const buckets = bucketize(records, {});
  const text = renderBriefText({
    projectKey: 'CLIN', config: { shiftHours: 8 }, buckets,
    delta: computeDelta(null, records, NOW), nowIso: NOW, lang: 'en',
    notes: { 'CLIN-140': [{ text: 'Customer will call back after 6pm', author: 'Hana', at: NOW }] },
  });
  assert.ok(text.includes('Customer will call back after 6pm'));
});

test('reason text is translated both ways', () => {
  assert.equal(reasonText({ code: 'unassigned' }, 'en'), 'no assignee');
  assert.equal(reasonText({ code: 'unassigned' }, 'ar'), 'بدون مسؤول');
  assert.equal(reasonText({ code: 'overdue', days: 3 }, 'en'), '3d overdue');
});
