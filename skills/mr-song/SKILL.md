---
name: mr-song
description: Turn your MR into a song — reads the MR, writes lyrics about its real changes, generates the song locally with ACE-Step, and appends a Now playing banner, a random funny 2007 look, the player and folded lyrics to the MR description. Use when given an MR link to sing, asked for an MR song in a style (e.g. "!42 in my grunge style"), or asked to set mr-song up, free its disk space or uninstall it.
---

# MR song

**Turn your MR into a song.** An MR link in, a theme song block at the bottom of its description out. The user's link is the go-ahead to write: the skill appends its own block and never changes anything else.

## The standard

Every MR gets the same block, in this order (1, 3, 4, 5), between `<!-- mr-song -->` markers at the very bottom:

| # | Part | Made by | Same every MR | Varies per MR |
|---|---|---|---|---|
| 1 | **Now playing** banner GIF | `banner.mjs` | equalizer bars, layout, colours | title, MR, bpm, key, length |
| 5 | **Funny look** GIF, folded under the look's name (e.g. *Backstage pass*) | `look.mjs` | the 15 looks below | which look (seeded by MR number), jokes from `look.json`, tracklist and tour dates from the song history |
| 3 | **Theme song** line + audio player | `attach.py` | wording | title |
| 4 | **Lyrics**, folded | `attach.py` | format | the words |

- **Sound:** the style file in use, by default `post-hardcore-2007` (Saosin, Underoath, Funeral for a Friend), drawn per MR by `style.py`. Users add their own genres as TOML files in `~/.config/mr-song/styles/` and pick a default in `~/.config/mr-song/config.toml` ([STYLES.md](STYLES.md)). Another style only when the user names one for this song: `--style NAME`.
- **Always on top:** the Now playing equalizer banner, never folded, never drawn.
- **Looks in the draw (each folded under its own name), 15:** `lineup` festival poster, `mixtape`, `tee` tour tee, `cover` album cover, `program` running order, `setlist` taped setlist, `laminate` backstage pass, `away` buddy-list away message, `cdr` burned CD, `flyer` telephone-pole flyer, `marquee` venue sign, `vanmap` tour van route, `guestlist` door clipboard, `scrobbles` weekly top tracks, `pricelist` merch price board. `--look <name>` forces one, `--reroll N` draws again.
- **Reference take:** `reference/call-me-ledger/` in this skill's folder — read its README before writing lyrics.
- **Length:** 120 s; `--duration S` on `style.py` (10–600).

Work dir: `~/.cache/mr-song/<iid>/`. Scripts in this skill's `scripts/` folder; below, `$S` is that folder (the skill's base directory + `/scripts`).

## 0. Preconditions

Run `$S/setup.sh` once; it checks everything below and prints the fix for anything missing.

| Needs | Check | Fix |
|---|---|---|
| Apple Silicon Mac, ≥ 16 GB RAM, ~15 GB disk | — | — |
| ACE-Step with models | `$S/setup.sh` | `$S/setup.sh --install` (clones ACE-Step 1.5 into `~/.local/share/mr-song/ace-step`, ~10 GB of models on first song), or point `ace_step_dir` in `~/.config/mr-song/config.toml` at an existing checkout |
| `uv`, `lame`, `node`, `rsvg-convert`, `magick` | `which uv lame node rsvg-convert magick` | `brew install uv lame node librsvg imagemagick` |
| glab signed in | `glab config get token --host gitlab.com` prints a token | user runs `glab auth login --hostname gitlab.com --web` (`glab auth logout` first if it crashes on a missing keychain entry) |
| Write access to the MR | — | — |

## 1. Read the MR

```bash
glab mr view <iid> -R <group/project> -F json > mr.json
glab mr diff <iid> -R <group/project> --raw > mr.diff
```

Read the description and the non-test hunks. Done when you can say in plain words what changes for users, the riskiest part, the next 2–3, and any step before merge.

## 2. Draw the sound and write the lyrics

```bash
python3 $S/style.py <iid> <work dir>/wav [--style NAME] [--steer "TEXT"] > song.toml
```

