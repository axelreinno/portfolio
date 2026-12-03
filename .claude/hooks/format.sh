#!/bin/sh
# PostToolUse (Edit|Write): format the file Claude just changed, then lint it.
# Lint errors go back to Claude (exit 2) so it fixes them before moving on.
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" && nvm use --silent >/dev/null 2>&1

file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
	"$CLAUDE_PROJECT_DIR"/*) ;;
	*) exit 0 ;; # outside the repo
esac
case "$file" in
	*/node_modules/* | */dist/* | */.astro/*) exit 0 ;;
esac

case "$file" in
	*.astro | *.svelte | *.ts | *.js | *.mjs | *.css | *.json | *.md)
		pnpm exec prettier --write --ignore-unknown --log-level warn "$file" >&2
		;;
esac

case "$file" in
	*.astro | *.svelte | *.ts | *.js | *.mjs)
		out=$(pnpm exec eslint --no-warn-ignored "$file" 2>&1) || {
			echo "$out" >&2
			exit 2
		}
		;;
esac
exit 0
