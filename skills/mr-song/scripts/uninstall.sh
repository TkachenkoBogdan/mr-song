#!/bin/bash
# Frees the disk space mr-song uses and removes its local files.
# Usage: uninstall.sh                 list what would be removed and how big it is (removes nothing)
#        uninstall.sh --yes           remove it
#        uninstall.sh --yes --keep-styles   remove everything but your own styles and settings
# The plugin itself is removed in Claude Code: /plugin uninstall mr-song@mr-song
set -uo pipefail
YES=0; KEEP=0
for a in "$@"; do case $a in --yes) YES=1 ;; --keep-styles) KEEP=1 ;; *) echo "unknown option $a" >&2; exit 2 ;; esac; done

CONF=$HOME/.config/mr-song/config.toml
DEFAULT_ACE=$HOME/.local/share/mr-song/ace-step
CONF_DIR=$(sed -n 's/^ace_step_dir = "\(.*\)"$/\1/p' "$CONF" 2>/dev/null || true)
ACE=${ACE_STEP_DIR:-${CONF_DIR:-$DEFAULT_ACE}}
ACE=${ACE/#\~/$HOME}

size() { du -sh "$1" 2>/dev/null | cut -f1; }
item() {  # path, what it is
  [ -e "$1" ] || return 0
  printf '%-8s %s\n         %s\n' "$(size "$1")" "$1" "$2"
  [ $YES = 1 ] && rm -rf "$1" && echo "         removed"
}

[ $YES = 1 ] && echo "Removing:" || echo "Would remove (run with --yes to do it):"
if [ "$ACE" = "$DEFAULT_ACE" ]; then
  item "$HOME/.local/share/mr-song" "ACE-Step, its Python env and the music models (the bulk of the space)"
else
  echo "skipped  $ACE"
  echo "         your own ACE-Step checkout (ace_step_dir); delete it yourself if nothing else uses it"
fi
item "$HOME/.cache/huggingface/hub/models--ACE-Step--Ace-Step1.5" "the model download's bookkeeping"
for m in "$HOME"/.cache/huggingface/modules/transformers_modules/acestep*; do
  item "$m" "model code the music model copies here on first load"
done
item "$HOME/.cache/mr-song" "work folders: songs, WAVs, GIFs, description backups, song history"
if [ $KEEP = 0 ]; then
  item "$HOME/.config/mr-song" "your styles and settings"
else
  echo "kept     $HOME/.config/mr-song (your styles and settings)"
fi

cat <<'EOF'

Not touched, do these yourself if you want:
- The plugin, in Claude Code:  /plugin uninstall mr-song@mr-song  then  /plugin marketplace remove mr-song
- uv's shared download cache (other projects use it too):  uv cache prune
- Homebrew tools, only if nothing else needs them:  brew uninstall lame librsvg imagemagick glab
- Songs already on MRs stay there. To take one off, edit the MR description and delete everything
  from <!-- mr-song:start --> to <!-- mr-song:end -->.
EOF
