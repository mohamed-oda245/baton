# Deploy runbook (state as of 7 Dec 2026, 02:52 Cairo)

## Done
- Atlassian account: mohamed.sayedoda@gmail.com (his personal account; he asked for personal, not the ERU university one).
  Password reset done; new password is in the vault entry "Atlassian login (mohamed.sayedoda@gmail.com)".
  Password change confirmed by Atlassian email 00:48 UTC.
- API token created in the browser, name "forge-cli-baton", expires Dec 14 2026, saved at ~/.forge-api-token (0600).
  `forge login --email mohamed.sayedoda@gmail.com --read-token < ~/.forge-api-token` works: "Logged in as Mohamed".
- Forge CLI 16.0.0 at ~/.npm-global/bin/forge (PATH needs `export PATH="$HOME/.npm-global/bin:$PATH"`).
- App code complete: /downloads/baton, 20 unit tests pass, frontend built into static/ui/build.

## UPDATE 02:58 - deploy done
- Developer Space "the5vs" created (id c35195fd-489b-4a16-ab52-0400aa7c1a10). No card, no trial.
- App registered: fe87177d-0266-42ab-b347-1bf2b8766d8a, manifest stamped with the full ARI.
- `forge deploy` to development: lint clean, deployed 2.0.0, eligible for Runs on Atlassian.
- Installed on Forge demo site one-atlas-jukw.atlassian.net:
  https://one-atlas-jukw.atlassian.net/jira/apps/fe87177d-0266-42ab-b347-1bf2b8766d8a/818d9810-86fe-4049-b14d-2f12090f687e
- Site has "Ask Rovo" in the nav, so Rovo is available there.
- Manifest fixes made: jira:issuePanel needs an icon URL (currently the Atlassian docs sample icon, replace with a real one),
  and app.rovo.keywords must be a YAML array.

## Remaining
1. Confirm the app page renders (was still showing Jira skeletons at 02:58).
2. Create project CLIN on one-atlas-jukw and seed it (scripts/seed.mjs with the same API token).
3. Deploy to production and get the share/install link (Distribution > Start sharing).
4. Devpost submission, video, public repo.

## Old blocked note
`forge create` in non-interactive mode requires `--developer-space-id`, and `forge developer-spaces list --json` returns [].
The developer console (developer.atlassian.com/console/myapps/) shows "This Developer Space doesn't have any apps assigned
to it" with a Create menu: "Get started with Forge" / "OAuth 2.0 integration". Creating a Forge app through that flow should
either create the space or give an app id to stamp into manifest.yml.

## Next steps
1. In the cloud browser (lease L-ihkltwozjv3d6ongqs5x2s2a62cjfkcx, config-b, signed in), open
   https://developer.atlassian.com/console/myapps/ and use Create > Get started with Forge. Record the app id.
2. `sed -i "s|REPLACE_WITH_APP_ID|<app id>|" /downloads/baton/manifest.yml`
3. `cd /downloads/baton && forge deploy --non-interactive`
4. Need a Jira site on this account. Check https://admin.atlassian.com for existing sites; if none, create a free
   Jira site (no card) or use `forge site provision` for a Forge demo site, then
   `forge install --site <site>.atlassian.net --product Jira --confirm-scopes --non-interactive`
5. Create project CLIN ("Clinic Support") and seed it: `JIRA_BASE=... JIRA_EMAIL=... JIRA_TOKEN=... node scripts/seed.mjs CLIN`
   (reuse the same API token).
6. Open Apps > Baton, screenshot, verify EN and AR, then Distribution > Start sharing for the install link.
7. Then: Devpost submission (vault has a Devpost login), YouTube video, repo push to GitHub.
