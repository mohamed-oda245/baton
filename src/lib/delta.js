// Delta between the previous handover snapshot and the current one.

export function snapshotOf(records, nowIso) {
  const issues = {};
  for (const record of records) {
    issues[record.key] = {
      status: record.status,
      statusCategory: record.statusCategory,
      assignee: record.assignee ? record.assignee.name : null,
    };
  }
  return { at: nowIso, issues };
}

export function computeDelta(previous, records, nowIso) {
  const current = snapshotOf(records, nowIso);
  if (!previous || !previous.issues) {
    return {
      firstRun: true,
      since: null,
      newKeys: records.map((r) => r.key),
      closedKeys: [],
      statusChanges: [],
      reassignments: [],
      unchangedCount: 0,
      currentCount: records.length,
    };
  }
  const prevIssues = previous.issues || {};
  const newKeys = [];
  const statusChanges = [];
  const reassignments = [];
  const closedKeys = [];
  let unchangedCount = 0;

  for (const record of records) {
    const before = prevIssues[record.key];
    const assigneeName = record.assignee ? record.assignee.name : null;
    if (!before) {
      newKeys.push(record.key);
      continue;
    }
    let changed = false;
    if (before.status !== record.status) {
      statusChanges.push({ key: record.key, from: before.status, to: record.status });
      changed = true;
    }
    if ((before.assignee || null) !== assigneeName) {
      reassignments.push({ key: record.key, from: before.assignee || null, to: assigneeName });
      changed = true;
    }
    if (record.statusCategory === 'done' && before.statusCategory !== 'done') {
      closedKeys.push(record.key);
      changed = true;
    }
    if (!changed) unchangedCount += 1;
  }

  const currentKeys = new Set(records.map((r) => r.key));
  for (const key of Object.keys(prevIssues)) {
    if (!currentKeys.has(key) && prevIssues[key].statusCategory !== 'done') {
      closedKeys.push(key);
    }
  }

  return {
    firstRun: false,
    since: previous.at || null,
    newKeys,
    closedKeys: Array.from(new Set(closedKeys)),
    statusChanges,
    reassignments,
    unchangedCount,
    currentCount: records.length,
  };
}

export function deltaTotals(delta) {
  return {
    added: delta.newKeys.length,
    closed: delta.closedKeys.length,
    changed: delta.statusChanges.length + delta.reassignments.length,
  };
}
