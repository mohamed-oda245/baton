# Devpost submission copy

## Name
Baton - shift handover for Jira

## Elevator pitch (tagline field, 200 chars)
One click turns a Jira project into the shift handover a team actually reads: what needs action now, what is waiting on someone, what is at risk, and what changed since the last shift - in English and Arabic.

## Category
Apps for Specialized Industries

## Bonus prizes
- Best app with Atlassian MCP (rovo:mcp module exposes three tools)
- Best Agents - Rovo/Assignable agents (rovo:agent module with its own prompt and tool list)

## Inspiration
Shift-based teams hand work over twice a day. A clinic's front desk at 8am inherits a queue someone else built overnight: a refund nobody owns, a claim that is two days past its due date, a patient waiting for a callback that already happened. The information exists in Jira, but the handover happens in a WhatsApp message or a notebook, so the context is rebuilt from scratch every shift.

Atlassian's own framing for Codegeist is context: who is doing what, what has already been decided, what needs to happen next. That is exactly what a handover is.

## What it does
Baton adds a global page and an issue panel to Jira.

1. Pick a project and a shift length. Baton reads the project's open work and the work closed inside the shift window.
2. Every open issue is scored and placed in exactly one bucket: **at risk**, **needs action now**, **waiting on someone**, or **in progress**. The score is not a black box - each issue shows the reasons it landed there (overdue, no assignee, high priority and stale, marked waiting).
3. Baton compares the result with the previous handover and shows the delta: new work, status changes, reassignments, what closed.
4. The person handing over writes a note on any issue. Notes are stored in Forge storage and can also be posted as a Jira comment, so the next shift reads the reason behind the ticket instead of guessing.
5. The whole interface, and the generated brief text, render right to left in Arabic. Most operational software in the region is English-only; Baton is bilingual by design.
6. The same logic is exposed to AI: a Rovo MCP server with three tools (get brief, add note, list notes) and a Rovo agent that answers "what changed since the last handover?" inside Jira.

## How it meets the main technology requirement
Baton is a Forge app. It runs entirely on the Forge platform:

- **Forge modules:** `jira:globalPage`, `jira:issuePanel`, `rovo:mcp`, `rovo:agent`, and three `action` modules.
- **Custom UI** frontend (React + Vite) served as Forge static resources, with a Forge resolver backend (`@forge/resolver`) for every call.
- **Atlassian APIs:** Jira Cloud REST v3 through `api.asUser().requestJira` - project search, JQL search (`/rest/api/3/search/jql`), issue read, comment create - so every read and write uses the acting user's own permissions, not an app-level token.
- **Forge storage** (`@forge/kvs`) holds handover notes and the previous handover snapshot per project, scoped to the installation.
- No external services, no third-party API keys, no LLM calls. Nothing leaves Atlassian.

## How we built it
The classification, delta and brief-rendering logic is pure JavaScript with no Forge imports, covered by 17 unit tests (`node --test`). The Forge layer is a thin resolver over it. The frontend is one React app built twice into two entry points (global page and issue panel), with CSS logical properties so the Arabic layout mirrors without a second stylesheet.

## Challenges
- Making a handover useful without an LLM: the value has to come from the data, so the bucket scoring and the reasons had to be explainable and testable.
- Right-to-left layout that is genuinely mirrored, not just translated text: every margin, border and alignment uses logical properties, and the generated brief text has an Arabic renderer.
- Keeping the app honest about permissions: every Jira call is made as the user, so a person only ever sees the projects they can already see.

## What is next
- Publish the handover to a Confluence page for the shift log.
- Per-person "what did I inherit" view.
- A scheduled Forge trigger that builds the brief at shift change and posts it to a team channel.
