#!/usr/bin/env node
// Seeds a Jira project with a realistic clinic support queue so the handover brief has something to work on.
// Usage: JIRA_BASE=https://site.atlassian.net JIRA_EMAIL=you@example.com JIRA_TOKEN=... node seed.mjs [KEY] [--extra N]
//
// The default set is 24 believable front-desk / billing / lab tickets. --extra adds N filler tickets
// (used to stress the panel with 60+ issues). Waiting items carry a waiting label as well as a status,
// because a stock Kanban workflow only has To Do / In Progress / Done.

const base = process.env.JIRA_BASE;
const email = process.env.JIRA_EMAIL;
const token = process.env.JIRA_TOKEN;
const args = process.argv.slice(2);
const projectKey = (args.find((a) => !a.startsWith('--')) || 'CLIN').toUpperCase();
const extraIdx = args.indexOf('--extra');
const extra = extraIdx >= 0 ? Number(args[extraIdx + 1] || 0) : 0;

if (!base || !email || !token) {
  console.error('Set JIRA_BASE, JIRA_EMAIL and JIRA_TOKEN');
  process.exit(1);
}

const auth = 'Basic ' + Buffer.from(`${email}:${token}`).toString('base64');

async function call(path, method = 'GET', body) {
  const res = await fetch(`${base.replace(/\/$/, '')}${path}`, {
    method,
    headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// status: the workflow status to walk to, waiting: label that makes it land in the waiting bucket.
const issues = [
  {
    summary: 'Patient wants a refund on the 3-session physiotherapy package',
    type: 'Task', priority: 'High', status: 'In Progress', due: inDays(-2),
    labels: ['billing', 'refund'],
    description: 'Nour Adel paid for three physiotherapy sessions on 21 Nov and attended one. She is asking for the remaining two back on her card. Finance says card refunds over 14 days need a manager code.',
  },
  {
    summary: 'Insurance claim rejected for the MRI on 28 Nov, needs resubmission',
    type: 'Task', priority: 'High', status: 'To Do', waiting: 'waiting-on-third-party', due: inDays(-1),
    labels: ['insurance'],
    description: 'MetLife rejected claim CL-88213 because the referral letter was missing a diagnosis code. The radiology report is attached in the patient file. Resubmission window closes 10 days after rejection.',
  },
  {
    summary: 'Arabic-speaking patient cannot find the clinic on Google Maps',
    type: 'Task', priority: 'Medium', status: 'To Do', waiting: 'waiting-on-customer', due: null,
    labels: ['front-desk'],
    description: 'Umm Khaled called twice from Mohandessin. The pin on Maps points to the old Zamalek branch. She is waiting for us to send a voice note with directions.',
  },
  {
    summary: 'Dr. Hana asked to move all Thursday appointments to Sunday',
    type: 'Task', priority: 'High', status: 'In Progress', due: inDays(1),
    labels: ['scheduling'],
    description: 'Dr. Hana Farouk is covering the Cairo half-marathon road closures on Thursday. Nine booked appointments need moving, two of them are follow-ups inside 7 days.',
  },
  {
    summary: 'New patient form is not saving the national ID field',
    type: 'Bug', priority: 'Highest', status: 'In Progress', due: inDays(0),
    labels: ['portal'],
    description: 'Reported by three front-desk staff since the 4 Dec portal release. The national ID field silently clears when the patient picks a branch from the dropdown. Blocks same-day registration.',
  },
  {
    summary: 'Lab results for two patients were sent to the wrong branch',
    type: 'Incident', priority: 'Highest', status: 'In Progress', due: inDays(-1),
    labels: ['lab', 'privacy'],
    description: 'CBC results for two patients went to the Nasr City branch inbox instead of Mohandessin. Both patients have been called. Needs a written note for the quality log before end of shift.',
  },
  {
    summary: 'Refund request from an appointment cancelled in September',
    type: 'Task', priority: 'Low', status: 'To Do', due: null,
    labels: ['billing'],
    description: 'Ahmed Sami cancelled a dental consultation on 12 Sep and was charged a no-show fee. He is asking for it back. Policy says no-show fees are refundable within 30 days only.',
  },
  {
    summary: 'Add a WhatsApp reminder 24 hours before each appointment',
    type: 'Story', priority: 'Medium', status: 'In Progress', due: inDays(6),
    labels: ['automation'],
    description: 'No-show rate is 11 percent on Mondays. A 24 hour WhatsApp reminder is expected to cut it. Vendor quote is pending, this ticket covers the template copy only.',
  },
  {
    summary: 'Reception printer keeps dropping offline after 5pm',
    type: 'Task', priority: 'Low', status: 'To Do', due: null,
    labels: ['it'],
    description: 'Happens most evenings. Front desk has to walk lab labels to the second floor printer. IT suspects the DHCP lease on the reception VLAN.',
  },
  {
    summary: 'Patient wants a copy of their invoice in English',
    type: 'Task', priority: 'Medium', status: 'To Do', due: inDays(2),
    labels: ['billing'],
    description: 'Needed for a corporate reimbursement claim. Our invoices print in Arabic only; the billing module has an English template that is not enabled.',
  },
  {
    summary: 'Ramadan opening hours not updated on the booking page',
    type: 'Task', priority: 'Medium', status: 'To Do', waiting: 'waiting-on-customer', due: null,
    labels: ['content'],
    description: 'Booking page still shows 9am to 9pm. Waiting on branch managers to confirm the reduced hours before publishing.',
  },
  {
    summary: 'Escalation: elderly patient waited 90 minutes with no update',
    type: 'Task', priority: 'High', status: 'In Progress', due: inDays(-3),
    labels: ['complaint'],
    description: 'Patient arrived 10:40 for an 11:00 appointment, was seen at 12:30. Daughter has asked for a call back from the branch manager. Second complaint about the same doctor this month.',
  },
  {
    summary: 'Monthly no-show report for November',
    type: 'Task', priority: 'Low', status: 'Done', due: inDays(-1),
    labels: ['reporting'],
    description: 'Pulled from the booking export, shared with the branch managers on 2 Dec.',
  },
  {
    summary: 'Fix the Arabic labels on the appointment confirmation SMS',
    type: 'Bug', priority: 'Medium', status: 'Done', due: null,
    labels: ['automation'],
    description: 'The date was rendering left to right, so 12/3 read as 3/12. Fixed in the template.',
  },
  {
    summary: 'Pharmacy stock: insulin pens out at Mohandessin',
    type: 'Task', priority: 'High', status: 'To Do', waiting: 'waiting-on-third-party', due: inDays(0),
    labels: ['pharmacy'],
    description: 'Supplier says the next delivery is Thursday. Three patients on monthly refills need to be told today, two of them are diabetic patients with no backup supply.',
  },
  {
    summary: 'Duplicate patient records after the portal migration',
    type: 'Bug', priority: 'High', status: 'In Progress', due: inDays(2),
    labels: ['portal', 'data'],
    description: 'Around 40 records were created twice because the phone number format changed from 01x to +201x. Needs a merge script and a spot check before running it.',
  },
  {
    summary: 'Dr. Sherif wants the pediatric clinic moved to the second floor',
    type: 'Task', priority: 'Low', status: 'To Do', due: null,
    labels: ['facilities'],
    description: 'Waiting on the renovation to finish. Not urgent, but the signage needs updating when it happens.',
  },
  {
    summary: 'Patient portal password reset emails going to spam',
    type: 'Bug', priority: 'Medium', status: 'In Progress', due: inDays(3),
    labels: ['portal', 'it'],
    description: 'Five reports this week. The sending domain does not have SPF or DKIM set up yet, which is the likely cause.',
  },
  {
    summary: 'Insurance pre-approval stuck for the 3 Dec endoscopy',
    type: 'Task', priority: 'Highest', status: 'To Do', waiting: 'waiting-on-third-party', due: inDays(-2),
    labels: ['insurance'],
    description: 'Procedure was done on 3 Dec, pre-approval still not issued. The insurer has asked for the operative note twice; it is in the patient file but was never sent.',
  },
  {
    summary: 'Reception TV screen shows the old branch phone number',
    type: 'Task', priority: 'Low', status: 'To Do', due: null,
    labels: ['front-desk'],
    description: 'The queue screen in the waiting area still lists the old landline. New number has been live for two months.',
  },
  {
    summary: 'Two patients billed twice for the same ultrasound',
    type: 'Task', priority: 'High', status: 'In Progress', due: inDays(1),
    labels: ['billing', 'complaint'],
    description: 'Both were charged at the desk and again through the portal on the same day. Card reversals are pending with the acquirer, reference numbers in the ticket comments.',
  },
  {
    summary: 'Add the new Nasr City branch to the booking flow',
    type: 'Story', priority: 'Medium', status: 'To Do', waiting: 'waiting-on-customer', due: inDays(9),
    labels: ['scheduling'],
    description: 'Branch opens 1 Jan. Needs rooms, doctor schedules and the address before the booking flow can list it. Waiting on the branch manager for the doctor rota.',
  },
  {
    summary: 'Lab machine interface drops the patient ID on retest',
    type: 'Bug', priority: 'Medium', status: 'To Do', due: inDays(4),
    labels: ['lab', 'it'],
    description: 'When a sample is retested the analyser sends the result without the patient ID, so the technician matches it by hand. Vendor says a firmware update is available.',
  },
  {
    summary: 'Handover checklist for the evening shift',
    type: 'Task', priority: 'Medium', status: 'Done', due: null,
    labels: ['front-desk', 'process'],
    description: 'Written with the two senior receptionists. Covers cash drawer, lab pickups and unanswered calls.',
  },
];

// Filler tickets for the 60+ issue stress test. Deliberately plain, but still clinic-shaped.
const fillerTopics = [
  ['Follow-up call needed after the missed dermatology appointment', 'front-desk'],
  ['Patient asking for a medical report for a visa application', 'admin'],
  ['Waiting room air conditioning making noise', 'facilities'],
  ['X-ray film archive needs a second shelf', 'facilities'],
  ['Insurance card scan is unreadable in the patient file', 'insurance'],
  ['Physiotherapy room booking clashes on Tuesday mornings', 'scheduling'],
  ['Patient wants to change the phone number on their file', 'front-desk'],
  ['Blood test price list differs between the two branches', 'billing'],
  ['Dental chair light flickering in room 3', 'facilities'],
  ['Reminder call list for tomorrow has a duplicate entry', 'front-desk'],
  ['Referral letter template missing the doctor stamp', 'admin'],
  ['Patient portal does not show past prescriptions', 'portal'],
  ['Lab courier arrived 40 minutes late', 'lab'],
  ['Payment terminal at desk 2 needs a new paper roll', 'front-desk'],
  ['Doctor schedule for next month not entered yet', 'scheduling'],
  ['Patient complained about the waiting room music volume', 'complaint'],
  ['Refund request for a cancelled vaccination slot', 'billing'],
  ['Update the branch address in the invoice footer', 'billing'],
  ['New receptionist needs portal permissions', 'it'],
  ['Patient asked for an Arabic copy of the consent form', 'admin'],
];

for (let i = 0; i < extra; i += 1) {
  const [summary, label] = fillerTopics[i % fillerTopics.length];
  const cycle = Math.floor(i / fillerTopics.length) + 1;
  issues.push({
    summary: cycle > 1 ? `${summary} (${cycle})` : summary,
    type: i % 7 === 0 ? 'Bug' : 'Task',
    priority: ['Low', 'Medium', 'Medium', 'High'][i % 4],
    status: ['To Do', 'To Do', 'In Progress', 'Done'][i % 4],
    waiting: i % 9 === 3 ? 'waiting-on-customer' : null,
    due: i % 5 === 0 ? inDays((i % 11) - 4) : null,
    labels: [label],
    description: 'Imported from the front-desk inbox during the queue review.',
  });
}

const me = await call('/rest/api/3/myself');
console.log(`Signed in as ${me.displayName}, seeding ${projectKey} with ${issues.length} issues`);

const existing = new Set();
let startAt = 0;
for (;;) {
  const page = await call(`/rest/api/3/search/jql?jql=${encodeURIComponent(`project = ${projectKey} ORDER BY created ASC`)}&maxResults=100&startAt=${startAt}&fields=summary`);
  (page.issues || []).forEach((issue) => existing.add(issue.fields.summary));
  if (!page.issues || page.issues.length < 100) break;
  startAt += page.issues.length;
}

let created = 0;
let skipped = 0;
for (const item of issues) {
  if (existing.has(item.summary)) {
    skipped += 1;
    continue;
  }
  const labels = [...(item.labels || [])];
  if (item.waiting) labels.push(item.waiting);

  const fields = {
    project: { key: projectKey },
    summary: item.summary,
    issuetype: { name: item.type || 'Task' },
    priority: { name: item.priority },
    labels,
    ...(item.due ? { duedate: item.due } : {}),
    ...(item.description
      ? { description: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: item.description }] }] } }
      : {}),
  };

  let issue;
  try {
    issue = await call('/rest/api/3/issue', 'POST', { fields });
  } catch (error) {
    // A project without the Incident or Story type falls back to Task rather than losing the ticket.
    if (!/issuetype/i.test(String(error.message))) throw error;
    issue = await call('/rest/api/3/issue', 'POST', { fields: { ...fields, issuetype: { name: 'Task' } } });
  }

  if (item.status && item.status !== 'To Do') {
    const transitions = await call(`/rest/api/3/issue/${issue.key}/transitions`);
    const target = (transitions.transitions || []).find((t) => t.name.toLowerCase() === item.status.toLowerCase());
    if (target) {
      await call(`/rest/api/3/issue/${issue.key}/transitions`, 'POST', { transition: { id: target.id } });
    } else {
      console.log(`  no transition to "${item.status}" for ${issue.key}, left in To Do`);
    }
  }
  created += 1;
  console.log('created', issue.key, item.summary);
}

console.log(`Done. created ${created}, skipped ${skipped} already present.`);
