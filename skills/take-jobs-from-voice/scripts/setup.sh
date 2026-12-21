#!/bin/sh
# take-jobs-from-voice: one-time setup in this folder. Usage: sh scripts/setup.sh [--trust-blender]
set -eu
cd "$(dirname "$0")/.."
command -v claude >/dev/null || { echo "Claude Code (claude) is not installed"; exit 1; }
mkdir -p exports .claude/skills/take-jobs-from-voice
# Claude Code loads a skill from .claude/skills/<name>/SKILL.md, not from the folder itself
cp SKILL.md .claude/skills/take-jobs-from-voice/SKILL.md
if ! command -v blender >/dev/null; then
  if [ -x /Applications/Blender.app/Contents/MacOS/Blender ]; then
    echo "note: blender is not on PATH. On a Mac, add a small launcher (a symlink does not work):"
    echo "  mkdir -p ~/.local/bin && printf '#!/bin/sh\\nexec /Applications/Blender.app/Contents/MacOS/Blender \"\$@\"\\n' > ~/.local/bin/blender && chmod +x ~/.local/bin/blender"
    echo "  (and ~/.local/bin on your PATH), then open a new terminal"
  else
    echo "note: blender is not on PATH; install Blender and put it on PATH before the first task"
  fi
fi
# local scope: only you, only this folder, and Claude Code does not ask to approve a shared .mcp.json
if claude mcp get theprototype >/dev/null 2>&1; then
  echo "theprototype MCP server already added for this folder"
else
  claude mcp add --scope local theprototype -- npx -y @theprototype/agent mcp --allow-dir ./exports
fi
BLENDER=""
if [ "${1:-}" = "--trust-blender" ]; then
  echo "warning: --trust-blender removes the only check before a Blender script runs: any script in exports/ then runs"
  echo "without asking you. Use it only if you read what the agent builds, or on a machine with nothing private on it."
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
      "Read(./exports/**)",
      "Bash(python3 scripts/glb_info.py exports/:*)"$BLENDER
    ],
    "deny": [
      "Read(~/.ssh/**)",
      "Read(./.env)",
      "Bash(curl:*)",
      "Bash(wget:*)"
    ]
  }
}
JSON
echo "ready. Next, in this folder: claude remote-control --name tp-agent"
echo "(the first time Claude Code asks whether you trust this folder: answer yes). Then open that session in the Claude app,"
echo "paste an invite link and say: listen for tasks"
