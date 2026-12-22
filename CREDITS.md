# Credits

Strumprint Studio's code is released under the Apache License 2.0. Its pedal library (pedals.js) is written from scratch for this project: **no outside code is copied in**. Each pedal was built from the openly published designs, papers and circuit analyses below. The built-in patches (patches.js) are CC0 1.0.

Pedal names are our own. Circuit families (TS808, Big Muff, Fuzz Face and others) are named only to describe a sound; those names belong to their owners and this project is not affiliated with them.

## Sources the pedals were built from

| Source | By | License | What we took | Pedals |
|---|---|---|---|---|
| [ElectroSmash circuit analyses](https://electrosmash.com) | ElectroSmash | Published analyses (site marked open source / open hardware) | Circuit values, filter corner frequencies, gain ranges and clipping behaviour of the TS808, Klon Centaur, Boss DS-1, ProCo RAT, Fuzz Face, Big Muff Pi, Dallas Rangemaster, CryBaby GCB-95 and Boss CE-2. Only facts and numbers; no text or code copied. | Spark, Mint Hump, Glass Horse, Grit Box, Rodent, Moon Face, Velvet Wall, Cry Moth, Shimmer Choir |
| [The Technology of the Tube Screamer](http://www.geofex.com/Article_Folders/TStech/tsxtech.htm) | R.G. Keen (GEOFEX) | Published article | How the Tube Screamer’s clean-plus-clipped mix and 720 Hz bass cut shape its mid hump. | Mint Hump |
| [Freeverb](https://ccrma.stanford.edu/~jos/pasp/Freeverb.html) | Jezar at Dreampoint | Public domain | The reverb algorithm (8 parallel lowpass-feedback combs into 4 series allpasses) and its tuning constants. | Cathedral |
| [Physical Audio Signal Processing](https://ccrma.stanford.edu/~jos/pasp/) | Julius O. Smith III (CCRMA, Stanford) | Freely readable online book | Theory for the reverb, phaser (allpass chain), flanger and chorus (modulated delay lines). | Orbit Phase, Shimmer Choir, Jet Ring, Tape Echo, Ping Pong, Cathedral |
| [Discretization of the ’59 Fender Bassman Tone Stack (DAFx-06)](https://dafx.de/paper-archive/details/bbvGpyU59H2nHvV3Iamezg) | David T. Yeh & Julius O. Smith III | Published paper | Closed-form tone-stack equations for the Amp pedal (we checked them against our own circuit simulation). Component values for the other amp voicings are published circuit values. | Lantern Amp |
| [Faust libraries: misceffects.lib gate_mono](https://faustlibraries.grame.fr/libs/misceffects/) | Julius O. Smith III / GRAME | STK-4.3 (MIT-style) | The noise gate design: level follower, threshold, hold and release. | Hush |
| [Airwindows DeRez](https://www.airwindows.com) | Chris Johnson (Airwindows) | MIT | The idea of a bit-depth plus sample-rate crusher; our version is rewritten from scratch. | Pixel Rot |
| [DaisySP](https://github.com/electro-smith/DaisySP) | Electrosmith | MIT (we did not use the separate LGPL modules) | Reference for parameter ranges of the autowah, chorus, phaser, overdrive and pitch shifter. | Squeeze, Cry Moth, Orbit Phase, Twin Moon |
| [Tone.js](https://github.com/Tonejs/Tone.js) | Yotam Mann and contributors | MIT | Reference for the stereo chorus and the delay-line pitch shifter approach. | Shimmer Choir, Twin Moon |
| [The Theory and Technique of Electronic Music](https://msp.ucsd.edu/techniques.htm) | Miller Puckette | Freely readable online book | Delay-line pitch shifting with two crossfaded read heads; ring modulation. | Bell Wire, Twin Moon |
| [DAFX: Digital Audio Effects](https://www.dafx.de) | Udo Zölzer (ed.) | Textbook (reference only) | Wah, tremolo, ring modulator and envelope follower formulas. | Hush, Squeeze, Tide, Lantern Amp, Box, Five Bands, Cry Moth, Heartbeat, Bell Wire, Tape Echo |
| [Pizzicato.js](https://github.com/alemangui/pizzicato) | Alejandro Mantecón Guillén | MIT | Reference for the tremolo and ping-pong delay structure in Web Audio. | Heartbeat, Ping Pong |
| [pedalboard.js](https://www.npmjs.com/package/pedalboard) | Sam Bellen | MIT | The idea of chaining Web Audio effects like a guitar pedalboard. | (inspiration only) |
| [Tuna.js](https://github.com/Theodeus/tuna) | Oskar Eriksson / DinahMoe | Listed as MIT on cdnjs; no license file in the repository, so we used no code, only the idea of its effect list | Inspiration for which effects a web pedalboard needs. | (inspiration only) |

## The pedals

| Pedal | What it is | Built from |
|---|---|---|
| Hush | Noise gate | Faust libraries: misceffects.lib gate_mono; DAFX: Digital Audio Effects |
| Squeeze | Compressor | DAFX: Digital Audio Effects; DaisySP |
| Tide | Slow attack (volume swell) | DAFX: Digital Audio Effects |
| Spark | Treble booster (Rangemaster family) | ElectroSmash circuit analyses |
| Mint Hump | Mid-hump overdrive (TS808 family) | ElectroSmash circuit analyses; The Technology of the Tube Screamer |
| Glass Horse | Transparent overdrive (Klon family) | ElectroSmash circuit analyses |
| Grit Box | Distortion (DS-1 family) | ElectroSmash circuit analyses |
| Rodent | Distortion (ProCo RAT family) | ElectroSmash circuit analyses |
| Moon Face | Fuzz (Fuzz Face family) | ElectroSmash circuit analyses |
| Velvet Wall | Sustaining fuzz (Big Muff family) | ElectroSmash circuit analyses |
| Pixel Rot | Bit & sample-rate crusher | Airwindows DeRez |
| Lantern Amp | Valve amp with real tone stack | Discretization of the ’59 Fender Bassman Tone Stack (DAFx-06); DAFX: Digital Audio Effects |
| Box | Speaker cabinet | DAFX: Digital Audio Effects |
| Five Bands | Graphic EQ | DAFX: Digital Audio Effects |
| Cry Moth | Wah / auto-wah (CryBaby family) | ElectroSmash circuit analyses; DAFX: Digital Audio Effects; DaisySP |
| Orbit Phase | Phaser | Physical Audio Signal Processing; DaisySP |
| Shimmer Choir | Stereo chorus (CE-2 family) | ElectroSmash circuit analyses; Physical Audio Signal Processing; Tone.js |
| Jet Ring | Flanger | Physical Audio Signal Processing |
| Heartbeat | Tremolo | DAFX: Digital Audio Effects; Pizzicato.js |
| Bell Wire | Ring modulator | The Theory and Technique of Electronic Music; DAFX: Digital Audio Effects |
| Twin Moon | Octave / pitch shifter | The Theory and Technique of Electronic Music; Tone.js; DaisySP |
| Tape Echo | Delay with tape wobble | Physical Audio Signal Processing; DAFX: Digital Audio Effects |
| Ping Pong | Stereo ping-pong delay | Pizzicato.js; Physical Audio Signal Processing |
| Cathedral | Reverb (Freeverb) | Freeverb; Physical Audio Signal Processing |

## The built-in patches (CC0 1.0)

- **Glass Clean** (guitar): Hush → Squeeze → Lantern Amp → Box → Cathedral
- **Warm Jazz Box** (guitar): Lantern Amp → Box → Cathedral
- **Edge of Breakup** (guitar): Hush → Lantern Amp → Box → Cathedral
- **Mid-Hump Blues Lead** (guitar): Hush → Mint Hump → Lantern Amp → Box → Tape Echo → Cathedral
- **Classic Rock Crunch** (guitar): Hush → Spark → Lantern Amp → Box → Cathedral
- **Transparent Push** (guitar): Squeeze → Glass Horse → Lantern Amp → Box → Cathedral
- **90s Fuzz Wall** (guitar): Hush → Velvet Wall → Lantern Amp → Box → Cathedral
- **Sputter Fuzz** (guitar): Moon Face → Lantern Amp → Box
- **High Gain Chug** (guitar): Hush → Mint Hump → Rodent → Five Bands → Box
- **Shoegaze Wash** (guitar): Velvet Wall → Jet Ring → Tape Echo → Cathedral
- **Ambient Swells** (any): Squeeze → Tide → Shimmer Choir → Tape Echo → Cathedral
- **Surf Drip** (guitar): Lantern Amp → Box → Heartbeat → Cathedral
- **Funk Quack** (guitar): Squeeze → Cry Moth → Lantern Amp → Box
- **Jangle** (guitar): Squeeze → Shimmer Choir → Lantern Amp → Box → Cathedral
- **Lead Sustain** (guitar): Hush → Squeeze → Mint Hump → Lantern Amp → Box → Tape Echo → Cathedral
- **Octave Up Fuzz** (guitar): Twin Moon → Moon Face → Box
- **Phase Rhythm** (guitar): Orbit Phase → Lantern Amp → Box → Cathedral
- **Lo-Fi Tape** (any): Pixel Rot → Five Bands → Tape Echo → Shimmer Choir
- **Robot Bells** (any): Bell Wire → Ping Pong → Cathedral
- **Bass: Clean Punch** (bass): Squeeze → Lantern Amp → Box
- **Bass: Fuzz Grind** (bass): Squeeze → Velvet Wall → Five Bands → Box
- **Ukulele Sunshine** (uke): Squeeze → Five Bands → Shimmer Choir → Cathedral

## More open resources (not built in)

- [Soundwoofer](https://soundwoofer.com): Guitar and bass cabinet impulse responses, offered free to the public domain. Load one into the Cab pedal.
- [OpenAIR](https://www.openair.hosted.york.ac.uk): Room and hall impulse responses under Creative Commons licenses (check each one). Load into the Cab pedal for a room sound.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler): MIT-licensed neural amp capture format. A possible future pedal.
- [TONE3000](https://www.tone3000.com): Community amp and pedal captures for Neural Amp Modeler; each capture has its own terms.
- [Guitarix](https://guitarix.org): A great open amp and effects rack, but GPL licensed, so none of its code or presets are used here (they would change this project’s license).

## Accounts, camera and playing together (loaded at runtime, not bundled)

| What | Used for | Licence | Source |
|---|---|---|---|
| supabase-js | Sign-in, saving personas, the shared library, songs, jam messages | MIT | https://github.com/supabase/supabase-js |
| Supabase (hosted service) | Database, sign-in, file storage, realtime messages | Service; the platform is open source (Apache 2.0) | https://supabase.com |
| MediaPipe Tasks Vision | Camera hand tracking, run in the browser | Apache 2.0 | https://github.com/google-ai-edge/mediapipe |
| Hand Landmarker model (float16) | The trained hand model | Apache 2.0 | https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker |
| Google public STUN server | Helps live players find a route to each other | Free public service | stun:stun.l.google.com:19302 |
| NINJAM (idea only) | Loop-synced jams follow its "hear each other one interval later" idea. No code used (NINJAM is GPL) | n/a | https://www.cockos.com/ninjam/ |
| Opus | Audio codec for loop-synced jams, through the browser's built-in WebCodecs encoder | BSD, royalty-free (RFC 6716) | https://opus-codec.org |

The neck mapping (a homography from four tapped points, and fret positions from the 12-tone equal-temperament rule that fret n sits at 1 − 2^(−n/12) of the string length) is standard mathematics, written fresh for this project.

Shared training data from players who opt in is released under CC0 1.0.

## Sound of the studio and looper (written for this project)

| What | Based on | Source |
|---|---|---|
| Tab playback guitar sound | Karplus–Strong plucked string (Karplus & Strong, 1983) with the Jaffe–Smith extensions: fractional-delay tuning, pick position, decay per pitch (Jaffe & Smith, 1983) | Computer Music Journal 7(2); Julius O. Smith, *Physical Audio Signal Processing*, https://ccrma.stanford.edu/~jos/pasp/ |
| Guitar body resonance | Decaying body modes of an acoustic guitar | N. H. Fletcher & T. D. Rossing, *The Physics of Musical Instruments* (Springer) |
| Looper circles | Chladni figures: the patterns sand forms on a vibrating plate (Ernst Chladni, 1787), drawn from plate-mode formulas in a 3 × 3 tiling | E. Chladni, *Entdeckungen über die Theorie des Klanges* (1787, public domain) |
| Looper drums | Simple synthesised kick, snare and hi-hat (pitched sine, filtered noise); no samples | General synthesis technique |
| Looper ideas | Colour-coded tracks with their own volume and effects preset, recording that starts and stops on loop points, a latency offset, drum grooves to play over: common looper features, also seen in reviews of LAVA Music's LAVA STUDIO (Sound On Sound, Oct 2026). No code, artwork or text copied | https://www.soundonsound.com/reviews/lava-music-lava-studio |

## Rules for contributors

- Only add code you wrote yourself, or code under a license that is compatible with Apache 2.0 and adds no conditions you cannot meet (public domain, CC0, MIT, BSD, ISC, Unlicense or Apache 2.0). Credit it here.
- Do not copy GPL or LGPL code (for example Guitarix, the LGPL DaisySP modules, or the GPL tone-stack code in CAPS); it would change this project’s license. Learning from a published paper or circuit analysis and writing your own code is fine, and should be credited.
- Patches you send in are released as CC0. Name them after a sound, not a product or an artist.
