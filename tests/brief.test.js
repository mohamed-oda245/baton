import test from 'node:test';
import assert from 'node:assert/strict';
import { bucketize } from '../src/lib/classify.js';
import { computeDelta } from '../src/lib/delta.js';
import { renderBriefText, detectDisagreement } from '../src/lib/brief.js';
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

const baseRecord = {
  key: 'CLIN-200', summary: 'Lab result missing', status: 'Done', statusCategory: 'done',
  assignee: { name: 'Hana' }, priority: 'Medium', labels: [], created: NOW,
  updated: '2026-12-06T08:00:00.000Z', statusChangedAt: '2026-12-06T08:00:00.000Z',
  due: null, hoursSinceUpdate: 24, hoursSinceCreated: 24, daysUntilDue: null, type: 'Task',
};

test('status done and a newer comment that says blocked is a disagreement', () => {
  const found = detectDisagreement({
    ...baseRecord,
    newestComment: { text: 'Still blocked, the lab has not called back', author: 'Omar', created: '2026-12-06T18:00:00.000Z' },
  });
  assert.equal(found && found.kind, 'doneButBlocked');
});

test('status in progress and a newer comment that says shipped is a disagreement', () => {
  const found = detectDisagreement({
    ...baseRecord, status: 'In Progress', statusCategory: 'indeterminate',
    newestComment: { text: 'Deployed it to production this morning', author: 'Hana', created: '2026-12-06T18:00:00.000Z' },
  });
  assert.equal(found && found.kind, 'openButShipped');
});

test('a comment older than the last status change is not a disagreement', () => {
  const found = detectDisagreement({
    ...baseRecord,
    newestComment: { text: 'Still blocked on the lab', author: 'Omar', created: '2026-12-05T09:00:00.000Z' },
  });
  assert.equal(found, null);
});

test('no comment means no disagreement', () => {
  assert.equal(detectDisagreement({ ...baseRecord, newestComment: null }), null);
  assert.equal(detectDisagreement({ ...baseRecord }), null);
});

test('an Arabic blocker comment counts, and "unblocked" does not read as blocked', () => {
  const arabic = detectDisagreement({
    ...baseRecord,
    newestComment: { text: 'التحليل معلق لحد ما المعمل يرد', author: 'هناء', created: '2026-12-06T18:00:00.000Z' },
  });
  assert.equal(arabic && arabic.kind, 'doneButBlocked');
  const notBlocked = detectDisagreement({
    ...baseRecord,
    newestComment: { text: 'Unblocked after the vendor replied, closed it', author: 'Hana', created: '2026-12-06T18:00:00.000Z' },
  });
  assert.equal(notBlocked, null);
});

test('the brief shows both lines with their dates when they disagree', () => {
  const withComment = [{
    ...baseRecord,
    newestComment: { text: 'Still blocked, the lab has not called back', author: 'Omar', created: '2026-12-06T18:00:00.000Z' },
  }];
  const buckets = bucketize(withComment, {});
  const en = renderBriefText({
    projectKey: 'CLIN', config: { shiftHours: 8 }, buckets,
    delta: computeDelta(null, withComment, NOW), nowIso: NOW, lang: 'en',
  });
  assert.ok(en.includes('status: Done (changed 2026-12-06)'), 'status line with its date');
  assert.ok(en.includes('newest comment 2026-12-06, Omar: "Still blocked, the lab has not called back"'), 'comment line with its date');
  const ar = renderBriefText({
    projectKey: 'CLIN', config: { shiftHours: 8 }, buckets,
    delta: computeDelta(null, withComment, NOW), nowIso: NOW, lang: 'ar',
  });
  assert.ok(ar.includes('آخر تعليق 2026-12-06'), 'Arabic comment line');
  assert.ok(ar.includes('الحالة: Done'), 'Arabic status line');
});

test('a brief with no comments renders no extra lines', () => {
  const buckets = bucketize(records, {});
  const text = renderBriefText({
    projectKey: 'CLIN', config: { shiftHours: 8 }, buckets,
    delta: computeDelta(null, records, NOW), nowIso: NOW, lang: 'en',
  });
  assert.ok(!text.includes('newest comment'));
});
