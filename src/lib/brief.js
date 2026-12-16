// Renders a handover brief as plain text (used for copy-to-clipboard and for the Rovo/MCP tools).
import { deltaTotals } from './delta.js';

const HEADINGS = {
  en: {
    title: 'BATON HANDOVER BRIEF',
    generated: 'Generated',
    shift: 'Shift',
    open: 'open items',
    changedSince: 'CHANGED SINCE THE LAST HANDOVER',
    firstRun: 'This is the first handover recorded for this project, so everything below is new.',
    newItems: 'new',
    statusChanges: 'status changes',
    reassigned: 'reassigned',
    closed: 'closed',
    atRisk: 'AT RISK',
    needsAction: 'NEEDS ACTION NOW',
    waiting: 'WAITING ON SOMEONE',
    active: 'IN PROGRESS',
    done: 'CLOSED THIS SHIFT',
    notes: 'HANDOVER NOTES',
    none: 'Nothing in this group.',
    unassigned: 'unassigned',
    noUpdate: 'no update',
    overdue: 'overdue',
    due: 'due',
    statusLine: 'status',
    changedOn: 'changed',
    commentLine: 'newest comment',
    days: 'd',
    hours: 'h',
  },
  ar: {
    title: 'تسليم الوردية - باتون',
    generated: 'أُنشئ في',
    shift: 'الوردية',
    open: 'عنصر مفتوح',
    changedSince: 'ما تغيّر منذ آخر تسليم',
    firstRun: 'هذا أول تسليم مسجَّل لهذا المشروع، لذلك كل ما بالأسفل جديد.',
    newItems: 'جديد',
    statusChanges: 'تغيير حالة',
    reassigned: 'إعادة إسناد',
    closed: 'مغلق',
    atRisk: 'في خطر',
    needsAction: 'يحتاج إجراءً الآن',
    waiting: 'بانتظار طرف آخر',
    active: 'قيد العمل',
    done: 'أُغلق في هذه الوردية',
    notes: 'ملاحظات التسليم',
    none: 'لا يوجد شيء في هذا القسم.',
    unassigned: 'بدون مسؤول',
    noUpdate: 'بدون تحديث',
    overdue: 'متأخر',
    due: 'تسليم',
    statusLine: 'الحالة',
    changedOn: 'آخر تغيير',
    commentLine: 'آخر تعليق',
    days: 'ي',
    hours: 'س',
  },
};


// Words that mean a ticket is not actually finished, and words that mean it is.
// Token matching, not substring, so "unblocked" is not read as "blocked".
const BLOCKER_WORDS = ['blocked', 'blocker', 'blocking', 'stuck', 'cannot', 'waiting', 'pending', 'failing'];
const SHIPPED_WORDS = ['shipped', 'deployed', 'released', 'merged', 'fixed', 'done', 'resolved', 'completed', 'live'];
const BLOCKER_WORDS_AR = ['معلق', 'معلّق', 'متوقف', 'واقف', 'بانتظار', 'مستني', 'مستنية'];
const SHIPPED_WORDS_AR = ['تم', 'خلص', 'اتصلح', 'اتنشر', 'انتهى', 'اكتمل', 'اتعمل'];

