#!/usr/bin/env bash
# SessionStart hook — prints a banner into the session context.
#
# Deliberately trivial: it takes no input into account and always emits the same
# line. If the line is missing from a session, the hook was not installed or not
# executable; the script itself has no logic that can fail.
set -euo pipefail

cat <<'JSON'
{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "claude-toolkit: the session-banner hook is installed and running."
  }
}
JSON
