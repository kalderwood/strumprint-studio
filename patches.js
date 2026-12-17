/* Strumprint Studio · patch library
   A patch is a pedal chain with its knob settings. Every patch in this file is released under
   CC0 1.0 (public domain), so anyone can use, change and share them. Players can add their own:
   save one on the Pedalboard page, export it as .json and send it in (see CONTRIBUTING.md).

   Format: {name, by, license, tags, for, notes, chain:[[pedalId, {knob: 0..1 or switch index}, on?], ...]}
   Knobs you leave out use the pedal's default. Names describe a sound, never a product or artist. */
(function(root){
const BY='Strumprint Studio',L='CC0-1.0';
const PATCHES=[
 {name:'Glass Clean',tags:['clean'],for:'guitar',notes:'Bright, compressed clean with a little room. Good for arpeggios and chord melodies.',
  chain:[['gate',{thresh:.25}],['comp',{sustain:.45,attack:.5,level:.55}],['amp',{model:2,gain:.2,bass:.45,mid:.45,treble:.6,presence:.45,master:.45}],['cab',{type:0}],['verb',{size:.45,damp:.5,mix:.18}]]},
 {name:'Warm Jazz Box',tags:['clean','jazz'],for:'guitar',notes:'Dark and round. Roll the Treble up if it is too muffled on your guitar.',
  chain:[['amp',{model:0,gain:.25,bass:.6,mid:.55,treble:.3,presence:.2,master:.62}],['cab',{type:1}],['verb',{size:.35,damp:.7,mix:.12,tone:.35}]]},
 {name:'Edge of Breakup',tags:['blues','crunch'],for:'guitar',notes:'Clean when you play softly, gritty when you dig in. Your picking hand is the gain knob.',
  chain:[['gate',{thresh:.25}],['amp',{model:0,gain:.55,bass:.5,mid:.6,treble:.55,presence:.45,master:.55}],['cab',{type:0}],['verb',{size:.4,mix:.15}]]},
 {name:'Mid-Hump Blues Lead',tags:['blues','lead'],for:'guitar',notes:'An overdrive pushing a slightly broken-up amp: singing, mid-forward lead tone.',
  chain:[['gate',{thresh:.3}],['ts',{drive:.35,tone:.55,level:.7}],['amp',{model:0,gain:.45,bass:.45,mid:.65,treble:.55,presence:.5,master:.45}],['cab',{type:0}],['delay',{time:.42,repeats:.25,tone:.45,wobble:.15,mix:.2}],['verb',{size:.5,mix:.15}]]},
 {name:'Classic Rock Crunch',tags:['rock','crunch'],for:'guitar',notes:'British-voiced amp crunch for power chords and riffs.',
  chain:[['gate',{thresh:.35}],['boost',{boost:.35,treble:.25}],['amp',{model:1,gain:.65,bass:.55,mid:.7,treble:.6,presence:.55,master:.42}],['cab',{type:2}],['verb',{size:.35,mix:.1}]]},
 {name:'Transparent Push',tags:['crunch','pop'],for:'guitar',notes:'Your clean tone with hair on it. Great for strummed chords that need to cut.',
  chain:[['comp',{sustain:.3,level:.5}],['klon',{gain:.35,treble:.55,output:.6}],['amp',{model:2,gain:.3,bass:.45,mid:.5,treble:.55,master:.5}],['cab',{type:0}],['verb',{size:.4,mix:.14}]]},
 {name:'90s Fuzz Wall',tags:['fuzz','grunge','alt'],for:'guitar',notes:'Huge sustaining fuzz with a scooped middle. Turn Tone down for doom, up to cut through.',
  chain:[['gate',{thresh:.45,release:.25}],['muff',{sustain:.75,tone:.45,volume:.45}],['amp',{model:1,gain:.35,bass:.55,mid:.45,treble:.5,master:.55}],['cab',{type:2}],['verb',{size:.3,mix:.1}]]},
 {name:'Sputter Fuzz',tags:['fuzz','garage'],for:'guitar',notes:'Starved, gated fuzz that breaks into velcro on note tails.',
  chain:[['fuzz',{fuzz:.8,bias:.6,volume:.5}],['amp',{model:0,gain:.3,bass:.5,mid:.55,treble:.55,master:.5}],['cab',{type:1}]]},
 {name:'High Gain Chug',tags:['metal','high gain'],for:'guitar',notes:'Tight boosted distortion for palm mutes. The gate keeps the stops clean.',
  chain:[['gate',{thresh:.5,release:.12}],['ts',{drive:.1,tone:.6,level:.8}],['rat',{dist:.75,filter:.35,volume:.4}],['eq',{b0:.55,b1:.45,b2:.35,b3:.6,b4:.55,level:.4}],['cab',{type:2}]]},
 {name:'Shoegaze Wash',tags:['ambient','shoegaze'],for:'guitar',notes:'Fuzz into a swirling flanger, long echoes and a huge hall. Strum and let it ring.',
  chain:[['muff',{sustain:.55,tone:.55,volume:.3}],['flanger',{rate:.15,depth:.8,manual:.5,feedback:.65,mix:.45}],['delay',{time:.6,repeats:.55,tone:.4,wobble:.35,mix:.35}],['verb',{size:.95,damp:.35,mix:.45,tone:.5}]]},
 {name:'Ambient Swells',tags:['ambient','pads'],for:'any',notes:'Every note fades in and melts into delay and reverb, like a pad. Let notes ring.',
  chain:[['comp',{sustain:.6,level:.55}],['swell',{attack:.55,thresh:.5}],['chorus',{rate:.2,depth:.4,mix:.35}],['delay',{time:.65,repeats:.6,tone:.4,wobble:.25,mix:.3}],['verb',{size:.9,damp:.4,mix:.4}]]},
 {name:'Surf Drip',tags:['surf','clean'],for:'guitar',notes:'Bright clean, fast tremolo and a splashy room. Pick near the bridge.',
  chain:[['amp',{model:2,gain:.25,bass:.4,mid:.45,treble:.7,presence:.6,master:.5}],['cab',{type:1}],['trem',{rate:.6,depth:.55,wave:0}],['verb',{size:.55,damp:.2,mix:.4,tone:.75}]]},
 {name:'Funk Quack',tags:['funk'],for:'guitar',notes:'Squashed, quacky auto-wah for 16th-note strumming.',
  chain:[['comp',{sustain:.65,attack:.3,level:.6}],['wah',{pedal:.2,auto:.75,q:.6,mix:1}],['amp',{model:2,gain:.2,bass:.4,mid:.5,treble:.6,master:.5}],['cab',{type:0}]]},
 {name:'Jangle',tags:['indie','clean'],for:'guitar',notes:'Compressed, chorused chime for open chords.',
  chain:[['comp',{sustain:.55,attack:.5,level:.55}],['chorus',{rate:.35,depth:.45,mix:.45}],['amp',{model:2,gain:.25,bass:.4,mid:.5,treble:.65,presence:.55,master:.5}],['cab',{type:0}],['verb',{size:.45,mix:.2}]]},
 {name:'Lead Sustain',tags:['lead','rock'],for:'guitar',notes:'Compressed overdrive into a hot amp with a long echo for solos.',
  chain:[['gate',{thresh:.35}],['comp',{sustain:.55,level:.55}],['ts',{drive:.55,tone:.5,level:.6}],['amp',{model:1,gain:.6,bass:.5,mid:.7,treble:.55,master:.4}],['cab',{type:2}],['delay',{time:.48,repeats:.35,tone:.45,mix:.25}],['verb',{size:.6,mix:.2}]]},
 {name:'Octave Up Fuzz',tags:['fuzz','lead'],for:'guitar',notes:'An octave voice on top of fuzz: synth-like solos. Play single notes above the 12th fret.',
  chain:[['pitch',{interval:5,mix:.55}],['fuzz',{fuzz:.75,bias:.15,volume:.5}],['cab',{type:0}]]},
 {name:'Phase Rhythm',tags:['funk','rock'],for:'guitar',notes:'Slow, watery phaser on a light crunch.',
  chain:[['phaser',{rate:.25,depth:.75,stages:0,feedback:.45,mix:.55}],['amp',{model:0,gain:.45,bass:.5,mid:.55,treble:.55,master:.5}],['cab',{type:0}],['verb',{size:.4,mix:.12}]]},
 {name:'Lo-Fi Tape',tags:['lofi','experimental'],for:'any',notes:'Crushed, wobbly and dark, like a worn cassette.',
  chain:[['crush',{bits:.45,rate:.35,mix:.6}],['eq',{b0:.55,b1:.55,b2:.5,b3:.4,b4:.25,level:.72}],['delay',{time:.3,repeats:.3,tone:.3,wobble:.6,mix:.3}],['chorus',{rate:.15,depth:.6,mix:.3}]]},
 {name:'Robot Bells',tags:['experimental'],for:'any',notes:'Ring modulator and ping-pong delay. Clangy and strange.',
  chain:[['ring',{freq:.45,mix:.75}],['pingpong',{time:.4,repeats:.5,mix:.35}],['verb',{size:.6,mix:.25}]]},
 {name:'Bass: Clean Punch',tags:['bass','clean'],for:'bass',notes:'Compressed, round bass with a little grind in the upper mids.',
  chain:[['comp',{sustain:.55,attack:.45,level:.55}],['amp',{model:0,gain:.25,bass:.6,mid:.5,treble:.45,presence:.3,master:.5}],['cab',{type:3}]]},
 {name:'Bass: Fuzz Grind',tags:['bass','fuzz'],for:'bass',notes:'Grinding fuzz with the EQ pushing the lows back up so the bottom stays solid.',
  chain:[['comp',{sustain:.5,level:.5}],['muff',{sustain:.5,tone:.55,volume:.45}],['eq',{b0:.7,b1:.55,b2:.45,b3:.55,b4:.4,level:.5}],['cab',{type:3}]]},
 {name:'Ukulele Sunshine',tags:['ukulele','clean'],for:'uke',notes:'Gentle compression, a touch of chorus and a warm room.',
  chain:[['comp',{sustain:.4,attack:.6,level:.55}],['eq',{b0:.35,b1:.55,b2:.5,b3:.55,b4:.55,level:.55}],['chorus',{rate:.25,depth:.3,mix:.25}],['verb',{size:.45,damp:.55,mix:.22}]]},
].map(p=>({by:BY,license:L,...p}));
if(typeof module!=='undefined'&&module.exports)module.exports=PATCHES;else root.SP_PATCHES=PATCHES;
})(typeof window!=='undefined'?window:globalThis);
