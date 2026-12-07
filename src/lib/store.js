import kvsPackage from '@forge/kvs';

const kvs = kvsPackage.kvs || kvsPackage.default || kvsPackage;

const configKey = (projectKey) => `baton:config:${projectKey}`;
const snapshotKey = (projectKey) => `baton:snapshot:${projectKey}`;
const notesKey = (issueKey) => `baton:notes:${issueKey}`;
const historyKey = (projectKey) => `baton:history:${projectKey}`;

export async function getConfig(projectKey) {
  return (await kvs.get(configKey(projectKey))) || null;
}

export async function setConfig(projectKey, config) {
  await kvs.set(configKey(projectKey), config);
  return config;
}

export async function getSnapshot(projectKey) {
  return (await kvs.get(snapshotKey(projectKey))) || null;
}

export async function setSnapshot(projectKey, snapshot) {
  await kvs.set(snapshotKey(projectKey), snapshot);
}

export async function getNotes(issueKey) {
  return (await kvs.get(notesKey(issueKey))) || [];
}

export async function addNote(issueKey, note) {
  const existing = await getNotes(issueKey);
  const next = [...existing, note].slice(-25);
  await kvs.set(notesKey(issueKey), next);
  return next;
}

export async function getHistory(projectKey) {
  return (await kvs.get(historyKey(projectKey))) || [];
}

export async function pushHistory(projectKey, entry) {
  const list = await getHistory(projectKey);
  const next = [...list, entry].slice(-10);
  await kvs.set(historyKey(projectKey), next);
  return next;
}
