import {defaults,midiBytes,generate} from './music.mjs';
import {DEFAULT_PRESET,presetById} from './sounds.mjs';
export const isNative=!!globalThis.window?.__JUCE__?.backend;
const listeners=new Map();
function emit(event,data){listeners.get(event)?.forEach(cb=>cb(data))}
let nextId=1;const pending=new Map();
if(isNative)window.__JUCE__.backend.addEventListener('sparkResponse',msg=>{const p=pending.get(msg.id);if(p){clearTimeout(p.timer);pending.delete(msg.id);msg.ok?p.resolve(msg.result):p.reject(Error(String(msg.result)))}});
export function subscribe(event,cb){if(isNative){const token=window.__JUCE__.backend.addEventListener(event,cb);return()=>window.__JUCE__.backend.removeEventListener(token)}if(!listeners.has(event))listeners.set(event,new Set());listeners.get(event).add(cb);return()=>listeners.get(event).delete(cb)}
export function saveDownload(data,name,type='audio/midi'){const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}
let pattern={...defaults,notes:generate(defaults)},gain=.7,tone=.4,playing=false,interval=null,ctx=null,out=null,startTime=0,lastStep=-1,presetId=DEFAULT_PRESET;
try{const saved=JSON.parse(localStorage.getItem('spark-react-state'));if(saved){pattern={...defaults,...saved};presetId=saved.sound??DEFAULT_PRESET}}catch{}
function init(){if(!ctx){ctx=new AudioContext();out=ctx.createGain();out.gain.value=gain;out.connect(ctx.destination)}ctx.resume()}

