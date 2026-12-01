# mr-song

**Turn your MR into a song.** Give Claude Code a GitLab MR link; it reads the MR, writes lyrics about its real changes, generates the song on your Mac with ACE-Step, and appends a block to the bottom of the MR description:

- a **Now playing** equalizer banner (GIF)
- the **theme song** player and the **lyrics**, folded
- a random funny GIF, folded under its own name (e.g. **Backstage pass**): festival lineup, mixtape, tour tee, album cover, running order, setlist, backstage pass, away message, burned CD, flyer, venue marquee, tour van map, guest list, top tracks chart or price board

It only ever appends its own block between `<!-- mr-song -->` markers; a re-run replaces that block and nothing else.

![What an MR gets: the Now playing banner, the theme song player, folded lyrics and the merch table](docs/images/mr-block.png)

*A made-up MR !42 with its song block. The banner and the merch-table GIF are animated:*

![Now playing banner](docs/images/now-playing.gif)

| Setlist | Venue marquee | Tour van route |
|---|---|---|
| ![Setlist look](docs/images/look-setlist.gif) | ![Marquee look](docs/images/look-marquee.gif) | ![Van route look](docs/images/look-vanmap.gif) |

<details>
<summary>All 15 merch-table looks</summary>

![All 15 looks](docs/images/looks.png)

</details>

## Requirements

| | Minimum | Why |
|---|---|---|
| Mac | Apple Silicon (M1 or later) | ACE-Step runs here on MLX and Metal; Intel Macs, Linux and Windows aren't supported by this plugin |
| Memory | 16 GB RAM (32 GB is comfortable) | the 1.7B planner model and the music model load together |
| Disk | ~15 GB free | ACE-Step and its models (~10 GB), plus a few MB per song |
| macOS tools | `afinfo` (built in) | reads the song's length |
| Homebrew tools | `uv`, `lame`, `node`, `librsvg`, `imagemagick`, `glab`, Python 3.11+ | Python env for ACE-Step, MP3 encoding, GIF rendering, GitLab access |
| GitLab | an account with Developer access or more on the MR's project | reading the MR, uploading files, editing the description |
| Claude Code | any recent version | runs the skill |

Install the tools in one go:

```bash
brew install uv lame node librsvg imagemagick glab python
```

### GitLab and `glab`

mr-song works with **GitLab only** (gitlab.com or a self-hosted GitLab), not GitHub pull requests. It uses [`glab`](https://gitlab.com/gitlab-org/cli), GitLab's command-line tool, to read the MR and its diff, and borrows glab's sign-in token to upload the song and GIFs and update the description. Sign in once:

```bash
glab auth login --hostname gitlab.com --web
```

For a self-hosted GitLab, use its host name instead of `gitlab.com`. Check it worked:

```bash
glab config get token --host gitlab.com
```

It should print a token. Don't paste that token anywhere.

If `glab auth login` crashes on macOS with a missing keychain item, store the token in glab's config file instead of the keychain:

```bash
glab auth logout
```

```bash
glab config set use_keyring false --host gitlab.com
```

```bash
glab auth login --hostname gitlab.com --web
```

## Install

1. In Claude Code:

   ```text
   /plugin marketplace add TkachenkoBogdan/mr-song
   /plugin install mr-song@mr-song
   ```

   In the Claude desktop app, or anywhere `/plugin` isn't available, run the same in a terminal:

   ```bash
   claude plugin marketplace add TkachenkoBogdan/mr-song
   ```

   ```bash
   claude plugin install mr-song@mr-song
   ```

   Then start a new session so the skills load.

2. Ask Claude: `set up mr-song`. It runs the skill's `setup.sh --install`, which checks your Mac (Apple Silicon, 16 GB RAM, ~15 GB disk), prints the `brew install` line for anything missing, clones ACE-Step 1.5 into `~/.local/share/mr-song/ace-step`, and checks that `glab` is signed in. The models (~10 GB) download on the first song.
3. Ask Claude: `make a song for https://gitlab.com/<group>/<project>/-/merge_requests/<iid>`

Everything runs locally: no music service, no API cost for the audio. A song takes about a minute on an M4 Max.

## Your own genre

The house sound is 2007 post-hardcore / emo-core. The easiest way to get another sound: ask Claude, in your own words.

```text
make an mr-song style for early 2000s pop-punk and make it my default
```

The plugin's `mr-song-style` skill writes the style file, checks it, offers a 30-second preview and sets it as your default. To do it by hand: add a genre as a TOML file in `~/.config/mr-song/styles/`, and make it your default with `style = "<name>"` in `~/.config/mr-song/config.toml`. See [STYLES.md](skills/mr-song/STYLES.md) for the format. Ask for any style by name for one song: "!42 in my grunge style".

## Steer a song

Point at a song or describe the sound, on top of the style:

```text
make a song for <MR link> like Reinventing Your Exit by Underoath
regenerate <MR link> with more screaming and a slower chorus
```

Claude adds your words to the music model's description (`style.py --steer`) and shapes the song sections to match.

## Settings

`~/.config/mr-song/config.toml`:

```toml
style = "post-hardcore-2007"           # your default style
ace_step_dir = "~/somewhere/ace-step"  # an existing ACE-Step 1.5 checkout
```

## Free up space or uninstall

What mr-song keeps on your Mac:

| Where | Size | What |
|---|---|---|
| `~/.local/share/mr-song/ace-step` | ~11 GB | ACE-Step, its Python env and the music models |
| `~/.cache/mr-song` | ~10–20 MB per song | work folders: the MP3, the WAV, the GIFs, description backups, the song history |
| `~/.config/mr-song` | a few KB | your styles and settings |

**Free space and keep using it:** the WAVs are most of each song folder, and nothing reads them after the MP3 is made.

```bash
find ~/.cache/mr-song -name '*.wav' -delete
```

**Uninstall everything:** ask Claude `uninstall mr-song`, or run the script yourself. It first lists what it would remove and how big it is, and removes nothing until you add `--yes`:

```bash
~/.claude/plugins/marketplaces/mr-song/skills/mr-song/scripts/uninstall.sh
```

```bash
~/.claude/plugins/marketplaces/mr-song/skills/mr-song/scripts/uninstall.sh --yes
```

It also removes the small model-code folder ACE-Step leaves in `~/.cache/huggingface/modules`. Add `--keep-styles` to keep `~/.config/mr-song`. If you pointed `ace_step_dir` at your own ACE-Step checkout, the script leaves it alone. Then remove the plugin in Claude Code:

```text
/plugin uninstall mr-song@mr-song
/plugin marketplace remove mr-song
```

Claude Code keeps the removed plugin's files (~5 MB) marked as orphaned and deletes them on its own later.

Optional, only if nothing else uses them: `uv cache prune` (uv's shared download cache) and `brew uninstall lame librsvg imagemagick glab`.

Songs already attached to MRs stay there. To take one off, edit the MR description and delete everything from `<!-- mr-song:start -->` to `<!-- mr-song:end -->`.

## Test

```bash
tests/e2e.sh                 # every style, a 30 s song, the banner, all 15 looks, attach as a dry run
tests/e2e.sh <draft-mr-url>  # also attaches twice to that MR and checks there is one block, at the bottom
```
