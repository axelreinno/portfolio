#!/bin/sh
# PreToolUse guard for subagents (wired in their frontmatter, .claude/agents/*.md).
#   guard.sh readonly-git  → Bash may only run git status/diff/log/show (reviewer)
#   guard.sh tests-only    → Write/Edit only under tests/ or src/**/*.test.ts (test-writer)
# Exit 2 blocks the call; stderr goes back to the agent as the reason.
# ponytail: guardrail, not a sandbox — a determined Bash command can still write files; CI is the real gate.
input=$(cat)

case "$1" in
	readonly-git)
		cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
		# One plain git read command; no chaining, pipes, redirects or substitution.
		if printf '%s' "$cmd" | grep -Eq '^git (status|diff|log|show)( |$)' &&
			! printf '%s' "$cmd" | grep -q -e '[;&|<>`$]' -e '--output'; then
			exit 0
		fi
		echo "reviewer is read-only: only 'git status|diff|log|show' is allowed (got: $cmd)" >&2
		exit 2
		;;
	tests-only)
		file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')
		case "$file" in
			*/../*) ;; # no escaping tests/ via ..
			"$CLAUDE_PROJECT_DIR"/tests/*) exit 0 ;;
			"$CLAUDE_PROJECT_DIR"/src/*.test.ts) exit 0 ;;
		esac
		echo "test-writer may only write tests/** or src/**/*.test.ts (got: $file)" >&2
		exit 2
		;;
esac
echo "guard.sh: unknown mode '$1'" >&2
exit 2
