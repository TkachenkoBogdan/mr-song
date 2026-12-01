#!/usr/bin/env python3
"""Appends a theme song (audio player + folded lyrics) to a GitLab MR description.

Usage: attach.py <mr-url> <song.mp3> <config.toml> "<song title>" "<style label>" [--gif banner.gif] [--folded-gif look.gif] [--dry-run]

The block sits between `<!-- mr-song -->` markers, so a re-run replaces the previous song instead of
stacking a second one; everything else in the description is kept byte for byte. The description as
read is backed up next to the MP3 before any write, and the write is verified by reading it back.
"""
import json
import pathlib
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

START, END = "<!-- mr-song:start -->", "<!-- mr-song:end -->"
# GitLab's rich-text editor rewrites comments (e.g. without the spaces), so find old blocks by pattern, not by text.
OLD_BLOCK = re.compile(r"\s*<!--\s*mr-song:start\s*-->.*?<!--\s*mr-song:end\s*-->", re.S)


def parse_url(url: str) -> tuple[str, str, str]:
    m = re.match(r"https://([^/]+)/(.+?)/-/merge_requests/(\d+)", url)
    if not m:
        sys.exit(f"not a GitLab MR URL: {url}")
    return m.group(1), m.group(2), m.group(3)


def api(token: str, method: str, url: str, body: dict | None = None) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        # glab stores an OAuth token: it must go as Bearer (PRIVATE-TOKEN answers 401).
        "Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def lyrics_markdown(config: str) -> str:
    text = pathlib.Path(config).read_text()
    m = re.search(r'lyrics = """\n(.*?)"""', text, re.S)
    if not m:
        sys.exit("config has no lyrics block")
    out = []
    for line in m.group(1).strip().splitlines():
        line = line.rstrip()
        tag = re.fullmatch(r"\[(.+)\]", line)
        # Two trailing spaces keep each lyric line on its own line in Markdown.
        out.append(f"*{tag.group(1)}*  " if tag else (f"{line}  " if line else ""))
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out))


def upload(token: str, base: str, file: str) -> str:
    """Uploads a file to the project and returns its Markdown-relative URL."""
    if not pathlib.Path(file).is_file():
        sys.exit(f"no such file: {file}")
    # The token goes in on stdin as a header, so a failure never prints it.
    up = subprocess.run(["curl", "-sS", "--fail-with-body", "-H", "@-", "-F", f"file=@{file}",
                         f"{base}/uploads"], input=f"Authorization: Bearer {token}\n",
                        capture_output=True, text=True)
    if up.returncode != 0:
        sys.exit(f"upload of {file} failed (curl {up.returncode}): {up.stderr.strip()} {up.stdout[:200]}")
    return json.loads(up.stdout)["url"]


def record_history(project: str, iid: str, title: str, url: str) -> None:
    """Remembers this MR's song, newest last; tracklists and tour dates in later looks read it."""
    path = pathlib.Path.home() / ".cache/mr-song/history.json"
    history = json.loads(path.read_text()) if path.exists() else []
    history = [h for h in history if h["url"] != url] + [
        {"ref": f"!{iid}", "title": title, "url": url, "project": project, "at": time.strftime("%Y-%m-%d")}]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(history, indent=1))


def main() -> None:
    url, mp3, config, title, style = sys.argv[1:6]
    extra = sys.argv[6:]
    dry = "--dry-run" in extra
    gifs = [extra[i + 1] for i, a in enumerate(extra) if a == "--gif"]
    folded = [extra[i + 1] for i, a in enumerate(extra) if a == "--folded-gif"]
    host, project, iid = parse_url(url)

    def gif_width(g: str) -> int:
        # The GIFs are drawn at 2x for sharpness; show them at their drawn size, or GitLab stretches them to the page.
        return int.from_bytes(pathlib.Path(g).read_bytes()[6:8], "little") // 2

    def fold_title(g: str) -> str:
        t = pathlib.Path(f"{g}.title")
        return t.read_text().strip() if t.exists() else "Merch table"

    m = re.search(r"^# band: (.+)$", pathlib.Path(config).read_text(), re.M)
    by = f" by **{m.group(1).strip()}**" if m else ""

    def make_block(up) -> str:
        gif_md = "".join(f"![{title} ({pathlib.Path(g).stem})]({up(g)}){{width={gif_width(g)}}}\n\n" for g in gifs)
        # The funny look sits in its own fold after the lyrics, so the visible block stays one banner and a player.
        merch_md = "".join(f"\n\n<details>\n<summary>{fold_title(g)}</summary>\n\n![{title} ({fold_title(g)})]({up(g)}){{width={gif_width(g)}}}\n\n</details>"
                           for g in folded)
        return (f"{START}\n{gif_md}**Theme song** — *{title}*{by} ({style}, generated locally with ACE-Step)\n\n"
                f"![{title}]({up(mp3)})\n\n<details>\n<summary>Lyrics</summary>\n\n"
                f"{lyrics_markdown(config)}\n\n</details>{merch_md}\n{END}")

    # Dry run: print the block with placeholder links; nothing is read from or sent to GitLab.
    if dry:
        print(make_block(lambda p: f"<upload {pathlib.Path(p).name}>")); return

    token = subprocess.run(["glab", "config", "get", "token", "--host", host],
                           capture_output=True, text=True).stdout.strip()
    if not token:
        sys.exit(f"glab has no token for {host}: run `glab auth login --hostname {host}`")
    base = f"https://{host}/api/v4/projects/{urllib.parse.quote(project, safe='')}"

    mr = api(token, "GET", f"{base}/merge_requests/{iid}")
    before = mr["description"] or ""
    stamp = time.strftime("%Y%m%d-%H%M%S")
    backup = pathlib.Path(mp3).with_suffix(f".mr{iid}-description-{stamp}.md")
    backup.write_text(before)

    uploaded = {}
    block = make_block(lambda p: uploaded.setdefault(p, upload(token, base, p)))
    song_url = uploaded[mp3]
    # Only the song block is ours: drop a previous one (between the markers) and append the new one at the
    # very bottom. Every other byte of the description stays as it was.
    rest = before
    rest = OLD_BLOCK.sub("", rest)
    after = rest.rstrip() + "\n\n" + block + "\n"

    # Last check before the write: someone may have edited the MR since it was read.
    if api(token, "GET", f"{base}/merge_requests/{iid}")["description"] != before:
        sys.exit("description changed while attaching; nothing written, re-run")
    api(token, "PUT", f"{base}/merge_requests/{iid}", {"description": after})
    # GitLab trims trailing whitespace from a description, so compare without it.
    if api(token, "GET", f"{base}/merge_requests/{iid}")["description"].rstrip() != after.rstrip():
        sys.exit("write did not stick: description differs from what was sent")
    record_history(project, iid, title, url)
    print(f"attached to {url}\nsong: {song_url}\nbackup: {backup}")


if __name__ == "__main__":
    main()
