#!/usr/bin/env bash
# Run a Blender Python script headless, the one way this skill allows.
# Usage: blender_bg.sh <job-folder> <script.py> [args passed to the script...]
# BLENDER = path to the Blender executable (Windows blender.exe from WSL works). Default: `blender` on PATH.
# Script arguments that name files should be relative: Blender runs with the job folder as its working directory.
set -euo pipefail
[ $# -ge 2 ] || { echo "usage: blender_bg.sh <job-folder> <script.py> [args...]" >&2; exit 2; }
job=$(realpath "$1"); script=$(realpath "$2"); shift 2
bin=${BLENDER:-$(command -v blender || true)}
[ -n "$bin" ] && [ -x "$bin" ] || { echo "blender_bg: set BLENDER to the Blender executable" >&2; exit 3; }
mkdir -p "$job/.blender-user"
# The script is copied into the job folder: what ran stays beside what it made.
[ "$script" = "$job/$(basename "$script")" ] || cp "$script" "$job/"
# A throwaway user folder: the person's add-ons, preferences and recent files are neither read nor written.
export BLENDER_USER_RESOURCES="$job/.blender-user"
case "$bin" in
  *.exe) export BLENDER_USER_RESOURCES; BLENDER_USER_RESOURCES=$(wslpath -w "$job/.blender-user")
         export WSLENV="BLENDER_USER_RESOURCES${WSLENV:+:$WSLENV}" ;;
esac
cd "$job"
exec "$bin" --background --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 \
  --python "$(basename "$script")" -- "$@"