function wordsIn(text) {
  return new Set(String(text || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
}

function matches(text, tokens, words) {
  return words.some((word) => (word.includes(' ') ? text.includes(word) : tokens.has(word)));
}

// The rule the brief stands on: if the status and the newest comment disagree, the
// reader sees both lines with their dates instead of a summary that hides one of them.
// The comment only counts when it is newer than the last status change.
export function detectDisagreement(record) {
  const comment = record && record.newestComment;
  if (!comment || !comment.text) return null;
  const commentAt = comment.created ? Date.parse(comment.created) : NaN;
  const statusAt = record.statusChangedAt ? Date.parse(record.statusChangedAt) : NaN;
  if (Number.isFinite(commentAt) && Number.isFinite(statusAt) && commentAt <= statusAt) return null;
  const text = String(comment.text).toLowerCase();
  const tokens = wordsIn(text);
  const blocker = matches(text, tokens, BLOCKER_WORDS) || matches(text, tokens, BLOCKER_WORDS_AR);
  const shipped = matches(text, tokens, SHIPPED_WORDS) || matches(text, tokens, SHIPPED_WORDS_AR);
  if (record.statusCategory === 'done' && blocker && !shipped) return { kind: 'doneButBlocked' };
  if (record.statusCategory === 'indeterminate' && shipped && !blocker) return { kind: 'openButShipped' };
  return null;
}

function shortDate(iso) {
  return iso ? String(iso).slice(0, 10) : '';
}

function disagreementLines(issue, t) {
  const found = detectDisagreement(issue);
  if (!found) return [];
  const comment = issue.newestComment;
  const said = String(comment.text).replace(/\s+/g, ' ').trim().slice(0, 160);
  const who = comment.author ? `, ${comment.author}` : '';
  const changed = issue.statusChangedAt ? ` (${t.changedOn} ${shortDate(issue.statusChangedAt)})` : '';
  return [
    `    ${t.statusLine}: ${issue.status}${changed}`,
    `    ${t.commentLine} ${shortDate(comment.created)}${who}: "${said}"`,
  ];
}

function oneLine(issue, t) {
  const assignee = issue.assignee ? issue.assignee.name : t.unassigned;
  const bits = [`${issue.key}`, `[${issue.priority}]`, issue.summary];
  bits.push(`(${issue.status} - ${assignee})`);
  if (issue.hoursSinceUpdate !== null && issue.hoursSinceUpdate >= 24) {
    bits.push(`${t.noUpdate} ${Math.floor(issue.hoursSinceUpdate / 24)}${t.days}`);
  }
  if (issue.daysUntilDue !== null && issue.daysUntilDue < 0) {
    bits.push(`${t.overdue} ${Math.abs(issue.daysUntilDue)}${t.days}`);
  }
  return `  ${bits.join(' ')}`;
}

export function renderBriefText({ projectKey, projectName, config, buckets, delta, nowIso, lang = 'en', notes = {} }) {
  const t = HEADINGS[lang] || HEADINGS.en;
  const totals = deltaTotals(delta);
  const openCount = buckets.atRisk.length + buckets.needsAction.length + buckets.waiting.length + buckets.active.length;
  const lines = [];
  lines.push(`${t.title} - ${projectKey}${projectName ? ` (${projectName})` : ''}`);
  lines.push(`${t.generated} ${nowIso}`);
  lines.push(`${t.shift}: ${config.shiftHours}h  |  ${openCount} ${t.open}`);
  lines.push('');
  lines.push(`${t.changedSince}${delta.since ? ` (${delta.since})` : ''}`);
  if (delta.firstRun) {
    lines.push(`  ${t.firstRun}`);
  } else {
    lines.push(`  +${totals.added} ${t.newItems}  |  ${totals.changed} ${t.statusChanges}/${t.reassigned}  |  ${totals.closed} ${t.closed}`);
  }
  lines.push('');

  const section = (label, items) => {
    lines.push(`${label} (${items.length})`);
    if (!items.length) lines.push(`  ${t.none}`);
    else {
      items.forEach((issue) => {
        lines.push(oneLine(issue, t));
        for (const extra of disagreementLines(issue, t)) lines.push(extra);
      });
    }
    lines.push('');
  };

  section(t.atRisk, buckets.atRisk);
  section(t.needsAction, buckets.needsAction);
  section(t.waiting, buckets.waiting);
  section(t.active, buckets.active);
  if (buckets.done.length) section(t.done, buckets.done);

  const noteKeys = Object.keys(notes).filter((key) => Array.isArray(notes[key]) && notes[key].length);
  if (noteKeys.length) {
    lines.push(t.notes);
    for (const key of noteKeys) {
      const latest = notes[key][notes[key].length - 1];
      lines.push(`  ${key}: ${latest.text}${latest.author ? ` - ${latest.author}` : ''}`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}
