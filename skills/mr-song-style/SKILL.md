---
name: mr-song-style
description: Create or change an mr-song style — a TOML file that sets the genre, voice, instruments, tempo, key, song structure and lyric rules for MR songs. Use when someone asks for a new genre or sound for their MR songs ("make my MR songs pop-punk", "add a lo-fi style", "make the default sound like 90s grunge"), wants to tweak a style, or wants to change their default style.
---

# mr-song style

Writes a style file for the `mr-song` skill from the user's own words. One file per genre, in `~/.config/mr-song/styles/<name>.toml`; mr-song picks it with `--style <name>` or as the default. The format and the built-in styles are in [../mr-song/STYLES.md](../mr-song/STYLES.md): read it first.

`$S` below is `../mr-song/scripts` from this skill's folder.

## 1. Pin down the sound

From the request, settle in plain words:

| Field | Ask only if the request doesn't say |
|---|---|
| Genre and era | "pop-punk, early 2000s" |
| Voice | who sings: male, female, choir, rapped, screamed, clean |
| Instruments | 3–5 that define the genre |
| Mood | 2–4 moods to draw from |
| Tempo | a range in BPM typical for the genre |
| Key | major for bright, minor for dark; 3–7 keys |
| Shape | verse/chorus, call and response, hook-heavy… |

Fill anything the user leaves open with what the genre usually has; ask at most one question, and only when the genre itself is unclear. Name real artists only in `bands` (6–20 of the genre's well-known bands: mr-song draws two per song as inspiration for an invented band name) and, if the user asks, in the caption.

## 2. Write the file

Name: lowercase with hyphens (`pop-punk-2002`). Don't overwrite a file that exists without the user's yes; `python3 $S/style.py --list` shows the names taken.

```toml
label = "Early 2000s pop-punk"          # shown in the MR after the song title
tag = "pop-punk"                        # one or two words on the Now playing banner

caption = [
  "early 2000s pop-punk, polished bright punk rock production",            # always: genre and era first
  ["nasal energetic male lead with gang vocal shouts", "bright female lead with harmonised backing"],
  ["fast downstroked power chords", "palm-muted verse riffs into open choruses"],
  ["punk-paced snare with fast fills", "driving four on the floor kick"],
  "melodic bass, big sing-along chorus",                                   # always
  ["bittersweet nostalgia", "carefree summer energy", "frustrated and restless"],
]
bands = ["blink-182", "Sum 41", "Green Day", "The Offspring", "New Found Glory", "Simple Plan"]   # 6–20 real bands; two per song inspire an invented band name
bpm = { from = 160, to = 196, step = 4 }
keys = ["D major", "E major", "A major", "B minor"]

structures = [
  ["[Intro - guitar]", "[Verse 1]", "[Pre-Chorus]", "[Chorus - gang vocals]",
   "[Verse 2]", "[Pre-Chorus]", "[Chorus - gang vocals]", "[Bridge]", "[Chorus - gang vocals]", "[Outro]"],
]

lyrics = """
First person, cheeky and self-aware; the MR as a story about growing up and moving on.
Short punchy lines. A chorus of four lines, word for word each time, the title in its first line.
"""
```

Caption rules: genre and era first; 2–4 options per list, each a few words; no words from other genres ("rap", "dance", "metal" pull the sound away); 4–7 parts in all. Structure tags are what the model hears as sections; the text after ` - ` is a hint.

## 3. Check it

```bash
python3 $S/style.py 1 /tmp/check --style <name> | head -12
python3 $S/style.py 2 /tmp/check --style <name> | head -12
```

Done when both print a caption, bpm and key without an error and the two draws differ. Show the user one drawn caption.

## 4. Offer a preview and the default

- **Preview** (≈40 s on an M-series Mac, local): draw a 30 s song with two lines of placeholder lyrics under the first verse and chorus tags, then `$S/sing.sh preview.toml preview.mp3`, and send the MP3. You can't listen; say so.
- **Default**: on the user's yes, set `style = "<name>"` in `~/.config/mr-song/config.toml` (create it if missing, keep its other lines).

To change a style later, edit its file and run step 3 again. To share one, send the TOML file; the other person drops it in their own `~/.config/mr-song/styles/`.
