// Pure classification logic for Baton handover briefs. No Forge imports: unit tested in tests/.

export const DEFAULT_CONFIG = {
  shiftHours: 8,
  staleHours: 4,  // deliberate break for the CI red check
  waitingStatuses: [
    'Waiting for support',
    'Waiting for customer',
    'Waiting on third party',
    'Blocked',
    'Pending',
    'On hold',
    'Waiting',
    'In review',
  ],
  waitingLabels: ['waiting-on-customer', 'waiting-on-vendor', 'waiting-on-legal', 'waiting-on-third-party', 'blocked'],
};

export const BUCKETS = ['atRisk', 'needsAction', 'waiting', 'active', 'done'];

const HIGH_PRIORITY = ['Highest', 'High'];

export function normalizeConfig(config = {}) {
  const merged = { ...DEFAULT_CONFIG, ...(config || {}) };
  const shiftHours = Number(merged.shiftHours);
  const staleHours = Number(merged.staleHours);
  return {
    shiftHours: Number.isFinite(shiftHours) && shiftHours > 0 ? Math.min(shiftHours, 72) : DEFAULT_CONFIG.shiftHours,
    staleHours: Number.isFinite(staleHours) && staleHours > 0 ? Math.min(staleHours, 720) : DEFAULT_CONFIG.staleHours,
    waitingStatuses: Array.isArray(merged.waitingStatuses) && merged.waitingStatuses.length
      ? merged.waitingStatuses.map((s) => String(s))
      : DEFAULT_CONFIG.waitingStatuses,
    waitingLabels: Array.isArray(merged.waitingLabels)
      ? merged.waitingLabels.map((s) => String(s).toLowerCase())
      : DEFAULT_CONFIG.waitingLabels,
  };
}

export function hoursBetween(fromIso, toIso) {
  if (!fromIso) return null;
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  return Math.round((to - from) / 3600000);
}

export function daysBetween(fromIso, toIso) {
  if (!fromIso) return null;
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  const days = (to - from) / 86400000;
  // Whole days ahead, but a part-day overdue still reads as overdue by that day, not the next one.
  return days < 0 ? Math.ceil(days) : Math.floor(days);
}

// Flatten a Jira issue (REST v3 shape) into the small record the brief works with.
export function normalizeIssue(issue, nowIso) {
  const fields = (issue && issue.fields) || {};
  const status = fields.status || {};
  const assignee = fields.assignee
    ? { accountId: fields.assignee.accountId || '', name: fields.assignee.displayName || fields.assignee.accountId || 'Unassigned' }
    : null;
  const due = fields.duedate ? `${fields.duedate}T00:00:00.000Z` : null;
  return {
    key: issue.key,
    summary: fields.summary || '',
    status: status.name || 'Unknown',
    statusCategory: (status.statusCategory && status.statusCategory.key) || 'indeterminate',
    assignee,
    priority: (fields.priority && fields.priority.name) || 'Medium',
    type: (fields.issuetype && fields.issuetype.name) || 'Task',
    labels: Array.isArray(fields.labels) ? fields.labels : [],
    created: fields.created || null,
    updated: fields.updated || null,
    due,
    hoursSinceUpdate: hoursBetween(fields.updated, nowIso),
    hoursSinceCreated: hoursBetween(fields.created, nowIso),
    daysUntilDue: due ? daysBetween(nowIso, due) : null,
  };
}

// Score an open issue and place it in exactly one bucket, keeping the reasons so the UI can explain itself.
export function classifyIssue(record, config) {
  const cfg = normalizeConfig(config);
  if (record.statusCategory === 'done') {
    return { bucket: 'done', score: 0, reasons: [{ code: 'resolved' }] };
  }
  const reasons = [];
  let score = 0;
  const overdue = record.daysUntilDue !== null && record.daysUntilDue < 0;
  const dueToday = record.daysUntilDue === 0;
  const stale = record.hoursSinceUpdate !== null && record.hoursSinceUpdate >= cfg.staleHours;
  const highPriority = HIGH_PRIORITY.includes(record.priority);
  const waitingStatus = cfg.waitingStatuses.includes(record.status);
  const waitingLabel = record.labels.some((label) => cfg.waitingLabels.includes(String(label).toLowerCase()));
  const waiting = waitingStatus || waitingLabel;

  if (overdue) {
    score += 50;
    reasons.push({ code: 'overdue', days: Math.abs(record.daysUntilDue) });
  }
  if (dueToday) {
    score += 15;
    reasons.push({ code: 'dueToday' });
  }
  if (stale && highPriority) {
    score += 40;
    reasons.push({ code: 'staleHighPriority', hours: record.hoursSinceUpdate });
  } else if (stale) {
    score += 10;
    reasons.push({ code: 'stale', hours: record.hoursSinceUpdate });
  }
  if (!record.assignee) {
    score += 25;
    reasons.push({ code: 'unassigned' });
  }
  if (highPriority) {
    score += 20;
    reasons.push({ code: 'highPriority', priority: record.priority });
  }
  if (waiting) {
    score += 10;
    reasons.push(waitingStatus ? { code: 'waitingStatus', status: record.status } : { code: 'waitingLabel' });
  }

  let bucket = 'active';
  if (score >= 50) bucket = 'atRisk';
  else if (score >= 20) bucket = 'needsAction';
  else if (waiting) bucket = 'waiting';

  return { bucket, score, reasons };
}

export function bucketize(records, config) {
  const buckets = { atRisk: [], needsAction: [], waiting: [], active: [], done: [] };
  for (const record of records) {
    const { bucket, score, reasons } = classifyIssue(record, config);
    buckets[bucket].push({ ...record, score, reasons });
  }
  for (const key of BUCKETS) {
    buckets[key].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.updated || '').localeCompare(String(b.updated || ''));
    });
  }
  return buckets;
}

export function summarize(buckets) {
  return BUCKETS.reduce((acc, key) => {
    acc[key] = buckets[key].length;
    return acc;
  }, { total: BUCKETS.reduce((n, key) => n + buckets[key].length, 0) });
}
