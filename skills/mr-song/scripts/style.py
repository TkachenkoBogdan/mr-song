#!/usr/bin/env python3
"""Prints the head of a song.toml for an MR, drawn from a style file.

Usage: style.py <mr-iid> <save_dir> [--style NAME|PATH] [--reroll N] [--duration SECONDS] [--steer "TEXT"]
       style.py --list

A style is a TOML file (format in STYLES.md). Which one, first match wins:
  1. --style NAME, or a path to a .toml file
  2. the MR_SONG_STYLE environment variable
  3. `style = "NAME"` in ~/.config/mr-song/config.toml
  4. post-hardcore-2007 (the house style)
Names are searched in ~/.config/mr-song/styles/ (your own; overrides a built-in of the same name), then in the
skill's styles/ folder.

--steer adds the user's own words to the caption, right after the genre (e.g. "in the style of Reinventing Your Exit by
Underoath, screamed verses trading with a clean sung chorus"); the rest of the draw stays the same.

The draw is seeded by the MR number, so a re-run of the same MR gives the same song; `--reroll N` draws another.
The output starts with comment lines (style name and label, tag, lyric rules), then the config, and ends with the
opening of the `lyrics` string and the section tags, one per paragraph: write the lyric lines under each tag
(intro and solo tags stay empty), then close the string.
"""
import os
import random
import sys
import tomllib
from pathlib import Path

USER_DIR = Path.home() / ".config/mr-song"
DIRS = [USER_DIR / "styles", Path(__file__).resolve().parent.parent / "styles"]
DEFAULT = "post-hardcore-2007"


def style_name(opts: dict) -> str:
    if "--style" in opts:
        return opts["--style"]
    if os.environ.get("MR_SONG_STYLE"):
        return os.environ["MR_SONG_STYLE"]
    cfg = USER_DIR / "config.toml"
    if cfg.exists():
        return tomllib.loads(cfg.read_text()).get("style", DEFAULT)
    return DEFAULT


def find(name: str) -> Path:
    p = Path(name).expanduser()
    if p.suffix == ".toml" and p.exists():
        return p
    for d in DIRS:
        if (d / f"{name}.toml").exists():
            return d / f"{name}.toml"
    sys.exit(f"no style named {name!r}; style.py --list shows the ones there are")


def load(path: Path) -> dict:
    try:
        s = tomllib.loads(path.read_text())
    except tomllib.TOMLDecodeError as e:
        sys.exit(f"{path}: {e}")
    for key in ("label", "caption", "bpm", "keys", "structures"):
        if key not in s:
            sys.exit(f"{path}: missing {key!r} (format in STYLES.md)")
    return s


def mash(a: str, b: str) -> str:
    """A first try at a band name from two real ones: the front of one, the end of the other."""
    wa, wb = a.split(), b.split()
    if wa[0].lower() == "the" and len(wa) > 1:
        wa = wa[1:]
    if len(wa) > 1:
        return " ".join(wa[:-1] + [wb[-1]])
    if len(wb) > 1:
        return " ".join([wa[0]] + wb[1:])
    return f"{wa[0]} {wb[0]}"


def list_styles() -> None:
    seen = set()
    for d in DIRS:
        for f in sorted(d.glob("*.toml")):
            if f.stem in seen:
                continue
            seen.add(f.stem)
            where = "yours" if d == DIRS[0] else "built-in"
            print(f"{f.stem:22} {load(f)['label']}  ({where})")


def main() -> None:
    if "--list" in sys.argv:
        return list_styles()
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    iid, save_dir = sys.argv[1], sys.argv[2]
    opts = dict(zip(sys.argv[3::2], sys.argv[4::2]))
    path = find(style_name(opts))
    s = load(path)
    reroll = int(opts.get("--reroll", 0))
    # 120 s fits verse, chorus, verse, breakdown, chorus. ACE-Step takes 10-600.
    duration = int(opts.get("--duration", s.get("duration", 120)))
    if not 10 <= duration <= 600:
        sys.exit("--duration must be 10-600 seconds")

    # Draw order (caption parts, structure, bpm, key) is fixed so a seed always gives the same song.
    rng = random.Random(f"{iid}:{reroll}")
    parts = [rng.choice(part) if isinstance(part, list) else part for part in s["caption"]]
    if opts.get("--steer"):
        parts.insert(1, opts["--steer"].strip())
    caption = ", ".join(parts)
    structure = rng.choice(s["structures"])
    bpm = s["bpm"]
    if isinstance(bpm, dict):
        bpm = rng.choice(range(bpm["from"], bpm["to"] + 1, bpm.get("step", 4)))
    else:
        bpm = rng.choice(bpm if isinstance(bpm, list) else [bpm])
    keys = s["keys"]
    key = rng.choice(keys if isinstance(keys, list) else [keys])

    band_lines = []
    if s.get("bands") and len(s["bands"]) >= 2:
        # Own seed, so adding bands never changes an MR's sound draw.
        a_, b_ = random.Random(f"{iid}:{reroll}:band").sample(s["bands"], 2)
        band_lines = [f"# band mix: {a_} × {b_}",
                      f"# band: {mash(a_, b_)}"]

    print(f"# mr-song style: {path.stem} · {s['label']}")
    print(f"# tag: {s.get('tag', path.stem)}")
    for line in band_lines:
        print(line)
    for line in s.get("lyrics", "").strip().splitlines():
        print(f"# lyrics: {line}")
    print(f'caption = "{caption}"')
    print(f"bpm = {bpm}")
    print(f'keyscale = "{key}"')
    print(f'timesignature = "{s.get("timesignature", "4")}"\nduration = {duration}\n'
          f'vocal_language = "{s.get("vocal_language", "en")}"\n'
          f'instrumental = {"true" if s.get("instrumental") else "false"}')
    print('thinking = true\nbatch_size = 1\naudio_format = "wav"')
    print(f'save_dir = "{save_dir}"')
    print('lyrics = """')
    for tag in structure:
        print(f"{tag}\n")


if __name__ == "__main__":
    main()
