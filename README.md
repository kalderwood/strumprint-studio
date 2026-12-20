# Strumprint Studio

Play your guitar and watch it become notes, tab and the circle of fifths, live in your browser.

Strumprint Studio is a free, open-source web app. Plug your guitar into an audio interface (direct cable or mic), click **Start listening**, and it shows:

- **The note you're playing**, with a tuner
- **Live tab** on the easiest string and fret, with tuning and capo settings
- **The circle of fifths**: your likely key, the chords that fit, and the path your notes take
- **Players and instruments**: profiles saved in your browser (no login) for 6/7-string guitar, 4/5-string bass and ukulele, each with its own tuning, calibration and learned notes; export a player to move them to another computer
- **Smart fingering**: phrases are placed the way a player would (one hand position, open strings near the nut), steerable by hand position or string, and it learns where you play notes
- **Train & edit**: enter notes on a fretboard, fix wrong ones (the studio learns from your fixes), calibrate to your room and strings, and practice hitting target notes
- **A looper** (`looper.html`): four 4-bar, two 8-bar and one 16-bar loop at your tempo, played in a line or all together, with a 3-2-1 count-in; audio runs on the browser's real-time audio thread for glitch-free recording
- **A pedalboard** (`pedals.html`): 24 open-source effect pedals (gate, compressor, overdrives, distortions, fuzzes, a valve amp with a real tone stack, cabinet with impulse-response loading, EQ, wah, phaser, chorus, flanger, tremolo, ring mod, octave, delays and Freeverb reverb) plus a library of CC0 patches; save, export and import your own
- **A cymatic title**: sand particles that form the name, shake into fingerprint patterns and follow your notes

## Use it online

**https://kalderwood.github.io/strumprint-studio/**: open it in Chrome, click **Start listening** and allow your audio input. Nothing you play leaves your computer.

## Run it on your computer

1. Download or clone this repo.
2. Open `index.html` in Chrome.
3. Click **Start listening** and allow access to your input. Pick your interface and Input 1 or 2.

If Chrome blocks the input when the file is opened directly, serve the folder locally:

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

New here? Read [instructions.html](instructions.html) for a step-by-step guide, or [about.html](about.html) for the idea behind it.

No interface handy? Click **Try a demo**, or drop in a WAV recorded in Audacity.

## Status

v0.27: optional accounts (persona sync and the shared training library), camera finger tracking that stays on your computer, and playing together on the looper (loop-synced by default, save and send, or live). To switch accounts on, see [docs/supabase-setup.md](docs/supabase-setup.md). The shared training library is copied to [training/](training/) every month. v0.21: new look (pink noise: grain, torn cards, heatmap contours). v0.20: pedalboard and patch library. v0.15: players and instruments, smart fingering, glitch-free looper, precise note engine, train & edit, looper, single notes, live tab, key guessing on the circle of fifths. Chords, sheet music and exports are next. See [docs/build-steps.md](docs/build-steps.md).

## Note detection

`engine.js` combines two published pitch detectors, YIN (de Cheveigné & Kawahara, 2002) and the McLeod Pitch Method (McLeod & Wyvill, 2005), with an octave check, full-resolution refinement and pick-attack detection. Test it with:

```
node tests/pitch-bench.js
```

On synthetic plucked strings from D2 to E6 with noise and hum, it reads about 99% of frames and 97% of notes correctly (the earlier single detector: about 96% and 92%).

## Pedals and credits

Every pedal in `pedals.js` is written from scratch for this project from openly published designs and papers (Freeverb, Yeh & Smith's tone-stack equations, ElectroSmash circuit analyses and more). No outside code is copied in and nothing GPL is used. Each source and its license is listed in [CREDITS.md](CREDITS.md) and at the bottom of the Pedalboard page. Test the pedals and patches by opening `tests/pedal-test.html` in a browser.

## Contributing

Chord shapes, chord recordings and patches are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

- Code: © 2026 Deadbeat Design and contributors, Apache License 2.0 (see `LICENSE` and `NOTICE`)
- Chord shapes, recordings and patches: CC0 (no rights reserved)
- Pedal sources and their licenses: see `CREDITS.md`
- Third-party fonts and credits: see `NOTICE`
