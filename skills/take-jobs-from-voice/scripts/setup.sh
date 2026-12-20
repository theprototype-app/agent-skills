#!/bin/sh
# take-jobs-from-voice: one-time setup in this folder. Usage: sh scripts/setup.sh [--trust-blender]
set -eu
cd "$(dirname "$0")/.."
mkdir -p exports .claude
command -v claude >/dev/null || { echo "Claude Code (claude) is not installed"; exit 1; }
command -v blender >/dev/null || echo "note: blender is not on PATH; add it before the first task"
claude mcp add --scope project theprototype -- npx -y @theprototype/agent mcp --allow-dir ./exports 2>/dev/null \
  || echo "theprototype MCP server already added for this folder"
BLENDER=""
if [ "${1:-}" = "--trust-blender" ]; then
  BLENDER=',
      "Bash(blender --background --factory-startup --python-exit-code 1 --python exports/:*)"'
fi
cat > .claude/settings.json <<JSON
{
  "permissions": {
    "allow": [
      "mcp__theprototype",
      "Write(./exports/**)",
      "Edit(./exports/**)",
      "Read(./exports/**)"$BLENDER
    ],
    "deny": [
      "Read(~/.ssh/**)",
      "Read(./.env)",
      "Bash(curl:*)",
      "Bash(wget:*)"
    ]
  },
  "enableAllProjectMcpServers": true
}
JSON
echo "ready: open Claude Code here (remote control from the Claude app works), paste an invite link, say: listen for tasks"
