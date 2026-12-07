# Demo video script (target 3:40, hard limit 5:00)

Record on the real site, real Jira project, real app. No mockups.

## 0:00-0:20 - The problem
Screen: Jira project with a messy open queue (CLIN project).
VO: "A clinic's front desk changes shift twice a day. Whoever comes in at 8am inherits this: a refund nobody owns, a claim two days past due, a patient waiting for a callback. The context exists in Jira, but the handover happens in a WhatsApp message."

## 0:20-0:35 - What Baton is
Screen: Apps menu > Baton.
VO: "Baton turns a Jira project into the handover the next shift actually reads. Built on Forge, running inside Jira."

## 0:35-1:40 - Build the handover
- Select project CLIN, shift 8h, click Build handover.
- Point at the delta strip: "Since the last handover: 3 new, 2 changed, 1 closed."
- Point at the four tiles: at risk 3, needs action now 4, waiting 2, in progress 3.
- Click "at risk". Read one row: "CLIN-142, high priority, no assignee, two days overdue" and the reason chips.
VO on why: "Every issue carries the reasons it landed in its bucket, so nobody has to trust a black box."

## 1:40-2:20 - Write the handover note
- Open CLIN-140, type "Patient will call back after 6pm, Dr. Hana covers the evening."
- Tick "Also post as a Jira comment", save.
- Show the note in the row and the comment on the Jira issue.
VO: "The note lives with the issue, so the next person reads the reason, not just the status."

## 2:20-2:50 - The delta does the work
- In another tab, change one issue's status and assign another to someone else.
- Back in Baton, Build handover again.
- Delta now reads "1 changed", and the changed rows are listed.
VO: "Second handover of the day. Baton compares against the last one, so the person taking over sees only what moved."

## 2:50-3:20 - Arabic, right to left
- Click العربية. The whole interface mirrors.
- Click Copy brief, paste the Arabic brief into a text editor.
VO: "The interface and the brief are both bilingual, right to left included. Most operational tools in this region are English-only."

## 3:20-3:50 - Context for AI
- Open the Rovo agent "Baton handover assistant", ask "what changed since the last handover?"
- Show the answer built from the same tool the page uses. (If Rovo is not enabled on the recording site, show the MCP tool list in the app's manifest and the agent definition instead, and say so.)
VO: "The same logic is exposed as MCP tools and a Rovo agent, so the handover is answerable in chat too."

## 3:50-4:10 - Close
Screen: install page.
VO: "Baton. Forge app, no external services, no data leaves Atlassian. Free to install, one click, works on any Jira project."

## Recording notes
- 1440x900 viewport, browser zoom 100%.
- Prepare the CLIN project and run one handover BEFORE recording so the delta is meaningful on camera.
- Cut any loading wait longer than 2 seconds.
- No music. Captions in English.
