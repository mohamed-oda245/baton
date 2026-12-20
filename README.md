# Baton

[![tests](https://github.com/mohamed-oda245/baton/actions/workflows/tests.yml/badge.svg)](https://github.com/mohamed-oda245/baton/actions/workflows/tests.yml)

Shift handover briefs for Jira, in English and Arabic.

Baton turns a Jira project into the handover a shift-based team actually needs: what needs action now,
what is waiting on someone else, what is at risk, and what changed since the last handover. Notes written
at the end of a shift are attached to the issue, so the next person sees the reason behind the ticket, not
just its status.

Built for Atlassian Codegeist 2026 on Forge. No external services, no LLM calls, no data leaves Atlassian.

**Watch the 2-minute demo:** https://www.youtube.com/watch?v=MT-6wNcbCIQ

**Install on your Jira site:** `forge install --site your-site.atlassian.net --product Jira` (Forge app, source in this repo. Codegeist submission and setup notes: https://devpost.com/software/baton-1yuefs)

**Tests:** 27 unit tests over the classification, delta, disagreement and brief logic, run with `npm test` and on every push by the workflow in `.github/workflows/tests.yml`

![The Baton handover brief on a live clinic project](docs/screenshots/brief-english.png)

The same brief on a software team's release board - no clinic, no configuration, same app:

![The Baton handover brief on a software release board](docs/screenshots/brief-release-board.png)

The same brief in Arabic, right to left:

![The Baton handover brief in Arabic](docs/screenshots/brief-arabic.png)

The Rovo agent answering a real question from the same data:

![Baton handover assistant in Rovo](docs/screenshots/rovo-agent.png)

## What it does

- **Builds a handover brief** for any Jira project over a shift window (8h, 12h, 24h).
- **Sorts open work into four buckets** with a transparent score: at risk, needs action now, waiting on
  someone, in progress. Every issue carries the reasons it landed where it did.
- **Shows the delta** since the previous handover: new work, status changes, reassignments, and what closed.
- **Shows both lines when the status and the newest comment disagree.** A ticket marked done
  whose newest comment says it is blocked, or one in progress whose newest comment says it
  shipped, gets its status with the date it changed and the newest comment with its date and
  author, so the reader sees the contradiction instead of a summary that hides it. The check is
  word based, with English and Arabic word lists, and it only fires when the comment is newer
  than the last status change. It is not a model, and it reads the comment for nothing else.
  The lines appear in the brief text (the copy button, the Rovo agent and the MCP tools); the issue
  list on the page itself does not show them yet.
- **Records handover notes** on an issue, in Forge storage, with an option to also post them as a Jira comment.
- **Renders right-to-left Arabic** across the whole interface, and generates the brief text in Arabic too.
- **Exposes the same logic to AI** through a Rovo MCP server (`rovo:mcp`) and a Rovo agent (`rovo:agent`),
  so "what changed since the last shift?" is answerable inside Jira.

## Modules

| Module | Purpose |
| --- | --- |
| `jira:globalPage` | The handover workspace (Apps > Baton) |
| `jira:issuePanel` | Per-issue handover context and notes |
| `rovo:mcp` | `get brief`, `add note`, `list notes` as MCP tools |
| `rovo:agent` | "Baton handover assistant" agent that calls those tools |
| `action` | The three actions the MCP server and agent invoke |

## How the buckets are decided

Every open issue is scored, then placed in exactly one bucket. The reasons are returned to the UI, so nobody
has to trust a black box.

| Signal | Score |
| --- | --- |
| Past its due date | +50 |
| High or highest priority and no update for `staleHours` (default 48h) | +40 |
| No assignee | +25 |
| High or highest priority | +20 |
| Due today | +15 |
| Status or label says waiting | +10 |
| No update for `staleHours` | +10 |

`>= 50` is at risk, `>= 20` needs action now, anything waiting goes to waiting on someone, and the rest is in
progress. Waiting statuses and labels are configurable per project.

## Development

```bash
npm install                      # backend deps
cd static/ui && npm install      # frontend deps
npm test                         # 27 unit tests over the classification, delta, disagreement and brief logic
cd static/ui && npm run build     # builds both Custom UI entry points into static/ui/build
forge deploy -e development
forge install --site your-site.atlassian.net --product Jira
```

## Permissions

- `read:jira-work` - read projects, issues and search
- `write:jira-work` - post a handover note as an issue comment, when the user asks for it
- `read:jira-user` - show assignee names
- `storage:app` - store handover notes and the previous handover snapshot per project

## Privacy

All data stays in the Jira site and in Forge storage scoped to the installation. Baton makes no calls to
any service outside Atlassian, and calls no LLM APIs.

## Licence

MIT
