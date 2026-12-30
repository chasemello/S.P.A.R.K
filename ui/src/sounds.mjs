// Sound bank. This table MUST mirror Source/SparkEngine.h (kPresets): keep the ids,
// names, wave values and parameters in sync so the browser preview and the native
// C++ synth stay in step.
//
// wave: 0 sine, 1 triangle, 2 saw, 3 square, 4 pulse

export const CATEGORIES=[
  {id:'guitars', label:'Guitars'},
  {id:'pianos', label:'Pianos'},
  {id:'flutes', label:'Flutes'},
  {id:'voices', label:'Voices'},
  {id:'synths', label:'Synths'},
  {id:'pads', label:'Pads'},
  {id:'bass', label:'Bass'},
  {id:'keys', label:'Keys'},
];

export const PRESETS=[
  // Guitars
  {id:0,  cat:'guitars', name:'Acoustic Gtr',  wave:2, harmonics:.50, attack:.004, decay:.90, sustain:.30, release:.12, vibrato:0,   vRate:5.5, detune:4,  drum:.50, icon:'guitar'},
  {id:1,  cat:'guitars', name:'Clean Gtr',     wave:1, harmonics:.40, attack:.003, decay:.70, sustain:.25, release:.10, vibrato:0,   vRate:5.5, detune:6,  drum:.50, icon:'guitar'},
  {id:2,  cat:'guitars', name:'Electric Gtr',  wave:3, harmonics:.70, attack:.004, decay:1.20, sustain:.35, release:.20, vibrato:3,   vRate:5.0, detune:5,  drum:.60, icon:'guitar'},
  {id:3,  cat:'guitars', name:'Resonant Gtr',  wave:2, harmonics:.80, attack:.005, decay:1.00, sustain:.40, release:.25, vibrato:2,   vRate:5.5, detune:8,  drum:.60, icon:'guitar'},
  // Pianos
  {id:4,  cat:'pianos', name:'Grand Piano',   wave:0, harmonics:.40, attack:.004, decay:2.50, sustain:.45, release:.30, vibrato:0,   vRate:5.5, detune:3,  drum:.55, icon:'piano'},
  {id:5,  cat:'pianos', name:'Electric Pno',  wave:1, harmonics:.60, attack:.006, decay:2.00, sustain:.50, release:.25, vibrato:4,   vRate:5.5, detune:5,  drum:.55, icon:'piano'},
  {id:6,  cat:'pianos', name:'Clavinet',      wave:3, harmonics:.80, attack:.003, decay:1.60, sustain:.30, release:.15, vibrato:5,   vRate:6.0, detune:6,  drum:.55, icon:'piano'},
  {id:7,  cat:'pianos', name:'Pad Piano',     wave:0, harmonics:.30, attack:.120, decay:3.50, sustain:.70, release:.60, vibrato:2,   vRate:5.0, detune:6,  drum:.55, icon:'piano'},
  // Flutes
  {id:8,  cat:'flutes', name:'Flute',         wave:0, harmonics:.20, attack:.080, decay:3.00, sustain:.75, release:.40, vibrato:12,  vRate:5.5, detune:2,  drum:.45, icon:'flute'},
  {id:9,  cat:'flutes', name:'Piccolo',       wave:0, harmonics:.30, attack:.050, decay:2.50, sustain:.70, release:.35, vibrato:15,  vRate:6.5, detune:3,  drum:.50, icon:'flute'},
  {id:10, cat:'flutes', name:'Alto Flute',    wave:0, harmonics:.15, attack:.100, decay:3.50, sustain:.80, release:.50, vibrato:9,   vRate:5.0, detune:2,  drum:.45, icon:'flute'},
  {id:11, cat:'flutes', name:'Whistle',       wave:0, harmonics:.10, attack:.060, decay:2.80, sustain:.70, release:.40, vibrato:18,  vRate:7.0, detune:1,  drum:.40, icon:'flute'},
  // Voices
  {id:12, cat:'voices', name:'Choir',         wave:0, harmonics:.35, attack:.150, decay:3.00, sustain:.80, release:.50, vibrato:6,   vRate:5.2, detune:6,  drum:.50, icon:'voice'},
  {id:13, cat:'voices', name:'Warm Voice',    wave:1, harmonics:.50, attack:.100, decay:2.50, sustain:.70, release:.40, vibrato:8,   vRate:5.5, detune:4,  drum:.50, icon:'voice'},
  {id:14, cat:'voices', name:'Bell Voice',    wave:0, harmonics:.50, attack:.010, decay:2.00, sustain:.50, release:.60, vibrato:4,   vRate:6.0, detune:8,  drum:.50, icon:'voice'},
  {id:15, cat:'voices', name:'Whisper',       wave:0, harmonics:.20, attack:.200, decay:2.50, sustain:.75, release:.40, vibrato:10,  vRate:6.0, detune:3,  drum:.45, icon:'voice'},
  // Synths
  {id:16, cat:'synths', name:'Analog Synth',  wave:2, harmonics:.80, attack:.010, decay:2.50, sustain:.70, release:.30, vibrato:5,   vRate:5.5, detune:10, drum:.60, icon:'synth'},
  {id:17, cat:'synths', name:'FM Synth',      wave:3, harmonics:.90, attack:.005, decay:2.00, sustain:.60, release:.25, vibrato:3,   vRate:6.0, detune:4,  drum:.60, icon:'synth'},
  {id:18, cat:'synths', name:'Wave Synth',    wave:2, harmonics:.70, attack:.020, decay:2.80, sustain:.75, release:.35, vibrato:4,   vRate:5.0, detune:12, drum:.60, icon:'synth'},
  {id:19, cat:'synths', name:'Lead Synth',    wave:3, harmonics:.85, attack:.008, decay:2.20, sustain:.65, release:.30, vibrato:7,   vRate:5.5, detune:9,  drum:.60, icon:'synth'},
  // Pads
  {id:20, cat:'pads',  name:'Warm Pad',       wave:1, harmonics:.50, attack:.400, decay:4.00, sustain:.85, release:.80, vibrato:3,   vRate:4.5, detune:14, drum:.50, icon:'pad'},
  {id:21, cat:'pads',  name:'Space Pad',      wave:0, harmonics:.40, attack:.600, decay:5.00, sustain:.90, release:1.00, vibrato:5,   vRate:4.0, detune:18, drum:.45, icon:'pad'},
  {id:22, cat:'pads',  name:'Shimmer Pad',    wave:2, harmonics:.60, attack:.500, decay:4.50, sustain:.85, release:.90, vibrato:6,   vRate:5.0, detune:20, drum:.50, icon:'pad'},
  {id:23, cat:'pads',  name:'Dark Pad',       wave:1, harmonics:.40, attack:.350, decay:4.00, sustain:.80, release:.70, vibrato:2,   vRate:4.5, detune:10, drum:.45, icon:'pad'},
  // Bass
  {id:24, cat:'bass',  name:'Sub Bass',       wave:0, harmonics:.10, attack:.005, decay:1.50, sustain:.70, release:.20, vibrato:0,   vRate:5.5, detune:1,  drum:.50, icon:'bass'},
  {id:25, cat:'bass',  name:'Analog Bass',    wave:2, harmonics:.60, attack:.004, decay:1.20, sustain:.60, release:.18, vibrato:2,   vRate:5.0, detune:4,  drum:.55, icon:'bass'},
  {id:26, cat:'bass',  name:'Reese Bass',     wave:2, harmonics:.80, attack:.006, decay:1.00, sustain:.55, release:.15, vibrato:1.5, vRate:5.5, detune:14, drum:.55, icon:'bass'},
  {id:27, cat:'bass',  name:'808 Bass',       wave:0, harmonics:.20, attack:.002, decay:1.80, sustain:.80, release:.25, vibrato:0,   vRate:5.5, detune:2,  drum:.60, icon:'bass'},
  // Keys
  {id:28, cat:'keys',  name:'Rhodes',         wave:1, harmonics:.60, attack:.006, decay:2.20, sustain:.55, release:.30, vibrato:5,   vRate:5.5, detune:5,  drum:.55, icon:'keys'},
  {id:29, cat:'keys',  name:'Wurli',          wave:0, harmonics:.40, attack:.008, decay:2.50, sustain:.50, release:.30, vibrato:4,   vRate:5.5, detune:4,  drum:.55, icon:'keys'},
  {id:30, cat:'keys',  name:'Clav',           wave:3, harmonics:.80, attack:.004, decay:1.50, sustain:.35, release:.18, vibrato:6,   vRate:6.0, detune:6,  drum:.55, icon:'keys'},
  {id:31, cat:'keys',  name:'Organ',          wave:1, harmonics:.90, attack:.020, decay:3.00, sustain:.85, release:.30, vibrato:3,   vRate:5.5, detune:3,  drum:.55, icon:'keys'},
];

export const DEFAULT_PRESET=0;
export const presetById=id=>PRESETS.find(p=>p.id===Number(id))||PRESETS[0];
