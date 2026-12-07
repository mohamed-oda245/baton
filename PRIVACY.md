# Privacy policy - Baton

Baton is a Jira app built on Atlassian Forge. It runs on Atlassian infrastructure.

## What Baton stores

Baton keeps three kinds of data in Forge app storage, scoped to the site where it is installed:

- **Handover configuration** per Jira project: shift length, stale threshold, and which statuses or labels count as waiting.
- **Snapshots** of issue state (issue key, status, priority, assignee account id, due date, last update time) taken when someone builds a handover. The most recent snapshots are kept so the next handover can show what changed.
- **Handover notes** that a user writes on an issue through Baton.

Baton does not store issue descriptions, comments, attachments, or any patient or customer records.

## What Baton does not do

- It does not send data to any server outside Atlassian. The app declares no external egress.
- It does not collect analytics, telemetry, or advertising identifiers.
- It does not use personal data for training or profiling.

## Personal data

Baton reads Jira issue and user data through the Atlassian APIs with the permissions of the person using it. It stores Atlassian account ids as part of the issue snapshots above, because a handover brief needs to say who owns a piece of work. No names, email addresses or other personal details are copied into app storage.

## Retention and deletion

Snapshots and notes are kept for the life of the installation. Uninstalling the app removes its Forge storage. To request deletion without uninstalling, contact the address below.

## Contact

Open an issue at https://github.com/mohamed-oda245/baton/issues
