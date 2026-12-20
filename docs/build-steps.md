# Strumprint Studio: build steps

As of December 19, 2026: steps 0, 1, 3 and 4 are done, and the app has grown past the plan (looper, pedalboard, players, accounts, camera, playing together). Next is **Step 11: connect Supabase**.

**Step 0: Set up the project.** GitHub repo, Apache License 2.0, plain HTML and JavaScript with no build step. *(done; an automatic license check on pull requests that only allows MIT, Apache, BSD, ISC and 0BSD libraries is still to add)*

**Step 1: Input picker.** Choose your interface input (cable or mic), level meter, tuner. Browser voice processing switched off. *(done)*

**Step 2: Test clips in Audacity, plus a "play a file" mode.** *(play-a-file mode done; test clips not recorded yet)*

**Step 3: Live single notes.** Pitch detection written for this project (McLeod Pitch Method), calibration, training. *(done)*

**Step 4: Live tab.** Hand-position fingering, tuning and capo settings, playback, print, MIDI and text download. *(done)*

**Step 5: Sheet music.** VexFlow staff with linked tab, in time with a metronome.

**Step 6: Chord library.** Chord definitions from tonal.js plus community chord shapes from `chords/`. *(the camera can already save chord shapes)*

**Step 7: Chord detection.** Basic Pitch hears the ringing notes and the app matches the closest chord, scored against the Audacity test clips. *(the camera's chord readout is a first piece)*

**Step 8: Circle of fifths.** Key guess, related chords, progression trace. *(first version done)*

**Step 9: Exports.** MusicXML, MIDI and PDF, checked in MuseScore Studio. *(MIDI, text tab, print and looper WAV export done)*

**Step 10: Release and open the community.** GitHub Pages, contribution guide, automatic checks on pull requests. *(contribution guide done)*

**Step 11: Connect Supabase.** Switches on accounts, the shared training library and playing together. About 15 minutes, once; the full guide is [supabase-setup.md](supabase-setup.md).

1. Sign up at supabase.com and click **New project**. Name it `strumprint`, set a database password, pick the region nearest most players.
2. Open **SQL Editor → New query**, paste everything from `supabase/schema.sql`, click **Run**.
3. Open **Authentication → URL Configuration**. Set **Site URL** to the GitHub Pages address (for example `https://YOURNAME.github.io/strumprint-studio/`). Under **Redirect URLs**, add that address followed by `**`, and `http://localhost:8000/**` for testing.
4. Open **Project Settings → API**. Copy the **Project URL** and the **anon / publishable key** into `config.js`. Never paste the `service_role` (secret) key anywhere in the site.
5. Commit and push in GitHub Desktop. Open the site, click **Sign in**, open the email link and answer the library question.
6. Switch on the monthly library backup: move `tools/library-backup.yml` into `.github/workflows/` (one Terminal line in `docs/supabase-setup.md`), commit and push. Then on GitHub, open **Actions → Back up the training library → Run workflow** once to check it works. After that it copies the shared library into `training/library/` on the 1st of every month by itself.
7. Now and then, also download a full backup (**Database → Backups**) for personas and songs. The free plan keeps none, and it pauses after about a week without use; **Restore project** in the dashboard brings everything back.

## Added along the way

- **Players** *(done)*: profiles without login; 6- and 7-string guitar, 4- and 5-string bass, ukulele.
- **Looper** *(done)*: seven nested 4-, 8- and 16-bar loops, export, and pedals on the looper.
- **Pedalboard** *(done)*: 24 pedals, 22 patches, 8 saved boards, credits for every source.
- **Accounts and the shared library** *(built, waits on Step 11)*.
- **Camera finger tracking** *(built, needs a test with a real camera)*: MediaPipe Hand Landmarker; video never leaves the computer.
- **Play together** *(built, waits on Step 11)*: loop-synced (default), save and send, live.
