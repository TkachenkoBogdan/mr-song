#!/bin/bash
# Checks everything mr-song needs and prints the fix for each missing piece.
# Usage: setup.sh            check only
#        setup.sh --install  also clone ACE-Step 1.5 (pinned) and install its Python env with uv
set -uo pipefail
ACE_REPO=https://github.com/ACE-Music/ACE-Step-1.5.git
ACE_REF=ca1e85f                       # the commit every take so far was made with
CONF=$HOME/.config/mr-song/config.toml
CONF_DIR=$(sed -n 's/^ace_step_dir = "\(.*\)"$/\1/p' "$CONF" 2>/dev/null || true)
ACE=${ACE_STEP_DIR:-${CONF_DIR:-$HOME/.local/share/mr-song/ace-step}}
ACE=${ACE/#\~/$HOME}
bad=0
ok()   { echo "✅ $1"; }
miss() { echo "❌ $1"; echo "   fix: $2"; bad=1; }

[ "$(uname -sm)" = "Darwin arm64" ] && ok "Apple Silicon Mac" || miss "Apple Silicon Mac" "ACE-Step here runs on MLX + MPS; use an M-series Mac"
mem=$(( $(sysctl -n hw.memsize 2>/dev/null || echo 0) / 1073741824 ))
[ "$mem" -ge 16 ] && ok "${mem} GB RAM" || miss "16 GB RAM or more (have ${mem})" "a smaller Mac will swap or fail on the 1.7B planner"

for t in uv lame node rsvg-convert magick glab python3 curl; do
  command -v $t >/dev/null && ok "$t" || miss "$t" "brew install $( [ $t = rsvg-convert ] && echo librsvg || ([ $t = magick ] && echo imagemagick) || echo $t )"
done
python3 -c 'import tomllib' 2>/dev/null && ok "python 3.11+" || miss "python 3.11+ (tomllib)" "brew install python"

if [ "${1:-}" = "--install" ] && [ ! -f "$ACE/cli.py" ]; then
  echo "… cloning ACE-Step 1.5 into $ACE"
  git clone -q "$ACE_REPO" "$ACE" && git -C "$ACE" checkout -q "$ACE_REF" && (cd "$ACE" && uv sync -q) \
    && ok "ACE-Step installed; the models (~10 GB) download on the first song" || miss "ACE-Step install" "see $ACE_REPO"
fi
if [ -f "$ACE/cli.py" ]; then
  ok "ACE-Step at $ACE"
  [ -d "$ACE/checkpoints" ] && ok "models present" || echo "ℹ️  models not downloaded yet; the first song fetches ~10 GB"
else
  miss "ACE-Step at $ACE" "setup.sh --install, or set ace_step_dir = \"/path\" in $CONF"
fi

host=${GITLAB_HOST:-gitlab.com}
[ -n "$(glab config get token --host "$host" 2>/dev/null)" ] && ok "glab signed in to $host" \
  || miss "glab signed in to $host" "glab auth login --hostname $host --web  (if it crashes on a keychain entry: glab auth logout, then glab config set use_keyring false --host $host)"

[ $bad = 0 ] && echo "ready" || { echo "fix the ❌ lines, then run setup.sh again"; exit 1; }
