# Styles

A style is one TOML file: the sound (caption, tempo, key, song structure) and the rules for writing the words. `scripts/style.py` draws an MR's song from it, seeded by the MR number.

## Which style is used

First match wins:

1. `--style NAME` on `style.py`, or `--style path/to/file.toml`
2. the `MR_SONG_STYLE` environment variable
3. `style = "NAME"` in `~/.config/mr-song/config.toml`
4. `post-hardcore-2007`, the house style

Use a style other than your default only when the user names it for this song. `style.py --list` shows every style and where it comes from.

## Add your own

Put a file in `~/.config/mr-song/styles/<name>.toml`. A file with the same name as a built-in replaces it for you. To make it your default, write `style = "<name>"` in `~/.config/mr-song/config.toml`.

```toml
label = "Sea shanty"             # shown in the MR: "Theme song — Title (Sea shanty, …)"
tag = "shanty"                   # one or two words for the Now playing banner

# Joined in order into ACE-Step's caption. A string is used as is; a list draws one item per MR.
caption = [
  "traditional sea shanty, rousing male crew choir, call and response",   # always: genre first
  ["stomping boots and hand claps", "accordion and fiddle"],                # one of these
  ["rough salty sailors", "stormy night at sea"],                           # and one of these
]

bpm = { from = 96, to = 120 }    # or a number (bpm = 104), or a list ([96, 108, 120]); step defaults to 4
keys = ["D major", "G major"]    # or one: keys = "D major"

# One structure is drawn per MR. Section tags steer the arrangement; the text after " - " is a hint to the model.
structures = [
  ["[Verse 1 - lead]", "[Chorus - crew]", "[Verse 2 - lead]", "[Chorus - crew]", "[Outro - crew]"],
]

# How to write the words. Copied into song.toml as comments for whoever writes the lyrics.
lyrics = "The MR as a voyage. The lead sings a line, the crew answers. Chorus word for word."

# Optional: duration = 120, vocal_language = "en", instrumental = false, timesignature = "4"
```

Tips for captions that work with ACE-Step:

- Genre tags first, then the voice, the instruments, the mood, the production era.
- Naming a band ("Metallica style, Master of Puppets era") pulls the sound toward it.
- Leave out words from other genres: one "dance" or "rap" pulls a rock song off course.
- Change one list item at a time and re-run with `--reroll N` to hear the difference.

## Built-in styles

| Name | Sounds like | Draws per MR |
|---|---|---|
| **post-hardcore-2007** (default) | Saosin, Underoath, Funeral for a Friend | voice, guitars, drums, texture, mood, tempo, key, structure |
| roses | Funeral for a Friend, *Hours* | fixed |
| emocore | Saosin / Underoath | fixed |
| underoath | Underoath, *They're Only Chasing Safety* | fixed |
| megadeth | Megadeth, *Countdown to Extinction* | fixed |
| metallica | Metallica, *Master of Puppets* | fixed |
| rickross | Rick Ross, *Stay Schemin'* | fixed |
| gfunk | 90s West Coast, 2Pac era | fixed |
| dualipa | Dua Lipa, *Future Nostalgia* | fixed |
| bloodhound | Bloodhound Gang | fixed |
| sea-shanty | a crew choir at sea | instruments, mood, tempo, key |

The house style's reference take is `reference/call-me-ledger/`: read its README for what made it work.

Whatever the style, the facts in the lines must be this MR's.