It prints the style's name and label, its lyric rules (`# lyrics:` comments), then caption, bpm, key and the section tags. Write lyric lines under each tag (intro and solo tags stay empty), then close the string with three double quotes. Follow the style's `# lyrics:` rules; always sing real names plainly (services, files, dates, numbers as words) and keep the chorus word for word each time, title in its first line. Done when every red/yellow change is in a line.

**Steer it.** When the user points at a song (a name, or a Spotify or YouTube link: find its title and artist) or describes a sound ("more screaming", "slower, with piano"), pass it as `--steer`: a few caption words after the genre, e.g. `--steer "in the style of Reinventing Your Exit by Underoath, screamed verses trading with a high clean sung voice"`. Match the section tags to it too (e.g. `[Verse 1 - screamed]` then `[Verse 1 - clean sung]` for trading vocals). The style's draw stays the same.

**Name the song and the band.** The song title comes from the chorus hook. For the band, invent an original name and add it as a `# band: <name>` line under `# band inspiration:` in song.toml. Rules:
- Write it the way bands of the genre named themselves (2007 post-hardcore: long poetic phrases, "A ___ to ___", "From ___ to ___", "___ the ___", a line torn from a diary), using the two inspiration bands for tone and shape, not as words to splice.
- Make it about this MR's story in disguise: "A Loop Called Yesterday" for a sound that never stopped, "Strength Sets for the Heartbroken" for a gym opened to everyone.
- Never glue words of the two real names together ("Jimmy Eat Yellowcard"), never reuse a real band's name, and no abbreviations.
The banner and the MR show it as *Title* by **Band**; with no `# band:` line they show the title alone.

## 3. Write the jokes

Write `look.json` — every field from this MR's own words:

```json
{ "iid": 42, "ref": "!42", "title": "<song title>", "bpm": <from song.toml>, "key": "<from song.toml>", "length": "2:00",
  "bands": ["5 support acts: lyric lines or MR phrases, biggest first"],
  "poster_footer": "one line of door/venue jokes from the MR's facts",
  "tape_note": "a handwritten warning about what the MR is really about",
  "tee_logo": "2-4 letters", "tee_back": "one line for the back of the shirt",
  "sessions": "the <noun> sessions" }
```

## 4. Generate (in the background, ~1 min)

```bash
$S/sing.sh song.toml <slug>.mp3
node $S/banner.mjs song.toml "<title>" "!<iid>" now-playing.gif
node $S/look.mjs look.json look.gif
```

Done when all three print (the MP3's duration, both GIF sizes). Read one coalesced frame of `look.gif` (`magick look.gif -coalesce -delete 1--1 check.png`): nothing clipped. Send the MP3 to the user; you cannot listen, so say so.

## 5. Attach

```bash
python3 $S/attach.py <mr-url> <slug>.mp3 song.toml "<title>" "<style label>" --gif now-playing.gif --folded-gif look.gif
```

`<style label>` is the text after `·` on the first line of song.toml. Uploads both GIFs and the MP3 (the banner shown, the look folded under its name after the lyrics; `look.mjs` writes that name to `look.gif.title`; every GIF is shown at its drawn size, not stretched), removes this skill's previous block if any, appends the new one at the bottom, refuses to write if the description changed mid-run, verifies by reading back, backs the old description up next to the MP3, and adds the song to `~/.cache/mr-song/history.json`. Give the user the MR link, the look drawn, and the backup path.

Ask before attaching only when the user asked for the song alone ("just make the song") or named no MR.

## Free space or uninstall

On "free up space": `find ~/.cache/mr-song -name '*.wav' -delete`, then say how much was freed. On "uninstall mr-song": run `$S/uninstall.sh` (lists, removes nothing), show the user the list, and only on their yes run `$S/uninstall.sh --yes` (add `--keep-styles` if they want their styles kept). Then tell them to run `/plugin uninstall mr-song@mr-song` and `/plugin marketplace remove mr-song` themselves.

## Cost

No Claude API calls for audio or GIFs; all local. Per MR on an M4 Max: song ~50 s of GPU, banner ~8 s, look ~4–7 s of CPU; ~3.5 MB uploaded (banner ~2 MB, look ~0.5–0.8 MB, MP3 ~3 MB). Tokens go only to reading the MR and writing lyrics and jokes.
