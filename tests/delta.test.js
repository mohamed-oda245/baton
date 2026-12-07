import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDelta, snapshotOf, deltaTotals } from '../src/lib/delta.js';

const NOW = '2026-12-07T08:00:00.000Z';
const rec = (key, status, assignee, statusCategory = 'indeterminate') => ({
  key,
  status,
  statusCategory,
  assignee: assignee ? { name: assignee } : null,
});

test('first run reports everything as new', () => {
  const delta = computeDelta(null, [rec('A-1', 'Open', 'Hana')], NOW);
  assert.equal(delta.firstRun, true);
  assert.deepEqual(delta.newKeys, ['A-1']);
  assert.equal(delta.since, null);
});

test('delta finds new, changed, reassigned and closed work', () => {
  const previous = snapshotOf([rec('A-1', 'Open', 'Hana'), rec('A-2', 'In Progress', 'Omar'), rec('A-3', 'Open', 'Hana')], '2026-12-06T20:00:00.000Z');
  const current = [
    rec('A-1', 'In Progress', 'Hana'),
    rec('A-2', 'In Progress', 'Sara'),
    rec('A-4', 'Open', null),
  ];
  const delta = computeDelta(previous, current, NOW);
  assert.equal(delta.firstRun, false);
  assert.deepEqual(delta.newKeys, ['A-4']);
  assert.deepEqual(delta.statusChanges, [{ key: 'A-1', from: 'Open', to: 'In Progress' }]);
  assert.deepEqual(delta.reassignments, [{ key: 'A-2', from: 'Omar', to: 'Sara' }]);
  assert.ok(delta.closedKeys.includes('A-3'));
  assert.deepEqual(deltaTotals(delta), { added: 1, closed: 1, changed: 2 });
});

test('issues that disappear without being done count as closed', () => {
  const previous = snapshotOf([rec('A-5', 'Open', 'Hana')], '2026-12-06T20:00:00.000Z');
  const delta = computeDelta(previous, [], NOW);
  assert.deepEqual(delta.closedKeys, ['A-5']);
});