// ---- preset-aware Web Audio synth (mirrors Source/SparkEngine.h) ----
function waveOsc(type,freq){
  const o=ctx.createOscillator();o.type=type;o.frequency.value=freq;return o;
}
function addHarmonic(freq,freq2,level){
  // A second oscillator detuned by a small interval for unison/chorus richness.
  const o=ctx.createOscillator();o.type='sine';o.frequency.value=freq2;
  const g=ctx.createGain();g.gain.value=level;o.connect(g);return {osc:o,gain:g};
}
function env(param,t,levels){
  // levels: {attack,decay,sustain,release} in seconds
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);
  const {attack,decay,sustain,release}=levels;
  const peak=1;
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+Math.max(.0005,attack));
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,sustain),t+Math.max(.0005,attack)+Math.max(.0005,decay));
  g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.0005,attack)+Math.max(.0005,decay)+Math.max(.0005,release));
  return g;
}
function sound(pitch,duration=.35,velocity=.8,lane=0){
  init();
  const p=presetById(presetId),t=ctx.currentTime+.005;
  if(lane===3){
    // percussion: pitch-based kick/snare/hat
    const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,velocity*.5),t+.003);
    const bright=Math.max(0,Math.min(1.8,p.drum*(.4+tone)));
    if(pitch===36){ // kick
      const o=waveOsc('sine',45+100*Math.exp(0));o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);
      o.connect(g);g.gain.exponentialRampToValueAtTime(.0001,t+.35*(.6+bright*.4));o.start(t);o.stop(t+.5);o.onended=()=>g.disconnect();
    } else if(pitch===38){ // snare
      const bufferSize=ctx.sampleRate*.2,buf=ctx.createBuffer(1,bufferSize,ctx.sampleRate),d=buf.getChannelData(0);
      for(let i=0;i<bufferSize;i++)d[i]=Math.random()*2-1;const n=ctx.createBufferSource();n.buffer=buf;
      const nf=ctx.createBiquadFilter();nf.type='highpass';nf.frequency.value=800+bright*1200;
      n.connect(nf);nf.connect(g);g.gain.exponentialRampToValueAtTime(.0001,t+.3*(.6+bright*.4));n.start(t);n.stop(t+.35);n.onended=()=>g.disconnect();
      const o=waveOsc('triangle',180);o.connect(g);g.gain;o.start(t);o.stop(t+.2);
    } else { // hat
      const bufferSize=ctx.sampleRate*.05,buf=ctx.createBuffer(1,bufferSize,ctx.sampleRate),d=buf.getChannelData(0);
      for(let i=0;i<bufferSize;i++)d[i]=Math.random()*2-1;const n=ctx.createBufferSource();n.buffer=buf;
      const nf=ctx.createBiquadFilter();nf.type='highpass';nf.frequency.value=6000+bright*3000;
      n.connect(nf);nf.connect(g);g.gain.exponentialRampToValueAtTime(.0001,t+.08*(.4+bright*.6));n.start(t);n.stop(t+.1);n.onended=()=>g.disconnect();
    }
    g.connect(out);return;
  }
  const freq=440*2**((pitch-69)/12);
  const bright=Math.max(0,Math.min(1.6,p.harmonics*(.25+.75*Math.min(1,Math.max(0,tone)))));
  const g=env(p,t,{attack:p.attack,decay:p.decay,sustain:p.sustain,release:p.release});
  g.gain.value*=velocity*.4;
  g.connect(out);
  // vibrato
  let baseFreq=freq;
  if(p.vibrato){
    const lfo=ctx.createOscillator();lfo.type='sine';lfo.frequency.value=p.vRate;
    const lg=ctx.createGain();lg.gain.value=p.vibrato/100; // depth in semitone-ish fraction
    lfo.connect(lg);lg.connect(g.gain);lfo.start(t);lfo.stop(t+duration+.1);
  }
  const typeMap=['sine','triangle','sawtooth','square','square'];
  const o=waveOsc(typeMap[p.wave]||'sine',freq);
  o.connect(g);o.start(t);o.stop(t+duration+.2);
  // harmonics via extra oscillators
  let stops=[o];
  if(p.wave===2||p.wave===3){ // saw/square: add octave/third
    const h2=addHarmonic(freq*2,freq*2,bright*.33);o.connect(g);h2.osc.connect(h2.gain);h2.gain.connect(g);h2.osc.start(t);h2.osc.stop(t+duration+.2);stops.push(h2.osc);
    if(p.wave===3){const h3=addHarmonic(freq*3,freq*3,bright*.2);h3.osc.connect(h3.gain);h3.gain.connect(g);h3.osc.start(t);h3.osc.stop(t+duration+.2);stops.push(h3.osc)}
  }
  if(p.detune>0){
    const det=freq*2**(p.detune/1200);
    const d=waveOsc(typeMap[p.wave]||'sine',det);const dg=ctx.createGain();dg.gain.value=.5;d.connect(dg);dg.connect(g);d.start(t);d.stop(t+duration+.2);stops.push(d);
  }
  o.onended=()=>{try{stops.forEach(s=>s.disconnect&&s.disconnect())}catch{}try{g.disconnect()}catch{}};
}
function transport(){const step=playing?Math.floor((performance.now()-startTime)/1000*pattern.bpm/60*4)%64:-1;if(playing&&step!==lastStep){pattern.notes.filter(n=>n.start===step).forEach(n=>sound(n.pitch,n.lane===3?.09:n.length*60/pattern.bpm/4,n.velocity,n.lane));lastStep=step}emit('sparkTransport',{step,peak:playing?.16:0,hostBpm:pattern.bpm,hostPlaying:false,preview:playing,gain,tone})}
export async function request(method,payload={}){
 if(isNative)return new Promise((resolve,reject)=>{const id=nextId++,timer=setTimeout(()=>{pending.delete(id);reject(Error('Native bridge timed out. Reopen the editor and try again.'))},method==='exportMidi'?180000:6000);pending.set(id,{resolve,reject,timer});window.__JUCE__.backend.emitEvent('sparkRequest',{id,method,payload})});
 switch(method){case'getState':return{pattern,gain,tone,sound:presetId,engine:'Browser design preview'};case'setPattern':pattern=payload;try{localStorage.setItem('spark-react-state',JSON.stringify(pattern))}catch{}return true;case'setSound':presetId=payload.id;pattern.sound=payload.id;try{localStorage.setItem('spark-react-state',JSON.stringify(pattern))}catch{}return true;case'setParameter':if(payload.name==='gain'){gain=payload.value;if(out)out.gain.value=gain}else tone=payload.value;return true;case'preview':init();playing=payload.on;if(playing){startTime=performance.now();lastStep=-1;clearInterval(interval);interval=setInterval(transport,20);transport()}else{clearInterval(interval);transport()}return true;case'panic':playing=false;clearInterval(interval);transport();if(out){out.gain.setTargetAtTime(0,ctx.currentTime,.01);setTimeout(()=>{if(out)out.gain.value=gain},250)}return true;case'audition':sound(payload.pitch);return true;case'exportMidi':saveDownload(midiBytes(pattern),'SPARK.mid');return'Browser download started';case'openCompanion':window.open('/companion/sample-lab.html','_blank','noopener,noreferrer');return true;default:throw Error('Unknown command')}
}
