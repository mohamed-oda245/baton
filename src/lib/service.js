import { normalizeIssue, bucketize, normalizeConfig, summarize } from './classify.js';
import { computeDelta, snapshotOf, deltaTotals } from './delta.js';
import { renderBriefText } from './brief.js';
import { searchIssues, listProjects, getProject, getIssue, getLatestComment, addComment, whoAmI, assertProjectKey, assertIssueKey } from './jira.js';
import * as store from './store.js';

const FIELDS = ['summary', 'status', 'assignee', 'priority', 'duedate', 'created', 'updated', 'statuscategorychangedate', 'labels', 'issuetype', 'reporter'];

// How many issues get a comment read per brief. Each read is one Jira call.
const COMMENT_READ_LIMIT = 60;

export async function loadConfig(projectKey) {
  const saved = await store.getConfig(projectKey);
  return normalizeConfig(saved || {});
}

export async function bootstrap() {
  const [projects, me] = await Promise.all([listProjects(), whoAmI()]);
  return {
    projects,
    me: me ? { accountId: me.accountId, name: me.displayName } : null,
  };
}

export async function buildBriefFor({ projectKey, shiftHours, persist = true }) {
  const key = assertProjectKey(projectKey);
  const savedConfig = await loadConfig(key);
  const hours = Number(shiftHours) > 0 ? Math.min(Number(shiftHours), 72) : savedConfig.shiftHours;
  const config = { ...savedConfig, shiftHours: hours };
  const nowIso = new Date().toISOString();

  const openJql = `project = "${key}" AND statusCategory != Done ORDER BY updated DESC`;
  const doneJql = `project = "${key}" AND statusCategory = Done AND updated >= -${hours}h ORDER BY updated DESC`;
  const [openIssues, doneIssues, project] = await Promise.all([
    searchIssues(openJql, FIELDS, 100),
    searchIssues(doneJql, FIELDS, 50),
    getProject(key),
  ]);

  const records = [...openIssues, ...doneIssues].map((issue) => {
    const record = normalizeIssue(issue, nowIso);
    const fields = (issue && issue.fields) || {};
    record.statusChangedAt = fields.statuscategorychangedate || fields.updated || null;
    return record;
  });

  // Read the newest comment on each issue, in small batches, so the brief can show
  // both lines when the status and the newest comment disagree. A failed read is null.
  const toRead = records.slice(0, COMMENT_READ_LIMIT);
  for (let i = 0; i < toRead.length; i += 10) {
    const batch = toRead.slice(i, i + 10);
    const found = await Promise.all(batch.map(async (record) => {
      try {
        return [record.key, await getLatestComment(record.key)];
      } catch (error) {
        return [record.key, null];
      }
    }));
    for (const [issueKey, comment] of found) {
      const record = toRead.find((r) => r.key === issueKey);
      if (record) record.newestComment = comment;
    }
  }
  const buckets = bucketize(records, config);
  const previous = await store.getSnapshot(key);
  const delta = computeDelta(previous, records, nowIso);

  const notes = {};
  const keys = records.slice(0, 80).map((r) => r.key);
  for (let i = 0; i < keys.length; i += 20) {
    const slice = keys.slice(i, i + 20);
    const found = await Promise.all(slice.map(async (issueKey) => [issueKey, await store.getNotes(issueKey)]));
    for (const [issueKey, list] of found) if (list && list.length) notes[issueKey] = list;
  }

  let history;
  if (persist) {
    // React StrictMode runs the first build twice; without this guard the second
    // run snapshots the same data and every delta reads zero. Keep the older
    // snapshot when the last one is only seconds old, so a rebuild still shows
    // what changed since the previous handover.
    const previousAt = previous && previous.at ? Date.parse(previous.at) : 0;
    const snapshotIsFresh = previousAt && Date.now() - previousAt < 60000;
    if (!snapshotIsFresh) await store.setSnapshot(key, snapshotOf(records, nowIso));
    history = await store.pushHistory(key, {
      at: nowIso,
      shiftHours: hours,
      counts: summarize(buckets),
      delta: deltaTotals(delta),
    });
  } else {
    history = await store.getHistory(key);
  }

  const base = {
    projectKey: key,
    projectName: project ? project.name : null,
    config,
    buckets,
    delta,
    counts: summarize(buckets),
    deltaTotals: deltaTotals(delta),
    notes,
    history,
    generatedAt: nowIso,
  };

  return {
    ...base,
    text: {
      en: renderBriefText({ ...base, nowIso, lang: 'en' }),
      ar: renderBriefText({ ...base, nowIso, lang: 'ar' }),
    },
  };
}

export async function briefTextFor({ projectKey, shiftHours, lang = 'en', persist = false }) {
  const brief = await buildBriefFor({ projectKey, shiftHours, persist });
  return brief.text[lang === 'ar' ? 'ar' : 'en'];
}

export async function saveConfigFor({ projectKey, config }) {
  const key = assertProjectKey(projectKey);
  const normalized = normalizeConfig({ ...(await loadConfig(key)), ...(config || {}) });
  await store.setConfig(key, normalized);
  return normalized;
}

export async function addNoteFor({ issueKey, text, author, postComment = false }) {
  const key = assertIssueKey(issueKey);
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('The note is empty.');
  const note = {
    text: trimmed.slice(0, 2000),
    author: author || 'Handover',
    at: new Date().toISOString(),
  };
  const list = await store.addNote(key, note);
  if (postComment) {
    await addComment(key, `Handover note: ${note.text} (${note.author})`);
  }
  return { issueKey: key, notes: list };
}

export async function issueContextFor({ issueKey }) {
  const key = assertIssueKey(issueKey);
  const [issue, notes] = await Promise.all([getIssue(key), store.getNotes(key)]);
  const nowIso = new Date().toISOString();
  const record = normalizeIssue(issue, nowIso);
  const config = normalizeConfig({});
  const buckets = bucketize([record], config);
  const placed = [...buckets.atRisk, ...buckets.needsAction, ...buckets.waiting, ...buckets.active, ...buckets.done][0];
  return {
    issue: record,
    bucket: placed ? placed.bucket : 'active',
    reasons: placed ? placed.reasons : [],
    notes,
    generatedAt: nowIso,
  };
}
