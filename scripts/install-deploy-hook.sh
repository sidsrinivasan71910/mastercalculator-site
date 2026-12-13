#!/bin/sh
# Installs a git hook that deploys the site to Firebase Hosting
# automatically after every local commit.
#
# Usage:  npm run install-deploy-hook
# Remove: rm .git/hooks/post-commit

set -e
REPO_ROOT=$(git rev-parse --show-toplevel)
HOOK="$REPO_ROOT/.git/hooks/post-commit"

cat > "$HOOK" <<'HOOK_BODY'
#!/bin/sh
# Auto-deploy this site to Firebase Hosting after every local commit.
# Remove this file to turn it off.

REPO_ROOT=$(git rev-parse --show-toplevel)
LOG="$REPO_ROOT/.git/firebase-deploy.log"

export PATH="$HOME/.local/node/bin:$PATH"

# Skip deploys triggered by the automated YouTube sync.
MSG=$(git log -1 --pretty=%s)
case "$MSG" in
  "chore: update YouTube videos"*) echo "$(date '+%H:%M:%S') skipped (auto video sync)" >> "$LOG"; exit 0 ;;
esac

echo "$(date '+%Y-%m-%d %H:%M:%S') deploying $(git rev-parse --short HEAD)" >> "$LOG"

(
  cd "$REPO_ROOT" || exit 1
  firebase deploy --only hosting --non-interactive >> "$LOG" 2>&1
  status=$?
  if [ $status -eq 0 ]; then
    echo "$(date '+%Y-%m-%d %H:%M:%S') done — https://mastercalculator-site.web.app" >> "$LOG"
  else
    echo "$(date '+%Y-%m-%d %H:%M:%S') FAILED (exit $status) — see above" >> "$LOG"
  fi
) >/dev/null 2>&1 &

exit 0
HOOK_BODY

chmod +x "$HOOK"
echo "Installed $HOOK"
echo "Every commit now deploys to https://mastercalculator-site.web.app"
echo "Log: $REPO_ROOT/.git/firebase-deploy.log"
