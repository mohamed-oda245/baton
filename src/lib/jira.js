import ForgeApi from '@forge/api';

// @forge/api is published as CommonJS, so the default import can land as the module
// namespace or as the api object itself depending on the bundler. Resolve both shapes.
const api = ForgeApi.default || ForgeApi;
const route = ForgeApi.route || (api && api.route);

if (typeof api?.asUser !== 'function') {
  console.error('Baton: @forge/api did not expose asUser', Object.keys(ForgeApi || {}));
}

const PROJECT_KEY_RE = /^[A-Z][A-Z0-9_]{0,9}$/;
const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]{0,9}-\d{1,7}$/;

export function assertProjectKey(value) {
  const key = String(value || '').trim().toUpperCase();
  if (!PROJECT_KEY_RE.test(key)) throw new Error('That does not look like a Jira project key.');
  return key;
}

export function assertIssueKey(value) {
  const key = String(value || '').trim().toUpperCase();
  if (!ISSUE_KEY_RE.test(key)) throw new Error('That does not look like a Jira issue key.');
  return key;
}

async function readError(res) {
  let detail = '';
  try {
    const body = await res.json();
    detail = (body.errorMessages && body.errorMessages.join(' ')) || body.message || '';
  } catch (e) {
    detail = '';
  }
  return detail;
}

export async function searchIssues(jql, fields, maxResults = 100) {
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ jql, maxResults, fields }),
  });
  if (!res.ok) {
    const detail = await readError(res);
    throw new Error(`Jira search failed (${res.status})${detail ? `: ${detail}` : ''}`);
  }
  const data = await res.json();
  return data.issues || [];
}

export async function listProjects() {
  const res = await api.asUser().requestJira(
    route`/rest/api/3/project/search?maxResults=50&orderBy=name&action=browse`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) {
    const detail = await readError(res);
    throw new Error(`Could not list projects (${res.status})${detail ? `: ${detail}` : ''}`);
  }
  const data = await res.json();
  return (data.values || []).map((p) => ({ key: p.key, name: p.name, type: p.projectTypeKey || 'software' }));
}

export async function getProject(key) {
  const projectKey = assertProjectKey(key);
  const res = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function getIssue(key) {
  const issueKey = assertIssueKey(key);
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,status,assignee,priority,duedate,created,updated,labels,issuetype,reporter,description`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) {
    const detail = await readError(res);
    throw new Error(`Could not read ${issueKey} (${res.status})${detail ? `: ${detail}` : ''}`);
  }
  return res.json();
}

export async function addComment(key, text) {
  const issueKey = assertIssueKey(key);
  const body = {
    body: {
      type: 'doc',
      version: 1,
      content: [{ type: 'paragraph', content: [{ type: 'text', text: String(text) }] }],
    },
  };
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await readError(res);
    throw new Error(`Could not comment on ${issueKey} (${res.status})${detail ? `: ${detail}` : ''}`);
  }
  return res.json();
}


// Jira v3 returns comment bodies as Atlassian Document Format. Flatten to text.
function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join(' ');
  const own = node.text ? String(node.text) : '';
  const children = Array.isArray(node.content) ? node.content.map(adfToText).join(' ') : '';
  return `${own} ${children}`.trim();
}

// The newest comment on an issue, or null. A failure here must never break a brief.
export async function getLatestComment(key) {
  const issueKey = assertIssueKey(key);
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}/comment?maxResults=1&orderBy=-created`,
    { headers: { Accept: 'application/json' } }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const comment = (data.comments || [])[0];
  if (!comment) return null;
  return {
    text: adfToText(comment.body).replace(/\s+/g, ' ').trim(),
    author: (comment.author && comment.author.displayName) || null,
    created: comment.created || null,
  };
}

export async function whoAmI() {
  const res = await api.asUser().requestJira(route`/rest/api/3/myself`, { headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  return res.json();
}
