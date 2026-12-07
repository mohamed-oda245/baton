# Baton in Rovo Studio

Baton's three Forge tools are usable by a Rovo agent, not only by the app UI.

Agent: **Baton Shift Brief** (Live v1, Rovo Studio on one-atlas-jukw.atlassian.net)

Tools attached:

- `baton-get-brief` - Get shift handover brief
- `baton-list-notes` - List handover notes
- `baton-add-note` - Add handover note

Asked in the Studio chat: "Give me the shift brief for project REL".

Rovo called `baton-get-brief` with `{"projectKey": "REL"}` and answered from the tool
output (11 open items, 3 at risk, 5 need action, 0 waiting, REL-10 closed this shift).

- `docs/screenshots/rovo-studio-agent.png` - the agent, its three tools, and the answer
- `docs/screenshots/rovo-studio-tool-trace.png` - Rovo's debug panel: tool ID, input, output
