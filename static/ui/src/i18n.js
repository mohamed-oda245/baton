// Jira priority names arrive in English and are user-configurable, so map the stock five.
const PRIORITY_AR = {
  Highest: 'الأعلى',
  High: 'عالية',
  Medium: 'متوسطة',
  Low: 'منخفضة',
  Lowest: 'الأدنى',
  Trivial: 'الأدنى',
};

export const STRINGS = {
  en: {
    brand: 'Baton',
    tagline: 'Shift handover for Jira',
    project: 'Project',
    shift: 'Shift',
    hours: 'h',
    build: 'Build handover',
    building: 'Building...',
    copy: 'Copy brief',
    copied: 'Copied',
    language: 'العربية',
    atRisk: 'At risk',
    needsAction: 'Needs action now',
    waiting: 'Waiting on someone',
    active: 'In progress',
    done: 'Closed this shift',
    openItems: 'open items',
    sinceLast: 'Since the last handover',
    firstRun: 'First handover recorded for this project. Everything below is new.',
    newItems: 'new',
    changed: 'changed',
    closed: 'closed',
    none: 'Nothing here. Good shift.',
    addNote: 'Handover note',
    notePlaceholder: 'What should the next shift know about this?',
    save: 'Save note',
    saving: 'Saving...',
    notes: 'Handover notes',
    noNotes: 'No notes yet.',
    postAsComment: 'Also post as a Jira comment',
    error: 'Something went wrong',
    retry: 'Try again',
    generatedAt: 'Built',
    waitingOn: 'waiting',
    assignee: 'Assignee',
    unassigned: 'Unassigned',
    due: 'Due',
    updated: 'Updated',
    noUpdate: 'no update',
    overdue: 'overdue',
    days: 'd',
    hoursAgo: 'h ago',
    footer: 'Notes are stored in Forge storage for this site. Baton never leaves your Jira data outside Atlassian.',
    panelTitle: 'Handover context',
    panelEmpty: 'This issue is not in a handover bucket yet.',
    pickProject: 'Pick a project to build the first handover.',
    expand: 'Details',
    collapse: 'Hide',
    settings: 'Handover settings',
    staleHours: 'Flag as stale after (hours)',
    waitingStatuses: 'Statuses that mean waiting',
    saveSettings: 'Save settings',
    saved: 'Saved',
    why: 'Why it is here',
    log: 'Handover log',
    historyEmpty: 'No earlier handovers yet.',
    applySettings: 'Apply',
    shiftNote: 'Stale means: no update for this many hours.',
  },
  ar: {
    brand: 'باتون',
    tagline: 'تسليم الورديات لجيرا',
    project: 'المشروع',
    shift: 'الوردية',
    hours: 'س',
    build: 'أنشئ التسليم',
    building: 'جارٍ الإنشاء...',
    copy: 'نسخ التسليم',
    copied: 'تم النسخ',
    language: 'English',
    atRisk: 'في خطر',
    needsAction: 'يحتاج إجراءً الآن',
    waiting: 'بانتظار طرف آخر',
    active: 'قيد العمل',
    done: 'أُغلق في هذه الوردية',
    openItems: 'عنصر مفتوح',
    sinceLast: 'منذ آخر تسليم',
    firstRun: 'أول تسليم لهذا المشروع. كل ما بالأسفل جديد.',
    newItems: 'جديد',
    changed: 'تغيّر',
    closed: 'أُغلق',
    none: 'لا شيء هنا. وردية هادئة.',
    addNote: 'ملاحظة تسليم',
    notePlaceholder: 'ما الذي يجب أن تعرفه الوردية القادمة عن هذا العنصر؟',
    save: 'حفظ الملاحظة',
    saving: 'جارٍ الحفظ...',
    notes: 'ملاحظات التسليم',
    noNotes: 'لا توجد ملاحظات بعد.',
    postAsComment: 'أضفها أيضاً كتعليق في جيرا',
    error: 'حدث خطأ',
    retry: 'إعادة المحاولة',
    generatedAt: 'أُنشئ',
    waitingOn: 'بانتظار',
    assignee: 'المسؤول',
    unassigned: 'بدون مسؤول',
    due: 'الاستحقاق',
    updated: 'آخر تحديث',
    noUpdate: 'بدون تحديث',
    overdue: 'متأخر',
    days: ' يوم',
    hoursAgo: ' ساعة',
    footer: 'الملاحظات محفوظة في تخزين فورج على هذا الموقع. لا تخرج بيانات جيرا من أتلاسيان.',
    panelTitle: 'سياق التسليم',
    panelEmpty: 'هذا العنصر ليس في أي قسم من التسليم بعد.',
    pickProject: 'اختر مشروعاً لإنشاء أول تسليم.',
    expand: 'التفاصيل',
    collapse: 'إخفاء',
    settings: 'إعدادات التسليم',
    staleHours: 'اعتبره متوقفاً بعد (ساعات)',
    waitingStatuses: 'الحالات التي تعني الانتظار',
    saveSettings: 'حفظ الإعدادات',
    saved: 'تم الحفظ',
    why: 'لماذا هنا',
    log: 'سجل التسليم',
    historyEmpty: 'لا توجد تسليمات سابقة بعد.',
    applySettings: 'تطبيق',
    shiftNote: 'متوقف يعني: بدون تحديث لكل هذه الساعات.',
  },
};

export const REASONS = {
  en: {
    resolved: () => 'closed',
    overdue: (r) => `${r.days}${'d'} overdue`,
    dueToday: () => 'due today',
    staleHighPriority: (r) => `${Math.floor((r.hours || 0) / 24)}d stale, high priority`,
    stale: (r) => `${Math.floor((r.hours || 0) / 24)}d stale`,
    unassigned: () => 'no assignee',
    highPriority: (r) => `${r.priority} priority`,
    waitingStatus: (r) => `waiting: ${r.status}`,
    waitingLabel: () => 'marked waiting',
  },
  ar: {
    resolved: () => 'مغلق',
    overdue: (r) => `متأخر ${r.days} يوم`,
    dueToday: () => 'مستحق اليوم',
    staleHighPriority: (r) => `${Math.floor((r.hours || 0) / 24)} يوم بدون تحديث، أولوية عالية`,
    stale: (r) => `${Math.floor((r.hours || 0) / 24)} يوم بدون تحديث`,
    unassigned: () => 'بدون مسؤول',
    highPriority: (r) => `أولوية ${PRIORITY_AR[r.priority] || r.priority}`,
    waitingStatus: (r) => `بانتظار: ${r.status}`,
    waitingLabel: () => 'مُعلَّم كمنتظر',
  },
};

export function reasonLabel(reason, lang) {
  const table = REASONS[lang] || REASONS.en;
  const fn = table[reason.code];
  return fn ? fn(reason) : reason.code;
}

export function makeT(lang) {
  const table = STRINGS[lang] || STRINGS.en;
  return (key) => (table[key] !== undefined ? table[key] : key);
}

export function formatTime(iso, lang) {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    const locale = lang === 'ar' ? 'ar-EG' : 'en-GB';
    return date.toLocaleString(locale, {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
    });
  } catch (e) {
    return iso;
  }
}
