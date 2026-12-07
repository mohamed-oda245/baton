// Rovo actions: each returns text, because an action's return value is what the agent sees.
import * as service from './lib/service.js';

export async function getBrief(payload) {
  const projectKey = payload && payload.projectKey;
  if (!projectKey) return 'Ask the user which Jira project key to build the handover brief for.';
  try {
    return await service.briefTextFor({ projectKey, shiftHours: payload.shiftHours, lang: payload.lang });
  } catch (error) {
    return `I could not build the brief: ${(error && error.message) || 'unknown error'}`;
  }
}

export async function addNote(payload) {
  try {
    const result = await service.addNoteFor({
      issueKey: payload && payload.issueKey,
      text: payload && payload.note,
      author: 'Rovo',
    });
    return `Saved a handover note on ${result.issueKey}. The issue now has ${result.notes.length} note(s).`;
  } catch (error) {
    return `I could not save the note: ${(error && error.message) || 'unknown error'}`;
  }
}

export async function listNotes(payload) {
  try {
    const context = await service.issueContextFor({ issueKey: payload && payload.issueKey });
    if (!context.notes.length) return `${context.issue.key} has no handover notes yet.`;
    return context.notes
      .map((note) => `${note.at.slice(0, 16).replace('T', ' ')} - ${note.author}: ${note.text}`)
      .join('\n');
  } catch (error) {
    return `I could not read the notes: ${(error && error.message) || 'unknown error'}`;
  }
}
