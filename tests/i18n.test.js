import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRINGS, REASONS, reasonLabel } from '../static/ui/src/i18n.js';

const app = readFileSync(new URL('../static/ui/src/App.jsx', import.meta.url), 'utf8');

test('every string the interface asks for exists in English and Arabic', () => {
  const used = new Set([...app.matchAll(/\bt\('([a-zA-Z]+)'\)/g)].map((match) => match[1]));
  assert.ok(used.size > 20, 'expected the interface to use the translation helper');
  for (const key of used) {
    assert.ok(STRINGS.en[key] !== undefined, `missing English string: ${key}`);
    assert.ok(STRINGS.ar[key] !== undefined, `missing Arabic string: ${key}`);
  }
});

test('English and Arabic define the same keys', () => {
  const en = Object.keys(STRINGS.en).sort();
  const ar = Object.keys(STRINGS.ar).sort();
  assert.deepEqual(ar, en);
});

test('every reason code has a label in both languages', () => {
  const codes = ['resolved', 'overdue', 'dueToday', 'staleHighPriority', 'stale', 'unassigned', 'highPriority', 'waitingStatus', 'waitingLabel'];
  for (const code of codes) {
    assert.ok(REASONS.en[code], `missing English reason: ${code}`);
    assert.ok(REASONS.ar[code], `missing Arabic reason: ${code}`);
  }
  assert.equal(reasonLabel({ code: 'overdue', days: 2 }, 'ar'), 'متأخر 2 يوم');
});
