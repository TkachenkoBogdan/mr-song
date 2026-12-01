#!/bin/bash
# End-to-end test of the mr-song skill: style → song → banner → every look → attach.
# Usage: tests/e2e.sh                 everything local; attach runs as --dry-run (nothing sent)
#        tests/e2e.sh <test-mr-url>   also attaches to that MR and checks the description
#                                     (use a draft MR you own: the run appends a test song block to it)
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
S=$HERE/../skills/mr-song/scripts
W=$(mktemp -d "${TMPDIR:-/tmp}/mr-song-e2e.XXXX")
MR=${1:-}
pass() { echo "✅ $1"; }
fail() { echo "❌ $1"; echo "   work dir kept: $W"; exit 1; }
cd "$W"

"$S/setup.sh" >/dev/null || fail "setup.sh (run it for details)"; pass "preconditions"

# 1 · every built-in style draws a valid config
for st in $(python3 "$S/style.py" --list | awk '{print $1}'); do
  python3 "$S/style.py" 1 "$W/wav" --style "$st" --duration 30 > s.toml
  printf 'x\n"""\n' >> s.toml
  python3 -c "import tomllib; tomllib.load(open('s.toml','rb'))" || fail "style $st is not valid TOML"
done; pass "every style draws a valid config"

# 2 · same MR, same draw; reroll changes it
a=$(python3 "$S/style.py" 1 x | md5); b=$(python3 "$S/style.py" 1 x | md5); c=$(python3 "$S/style.py" 1 x --reroll 1 | md5)
[ "$a" = "$b" ] && [ "$a" != "$c" ] || fail "seeding"; pass "draw is seeded by MR number"

# 3 · a 30 s song with the fixture lyrics
python3 "$S/style.py" 1 "$W/wav" --duration 30 | sed '/^lyrics = """/q' > song.toml
cat "$HERE/fixture/lyrics.txt" >> song.toml; echo '"""' >> song.toml
"$S/sing.sh" song.toml test.mp3 > sing.log 2>&1 || { cat sing.log; fail "sing.sh"; }
d=$(afinfo test.mp3 | awk '/estimated duration/ {print int($3)}')
[ "${d:-0}" -ge 25 ] && [ "${d:-0}" -le 35 ] || fail "song is ${d}s, expected ~30"; pass "song generated (${d}s)"

# 4 · banner, long title wraps
node "$S/banner.mjs" song.toml "Green Before Merge Or Never At All" "!1" banner.gif >/dev/null || fail "banner.mjs"
[ "$(magick identify banner.gif | wc -l)" -gt 20 ] || fail "banner has too few frames"; pass "banner"

# 5 · every look renders
for l in $(sed -n "s/^const LOOKS = \[\(.*\)/\1/p;/^  'marquee'/p" "$S/look.mjs" | tr -d "[]';," ); do
  node "$S/look.mjs" "$HERE/fixture/look.json" "look-$l.gif" --look "$l" >/dev/null || fail "look $l"
  [ -s "look-$l.gif" ] || fail "look $l is empty"
done; pass "all looks render ($(ls look-*.gif | wc -l | tr -d ' '))"

# 6 · an old block is found even after GitLab's editor rewrote its markers
python3 - "$S/attach.py" <<'PY' || fail "old-block matching"
import importlib.util, sys
spec = importlib.util.spec_from_file_location("attach", sys.argv[1]); a = importlib.util.module_from_spec(spec); spec.loader.exec_module(a)
d = "author text\n\n<!--mr-song:start-->\nold\n<!--mr-song:end-->\n\n<!-- mr-song:start -->\nolder\n<!-- mr-song:end -->\n"
assert a.OLD_BLOCK.sub("", d).rstrip() == "author text"
PY
pass "old blocks found with any marker spacing"

# 7 · attach
if [ -z "$MR" ]; then
  python3 "$S/attach.py" https://gitlab.com/group/project/-/merge_requests/1 test.mp3 song.toml "Green Before Merge" "e2e" \
    --gif banner.gif --folded-gif look-setlist.gif --dry-run > dry.md && grep -q "<summary>Setlist</summary>" dry.md && grep -q '^\*Chorus\*' dry.md && grep -q 'mr-song:end' dry.md || fail "attach --dry-run lyrics"
  pass "attach (dry run; pass a test MR URL to write for real)"
else
  python3 "$S/attach.py" "$MR" test.mp3 song.toml "Green Before Merge" "e2e" --gif banner.gif --folded-gif look-setlist.gif > attach.log \
    || { cat attach.log; fail "attach"; }
  python3 "$S/attach.py" "$MR" test.mp3 song.toml "Green Before Merge" "e2e" --gif banner.gif --folded-gif look-setlist.gif >> attach.log \
    || { cat attach.log; fail "attach re-run"; }
  pass "attached twice to $MR (re-run replaces, see the check below)"
  iid=${MR##*/}; proj=${MR#https://*/}; proj=${proj%/-/merge_requests/*}
  glab mr view "$iid" -R "$proj" -F json | python3 -c "
import json,sys; d=json.load(sys.stdin)['description']
assert d.count('<!-- mr-song:start -->')==1, 'block count'
assert d.rstrip().endswith('<!-- mr-song:end -->'), 'block not at bottom'
assert '<summary>Setlist</summary>' in d and d.count('.gif')==2, 'gifs'" || fail "description check"
  pass "one block, at the bottom, banner + folded look"
fi
rm -rf "$W"; echo "e2e passed"
