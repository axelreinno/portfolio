#!/bin/sh
# Stop: before Claude reports "done", run the full gate (`pnpm verify`).
# On failure the tail of the output goes back to Claude (exit 2) and it keeps working.
# Skipped when nothing changed since the last green run, so plain Q&A turns stay fast.
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" && nvm use --silent >/dev/null 2>&1

# Already continuing because of this hook: don't loop.
[ "$(jq -r '.stop_hook_active // false')" = "true" ] && exit 0

stamp=.claude/.verify-stamp
state=$({ git status --porcelain; git diff; git ls-files --others --exclude-standard | xargs cat 2>/dev/null; } | shasum | cut -d' ' -f1)
[ -f "$stamp" ] && [ "$(cat "$stamp")" = "$state" ] && exit 0

if out=$(pnpm verify 2>&1); then
	echo "$state" >"$stamp"
	exit 0
fi
echo "pnpm verify failed — fix before finishing:" >&2
echo "$out" | tail -60 >&2
exit 2
