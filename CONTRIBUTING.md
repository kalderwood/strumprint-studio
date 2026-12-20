# Contributing to Strumprint Studio

Three kinds of contributions build the community libraries: chord shapes, chord recordings and pedalboard patches.

## 1. Chord shapes (text)

Add one JSON file per shape in `chords/`, named like `Cmaj7__x32000.json`:

```json
{
  "name": "Cmaj7",
  "frets": ["x", 3, 2, 0, 0, 0],
  "fingers": [0, 3, 2, 0, 0, 0],
  "tuning": "standard",
  "contributor": "your-github-name"
}
```

`frets` run from the low E string to the high e string; `"x"` means the string isn't played. An automatic check will confirm the frets produce the notes of the named chord.

## 2. Chord recordings (audio)

See [recordings/README.md](recordings/README.md) for the recording method.

## 3. Patches (pedalboard tones)

On the Pedalboard page, build a tone, save it under **My patches** and click **Export**. Add the patch to the list in `patches.js` (or attach the .json file to an issue), with:

- a `name` that describes the sound, not a product or an artist
- `tags` (like `clean`, `crunch`, `fuzz`, `ambient`) and `for` (`guitar`, `bass`, `uke` or `any`)
- a one-line `notes` telling players how to use it

Open `tests/pedal-test.html` in a browser to check that every patch loads and plays at a sensible level.

## New pedals

Pedals go in `pedals.js`. Write your own code from published designs, papers or circuit analyses, list your sources in `SOURCES` and on the pedal's `src`, and regenerate `CREDITS.md`. Do not copy GPL or LGPL code (Guitarix, for example): it would change this project's license.

## Sign-off

By opening a pull request you confirm: **"I made this and release it under CC0."** (code contributions are released under the Apache License 2.0, like the rest of the code). Recordings must be guitar only: no voices and no songs by other artists.
