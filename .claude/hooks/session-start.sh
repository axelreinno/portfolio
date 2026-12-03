#!/bin/sh
# SessionStart (startup, resume, /clear, after compaction): put the handoff and the active
# roadmap item into the agent's context, so a new session resumes without being told to read them.
cd "$CLAUDE_PROJECT_DIR" || exit 0

if [ -f docs/handoff.md ]; then
	echo "# Session handoff (docs/handoff.md, written by the previous session)"
	echo
	cat docs/handoff.md
fi

if [ -f docs/roadmap.json ]; then
	echo
	echo "# Active roadmap item (docs/roadmap.json)"
	jq -r '[.items[] | select(.status == "in_progress")] | if length == 0 then "None in progress: pick the next not_started item with the owner." else .[] | "- \(.id): \(.title)\n  done when: \(.done_when)\n  notes: \(.notes // "-")" end' docs/roadmap.json
fi

# Foundation check (CONTRIBUTING.md): silent when fine, so it only costs context when something is off.
problems=$(sh scripts/preflight.sh --quiet 2>&1)
if [ -n "$problems" ]; then
	echo
	echo "# Foundation problems (pnpm preflight), seen from this hook's shell"
	echo "$problems"
	echo "Node mismatch here usually means the Bash tool needs: . ~/.nvm/nvm.sh && nvm use"
fi
exit 0
