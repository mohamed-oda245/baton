// Shared reason/status labels used by the brief text and by the MCP tools.

// Jira priority names are user-configurable and always come back in English, so map the stock
// five into Arabic rather than printing "أولوية High".
const PRIORITY_AR = {
  Highest: 'الأعلى',
  High: 'عالية',
  Medium: 'متوسطة',
  Low: 'منخفضة',
  Lowest: 'الأدنى',
  Trivial: 'الأدنى',
};

export const REASON_TEXT = {
  en: {
    resolved: 'closed',
    overdue: (r) => `${r.days}d overdue`,
    dueToday: 'due today',
    staleHighPriority: (r) => `${Math.floor((r.hours || 0) / 24)}d without update, high priority`,
    stale: (r) => `${Math.floor((r.hours || 0) / 24)}d without update`,
    unassigned: 'no assignee',
    highPriority: (r) => `${r.priority} priority`,
    waitingStatus: (r) => `waiting: ${r.status}`,
    waitingLabel: 'marked waiting',
  },
  ar: {
    resolved: 'مغلق',
    overdue: (r) => `متأخر ${r.days} يوم`,
    dueToday: 'مستحق اليوم',
    staleHighPriority: (r) => `${Math.floor((r.hours || 0) / 24)} يوم بدون تحديث، أولوية عالية`,
    stale: (r) => `${Math.floor((r.hours || 0) / 24)} يوم بدون تحديث`,
    unassigned: 'بدون مسؤول',
    highPriority: (r) => `أولوية ${PRIORITY_AR[r.priority] || r.priority}`,
    waitingStatus: (r) => `بانتظار: ${r.status}`,
    waitingLabel: 'مُعلَّم كمنتظر',
  },
};

export function reasonText(reason, lang = 'en') {
  const table = REASON_TEXT[lang] || REASON_TEXT.en;
  const fn = table[reason.code];
  if (!fn) return reason.code;
  return typeof fn === 'function' ? fn(reason) : fn;
}
