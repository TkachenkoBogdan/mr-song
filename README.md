# mr-song

**Turn your MR into a song.** Give Claude Code a GitLab MR link; it reads the MR, writes lyrics about its real changes, generates the song on your Mac with ACE-Step, and appends a block to the bottom of the MR description:

- a **Now playing** equalizer banner (GIF)
- the **theme song** player and the **lyrics**, folded
- a random funny GIF folded under **Merch table**: festival lineup, mixtape, tour tee, album cover, running order, setlist, backstage pass, away message, burned CD, flyer, venue marquee, tour van map, guest list, top tracks chart or price board

It only ever appends its own block between `<!-- mr-song -->` markers; a re-run replaces that block and nothing else.

## Install

1. In Claude Code:

   ```text
   /plugin marketplace add TkachenkoBogdan/mr-song
   /plugin install mr-song@mr-song
   ```

2. Ask Claude: `set up mr-song`. It runs the skill's `setup.sh --install`, which checks your Mac (Apple Silicon, 16 GB RAM, ~15 GB disk), prints the `brew install` line for anything missing, clones ACE-Step 1.5 into `~/.local/share/mr-song/ace-step`, and checks that `glab` is signed in. The models (~10 GB) download on the first song.
3. Ask Claude: `make a song for https://gitlab.com/<group>/<project>/-/merge_requests/<iid>`

Everything runs locally: no music service, no API cost for the audio. A song takes about a minute on an M4 Max.

## Your own genre

The house sound is 2007 post-hardcore / emo-core. Add a genre as a TOML file in `~/.config/mr-song/styles/`, and make it your default with `style = "<name>"` in `~/.config/mr-song/config.toml`. See [STYLES.md](skills/mr-song/STYLES.md) for the format. Ask for any style by name for one song: "megadeth version of !2342".

## Settings

`~/.config/mr-song/config.toml`:

```toml
style = "post-hardcore-2007"           # your default style
ace_step_dir = "~/somewhere/ace-step"  # an existing ACE-Step 1.5 checkout
```

## Test

```bash
tests/e2e.sh                 # every style, a 30 s song, the banner, all 15 looks, attach as a dry run
tests/e2e.sh <draft-mr-url>  # also attaches twice to that MR and checks there is one block, at the bottom
```
