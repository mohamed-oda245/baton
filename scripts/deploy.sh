#!/bin/bash
# Registers the app (once), stamps its id into the manifest, deploys, and installs on the site.
set -euo pipefail
export PATH="$HOME/.npm-global/bin:$PATH"
cd /downloads/baton
SITE="${1:-smartcrop-mis409.atlassian.net}"

if grep -q "REPLACE_WITH_APP_ID" manifest.yml; then
  echo "== registering a new Forge app to get an app id"
  rm -rf /tmp/baton-reg
  forge create baton --preset jira-global-page-issue-panel -d /tmp/baton-reg --skip-dependencies -y --non-interactive
  APP_ID=$(grep -m1 -E "^  id:" /tmp/baton-reg/manifest.yml | sed -E "s/^  id: *'\''?//; s/'\''?$//")
  echo "== app id: $APP_ID"
  if [ -z "$APP_ID" ]; then echo "no app id found"; exit 1; fi
  sed -i "s|REPLACE_WITH_APP_ID|$APP_ID|" manifest.yml
fi

echo "== environments"
forge environments list || true

echo "== lint"
forge lint || true

echo "== deploy"
forge deploy --non-interactive

echo "== install on $SITE"
forge install --site "$SITE" --product Jira --confirm-scopes --non-interactive

echo "== install list"
forge install list --site "$SITE" || true
