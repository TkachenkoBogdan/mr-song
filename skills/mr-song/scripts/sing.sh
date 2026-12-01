#!/bin/bash
# Generates one take from an ACE-Step config and encodes it to MP3.
# Usage: sing.sh <config.toml> <out.mp3>
set -euo pipefail
CFG=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
OUT=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
# ACE-Step checkout: $ACE_STEP_DIR, else ace_step_dir in ~/.config/mr-song/config.toml, else the setup.sh default.
CONF_DIR=$(sed -n 's/^ace_step_dir = "\(.*\)"$/\1/p' "$HOME/.config/mr-song/config.toml" 2>/dev/null || true)
ACE=${ACE_STEP_DIR:-${CONF_DIR:-$HOME/.local/share/mr-song/ace-step}}
ACE=${ACE/#\~/$HOME}
[ -f "$ACE/cli.py" ] || { echo "no ACE-Step at $ACE; run setup.sh" >&2; exit 1; }
SAVE=$(sed -n 's/^save_dir = "\(.*\)"$/\1/p' "$CFG")
[ -n "$SAVE" ] || { echo "config has no save_dir" >&2; exit 1; }
mkdir -p "$SAVE"
find "$SAVE" -name '*.wav' -delete
cd "$ACE"
# A leftover instruction.txt makes the CLI reuse the previous song's caption, lyrics and length.
rm -f instruction.txt
# The CLI pauses for Enter after the planner; the pipe answers it.
(yes '' | head -50) | uv run python cli.py --config "$CFG" 2>&1 | grep -E 'Generation successful|ERROR|Error|Total time' || true
rm -f instruction.txt
WAV=$(find "$SAVE" -name '*.wav' | head -1)
[ -n "$WAV" ] || { echo "no WAV produced" >&2; exit 1; }
lame --quiet -V 2 "$WAV" "$OUT"
afinfo "$OUT" | grep duration
