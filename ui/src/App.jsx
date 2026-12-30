import React,{useEffect,useRef,useState} from 'react';
import {keys,defaults,progressions,chordsFor,generate,pitchName} from './music.mjs';
import {isNative,request,subscribe,saveDownload} from './bridge.mjs';
import {CATEGORIES,PRESETS,DEFAULT_PRESET,presetById} from './sounds.mjs';

const laneNames=['Melody','808 bass','Chords','Drums'];
const laneColors=['#ffb454','#4fd8c4','#b79cff','#7db4ff'];

const ICONS={
  wave:{d:['M3.5 10v4M8 7v10M12.5 4v16M17 7v10M21.5 10v4']},
  grid:{d:['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z']},
  folder:{d:['M3 6.5A1.5 1.5 0 0 1 4.5 5h5l2 2.5h8A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z']},
  code:{d:['m8 7-5 5 5 5m8-10 5 5-5 5']},
  download:{d:['M12 3v11m0 0 4.5-4.5M12 14 7.5 9.5M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17']},
  upload:{d:['M12 14V3m0 0L7.5 7.5M12 3l4.5 4.5M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17']},
  dice:{d:['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z','M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01']},
  play:{fill:true,d:['M8 5.5v13l11-6.5z']},
  pause:{fill:true,d:['M7 5h3.5v14H7zM13.5 5H17v14h-3.5z']},
  stop:{fill:true,d:['M7 7h10v10H7z']},
  shuffle:{d:['M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5']},
  plus:{d:['M12 5v14M5 12h14']},
  minus:{d:['M5 12h14']},
  external:{d:['M14 4h6v6M20 4 10 14M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6']},
  check:{d:['M4 12.5 9.5 18 20 6.5']},
  spark:{fill:true,d:['M12 2.5 13.9 10.1 21.5 12 13.9 13.9 12 21.5 10.1 13.9 2.5 12 10.1 10.1z']},
  save:{d:['M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z','M8 3v5h8V3M8 21v-7h8v7']},
  search:{d:['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3']},
  activity:{d:['M3 12h4l3 8 4-16 3 8h4']},
  bank:{d:['M4 4h16v5H4zM6 9v11h12V9M9 13h6M10 16h4']},
  guitar:{d:['M15 3.5 18 7M14.5 5.5 21 12c-2 2-3 5-3 5l3 3-7 7-3-3s-3-1-5-3M12 8.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z']},
  piano:{d:['M3 5h18v14H3zM7 5v14M11 5v14M15 5v14M19 5v14M3 9h18']},
  flute:{d:['M9 3v9a6 6 0 0 0 12 0V7M7 3h2M18 3h2M9 18v3M15 18v3']},
  voice:{d:['M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4']},
  synth:{d:['M3 7h18v10H3zM7 10v4M11 10v4M15 10v4M19 10v4M7 18h10']},
  pad:{d:['M6 4h12v12H6zM6 16h12v4H6zM9 8h6v4H9z']},
  bass:{d:['M9 3l3 4-3 4-3-4zM9 7v13M5 11l-2 1M5 15l-2 1M13 11l2 1M13 15l2 1']},
  keys:{d:['M3 8h18v8H3zM7 8v8M11 8v8M15 8v8M19 8v8']},
};
function Glyph({name='wave',size=18}){
  const icon=ICONS[name]||ICONS.wave;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={icon.fill?'currentColor':'none'} stroke={icon.fill?'none':'currentColor'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon.d.map((d,i)=><path key={i} d={d}/>)}</svg>;
}

function Knob({label,value,onChange,defaultValue=.5,size=64}){
  const drag=useRef(null);
  const r=size/2,rad=r-8,start=-135,sweep=270;
  const pt=a=>[r+rad*Math.sin(a*Math.PI/180),r-rad*Math.cos(a*Math.PI/180)];
  const [x1,y1]=pt(start),[x2,y2]=pt(start+sweep*value),[x3,y3]=pt(start+sweep);
  const [px,py]=pt(start+sweep*value);
  const large=sweep*value>180?1:0;
  function down(e){e.preventDefault();drag.current={y:e.clientY,v:value};e.currentTarget.setPointerCapture(e.pointerId)}
  function move(e){const d=drag.current;if(!d)return;onChange(Math.min(1,Math.max(0,d.v+(d.y-e.clientY)/160)))}
  function up(){drag.current=null}
  return <div className="knob-wrap">
    <div className="knob" role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value*100)} tabIndex={0} style={{width:size,height:size}}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onDoubleClick={()=>onChange(defaultValue)}
      onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowRight')onChange(Math.min(1,value+.02));else if(e.key==='ArrowDown'||e.key==='ArrowLeft')onChange(Math.max(0,value-.02))}}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <path d={`M ${x1} ${y1} A ${rad} ${rad} 0 1 1 ${x3} ${y3}`} className="knob-track"/>
        {value>0&&<path d={`M ${x1} ${y1} A ${rad} ${rad} 0 ${large} 1 ${x2} ${y2}`} className="knob-arc"/>}
        <circle cx={r} cy={r} r={rad-10} className="knob-face"/>
        <line x1={r} y1={r} x2={r+(rad-16)*Math.sin((start+sweep*value)*Math.PI/180)} y2={r-(rad-16)*Math.cos((start+sweep*value)*Math.PI/180)} className="knob-pointer"/>
        <circle cx={px} cy={py} r="2.4" className="knob-dot"/>
      </svg>
    </div>
    <div className="knob-label"><span>{label}</span><b>{Math.round(value*100)}%</b></div>
  </div>;
}

function Meter({peak}){
  const segs=26,lit=Math.round(Math.min(1,Math.max(0,peak||0))*segs);
  return <div className="meter" aria-label="Output level" title="Output level">{Array.from({length:segs},(_,i)=><i key={i} style={{height:(30+70*(i/(segs-1)))+'%'}} className={i<lit?(i>segs*.85?'hot':i>segs*.68?'warm':'ok'):''}/>)}</div>;
}

function SoundBank({sound,onPick,onAudition}){
  const [filter,setFilter]=useState('all');
  const showCats=filter==='all'||filter==='search'?CATEGORIES:CATEGORIES.filter(c=>c.id===filter);
  return <div className="sound-bank">
    <div className="bank-toolbar">
      <div className="bank-search">
        <Glyph name="search" size={16}/>
        <input type="text" placeholder="Search sounds…" onChange={e=>setFilter(e.target.value?'search':'all')}/>
      </div>
      <div className="bank-cats">
        <button className={'chip '+(filter==='all'?'active':'')} onClick={()=>setFilter('all')}>All</button>
        {CATEGORIES.map(c=><button key={c.id} className={'chip '+(filter===c.id?'active':'')} onClick={()=>setFilter(c.id)}>{c.label}</button>)}
      </div>
    </div>
    {showCats.map(cat=>{
      const items=PRESETS.filter(p=>p.cat===cat.id);
      return <section className="bank-group" key={cat.id}>
        <div className="bank-group-head"><i className={'cat-icon cat-'+cat.id}/><span>{cat.label}</span><b>{items.length} sounds</b></div>
        <div className="bank-grid">
          {items.map(p=>{
            const active=p.id===sound;
            const wave=p.wave===0?'Sine':p.wave===1?'Triangle':p.wave===2?'Saw':p.wave===3?'Square':'Pulse';
            return <button key={p.id} className={'sound-card '+(active?'active':'')} onClick={()=>onPick(p)}>
              <span className="sound-card-top"><Glyph name={p.icon} size={20}/>{p.name}</span>
              <span className="sound-card-meta">{wave} · {p.detune?p.detune+' detune':'no detune'}</span>
              <span className="sound-card-actions">
                <span className="sound-pick" onClick={e=>{e.stopPropagation();onPick(p)}}>{active?'Selected':'Select'}</span>
                <span className="sound-audit" onClick={e=>{e.stopPropagation();onAudition(p)}}><Glyph name="play" size={12}/>Try</span>
              </span>
            </button>;
          })}
        </div>
      </section>;
    })}
    {filter==='search'&&<div className="bank-group"><div className="bank-group-head"><i className="cat-icon cat-search"/><span>All sounds</span><b>{PRESETS.length} sounds</b></div><div className="bank-grid">{PRESETS.map(p=>{const active=p.id===sound;const wave=p.wave===0?'Sine':p.wave===1?'Triangle':p.wave===2?'Saw':p.wave===3?'Square':'Pulse';return <button key={p.id} className={'sound-card '+(active?'active':'')} onClick={()=>onPick(p)}><span className="sound-card-top"><Glyph name={p.icon} size={20}/>{p.name}</span><span className="sound-card-meta">{wave} · {p.detune?p.detune+' detune':'no detune'}</span><span className="sound-card-actions"><span className="sound-pick" onClick={e=>{e.stopPropagation();onPick(p)}}>{active?'Selected':'Select'}</span><span className="sound-audit" onClick={e=>{e.stopPropagation();onAudition(p)}}><Glyph name="play" size={12}/>Try</span></span></button>})}</div></div>}
  </div>;
}

function PianoRoll({spec,lane,step,onChange,onAudition}){
 const current=spec.notes.filter(n=>n.lane===lane),pitches=current.map(n=>n.pitch);let high=lane===3?43:(pitches.length?Math.max(...pitches)+2:76),low=lane===3?35:(pitches.length?Math.min(...pitches)-2:58);high=Math.min(127,high);low=Math.max(0,low);const row=Math.max(10,Math.min(17,Math.floor(235/(high-low+1)))),sw=18,label=46,width=64*sw,height=(high-low+1)*row;
 const startDrag=useRef(null);
 function add(e){if(e.button!==0)return;const box=e.currentTarget.getBoundingClientRect(),x=e.clientX-box.left-label,y=e.clientY-box.top;if(x<0)return;const start=Math.max(0,Math.min(63,Math.floor(x/sw))),pitch=Math.max(low,Math.min(high,high-Math.floor(y/row)));if(spec.notes.length>=256)return;onChange([...spec.notes,{pitch,start,length:Math.min(2,64-start),lane,velocity:.8}]);onAudition(pitch)}
 function down(e,n,index){if(e.button!==0)return;e.stopPropagation();e.preventDefault();const rect=e.currentTarget.getBoundingClientRect();const resize=e.clientX>rect.right-7;startDrag.current={x:e.clientX,y:e.clientY,n,index,resize,notes:spec.notes};e.currentTarget.setPointerCapture(e.pointerId)}
 function move(e){const d=startDrag.current;if(!d)return;const dx=Math.round((e.clientX-d.x)/sw),dy=Math.round((e.clientY-d.y)/row);let note={...d.n};if(d.resize)note.length=Math.max(1,Math.min(64-note.start,d.n.length+dx));else{note.start=Math.max(0,Math.min(64-note.length,d.n.start+dx));note.pitch=Math.max(0,Math.min(127,d.n.pitch-dy))}onChange(d.notes.map((n,i)=>i===d.index?note:n))}
 const currentBar=step>=0?Math.floor(step/16):-1;
 return <div className="piano-scroll"><div className="bar-ruler" style={{width:width+label}}>{[0,1,2,3].map(b=><span key={b} className={b===currentBar?'now':''}>{b+1}</span>)}</div><svg width={width+label} height={height} onPointerDown={add} role="img" aria-label={`${laneNames[lane]} piano roll. Click to add, drag notes to move; drag their right edge to resize; double-click to delete.`}>
 {Array.from({length:4},(_,b)=><rect key={'bar'+b} x={label+b*16*sw} width={16*sw} height={height} fill={b%2?'rgba(255,255,255,0.016)':'transparent'} pointerEvents="none"/>)}
 {Array.from({length:high-low+1},(_,i)=>{const p=high-i;const black=[1,3,6,8,10].includes(p%12);return <g key={p}><rect width={width+label} height={row} y={i*row} fill={black?'#0f1318':'#151b20'} pointerEvents="none"/><line x1="0" x2={width+label} y1={i*row+row} y2={i*row+row} stroke="rgba(255,255,255,0.045)" pointerEvents="none"/><text x="10" y={i*row+row/2+3} className="pitch-label">{pitchName(p)}</text></g>})}
 {Array.from({length:65},(_,s)=><line key={s} x1={label+s*sw} x2={label+s*sw} y1="0" y2={height} className={s%16===0?'grid bar':s%4===0?'grid beat':'grid step'} pointerEvents="none"/>)}
 {spec.notes.map((n,i)=>n.lane===lane&&<g key={i}><rect tabIndex="0" role="button" aria-label={`${pitchName(n.pitch)} step ${n.start+1}, length ${n.length}. Delete key removes.`} className={'note lane-'+lane} x={label+n.start*sw+1} y={(high-n.pitch)*row+2} width={Math.max(4,n.length*sw-3)} height={row-4} rx="3" fill={laneColors[lane]} fillOpacity={0.42+n.velocity*0.58} stroke={laneColors[lane]} onPointerDown={e=>down(e,n,i)} onPointerMove={move} onPointerUp={()=>{startDrag.current=null}} onPointerCancel={()=>{startDrag.current=null}} onDoubleClick={e=>{e.stopPropagation();onChange(spec.notes.filter((_,j)=>j!==i))}} onKeyDown={e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();onChange(spec.notes.filter((_,j)=>j!==i))}if(e.key==='Enter')onAudition(n.pitch)}}><title>{pitchName(n.pitch)} · step {n.start+1} · length {n.length}</title></rect><rect x={label+n.start*sw+1} y={(high-n.pitch)*row+2} width={Math.max(4,n.length*sw-3)} height="1.6" rx="1" fill="rgba(255,255,255,0.38)" pointerEvents="none"/></g>)}
 {step>=0&&<g pointerEvents="none"><line x1={label+step*sw} x2={label+step*sw} y1="0" y2={height} className="playhead-glow"/><line x1={label+step*sw} x2={label+step*sw} y1="0" y2={height} className="playhead"/></g>}
 </svg></div>
}
export default function App(){
 const [spec,setSpec]=useState({...defaults,notes:generate(defaults)}),[ready,setReady]=useState(false),[page,setPage]=useState('studio'),[lane,setLane]=useState(0),[gain,setGain]=useState(.7),[tone,setTone]=useState(.4),[sound,setSound]=useState(DEFAULT_PRESET),[transport,setTransport]=useState({step:-1,preview:false,hostPlaying:false,hostBpm:140,peak:0}),[message,setMessage]=useState('Ready for your next idea.'),[error,setError]=useState(false);
 const toastTimer=useRef(null),fileRef=useRef(null);
 function tell(text,bad=false){setMessage(text);setError(bad);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>{setMessage('Ready for your next idea.');setError(false)},6500)}
 function call(method,payload={}){return request(method,payload).catch(e=>{tell(e.message,true);throw e})}
 useEffect(()=>{let active=true;request('getState').then(s=>{if(!active)return;const incoming=s.pattern;if(incoming?.version===1&&Array.isArray(incoming.notes))setSpec({...defaults,...incoming});setGain(s.gain??.7);setTone(s.tone??.4);if(s.sound!=null)setSound(s.sound);setReady(true)}).catch(e=>tell(e.message,true));const off=subscribe('sparkTransport',t=>{setTransport(t);setGain(t.gain);setTone(t.tone)});const restore=subscribe('sparkRestore',s=>{if(s.pattern?.notes)setSpec({...defaults,...s.pattern});if(s.sound!=null)setSound(s.sound);setGain(s.gain);setTone(s.tone)});return()=>{active=false;off();restore();clearTimeout(toastTimer.current)}},[]);
 useEffect(()=>{if(!ready)return;const id=setTimeout(()=>request('setPattern',spec).catch(e=>tell(e.message,true)),75);return()=>clearTimeout(id)},[spec,ready]);
 const update=(name,value)=>setSpec(s=>({...s,[name]:value}));
 const chords=chordsFor(spec),progression=progressions[spec.progression]||progressions.dark;
 const regenerate=(next=spec)=>{setSpec({...next,notes:generate(next)});tell('New four-bar pattern generated. Edit any note below.');};
 async function exportMidi(){try{await request('setPattern',spec);const result=await request('exportMidi');tell(String(result))}catch(e){tell(e.message,true)}}
 function parameter(name,v){if(name==='gain')setGain(v);else setTone(v);call('setParameter',{name,value:v}).catch(()=>{})}
 const preview=()=>{call('preview',{on:!transport.preview}).catch(()=>{});if(!isNative)setTransport(t=>({...t,preview:!t.preview}))};
 function importPattern(e){const file=e.target.files?.[0];if(!file)return;if(file.size>100000)return tell('Pattern file is too large.',true);file.text().then(t=>{const p=JSON.parse(t);if(p.version!==1||!Array.isArray(p.notes)||p.notes.length>256||!Object.keys(progressions).includes(p.progression)||!Number.isInteger(p.key)||p.key<0||p.key>11||!Number.isFinite(p.bpm)||p.bpm<40||p.bpm>240||p.notes.some(n=>![n.pitch,n.start,n.length,n.lane].every(Number.isInteger)||n.pitch<0||n.pitch>127||n.start<0||n.start>63||n.length<1||n.start+n.length>64||n.lane<0||n.lane>3||!Number.isFinite(n.velocity)||n.velocity<0||n.velocity>1))throw Error('Invalid SPARK pattern JSON.');setSpec({...defaults,...p});tell('Pattern loaded.');}).catch(e=>tell(e.message,true));e.target.value=''}
 const bumpTempo=d=>update('bpm',Math.max(40,Math.min(240,spec.bpm+d)));
 const pickSound=p=>{setSound(p.id);call('setSound',{id:p.id}).then(()=>tell(`${p.name} loaded.`)).catch(()=>{tell(p.name+' loaded.')})};
 const auditionSound=p=>call('audition',{pitch:60}).then(()=>{}).catch(()=>{}).then(()=>setTimeout(()=>call('audition',{pitch:67}).catch(()=>{}),140)).then(()=>setTimeout(()=>call('audition',{pitch:72}).catch(()=>{}),280));
 return <div className="app"><aside className="sidebar"><div className="brand"><div className="brand-icon"><Glyph name="wave" size={22}/></div><div>SPARK<small>ONE SOUND. ENDLESS IDEAS.</small></div></div><div className="side-label">WORKSPACE</div>{[['studio','grid','Beat studio'],['sounds','bank','Sound bank'],['samples','folder','Sample lab'],['build','code','Build & install']].map(([id,icon,title])=><button key={id} className={'nav-item '+(page===id?'active':'')} onClick={()=>setPage(id)}><Glyph name={icon} size={17}/>{title}{page===id&&<span className="nav-dot"/>}</button>)}<div className="sidebar-bottom"><div className="version">SPARK <b>v0.4.0</b></div><p>Ideas in React.<br/>Sound in the native engine.</p><div className={'engine-indicator '+(isNative?'native':'')}><i/>{isNative?'JUCE bridge connected':'Browser design preview'}</div></div></aside>
 <div className="workspace"><header><div className="breadcrumb">INSTRUMENTS <span>/</span> <strong>{page==='studio'?'BEAT STUDIO':page==='sounds'?'SOUND BANK':page==='samples'?'SAMPLE LAB':'BUILD GUIDE'}</strong></div><div className="top-status"><span className="green-dot"/>{isNative?'NATIVE PLUGIN':'UI PREVIEW'}<span className="separator"/>WINDOWS · VST3</div></header>
 <main>{page==='studio'?<><div className="heading"><div><div className="overline">SAMPLING · PROGRESSIONS · ANALYSIS · RHYTHM · KITS</div><h1>Your next idea starts here<span>.</span></h1><p>Four bars. A little instinct. Something worth finishing.</p></div><button className="export-button" disabled={!ready} onClick={exportMidi}><Glyph name="download" size={15}/>Export MIDI</button></div>
 <div className="transport"><button className={'play-button '+(transport.preview?'playing':'')} disabled={!ready} onClick={preview}>{transport.preview?<Glyph name="pause" size={15}/>:<Glyph name="play" size={15}/>} {transport.preview?'Stop preview':'Preview loop'}</button><button className="stop-button" title="Stop preview and release all notes" onClick={()=>call('panic').catch(()=>{})}><Glyph name="stop" size={12}/></button><div className="transport-divider"/><div className="tempo"><button className="stepper" aria-label="Decrease tempo" onClick={()=>bumpTempo(-1)}><Glyph name="minus" size={11}/></button><label className="tempo-value"><input aria-label="Pattern BPM" type="number" min="40" max="240" value={spec.bpm} onChange={e=>update('bpm',Math.max(40,Math.min(240,+e.target.value||140)))}/><span>BPM</span></label><button className="stepper" aria-label="Increase tempo" onClick={()=>bumpTempo(1)}><Glyph name="plus" size={11}/></button></div><label className="switch"><input type="checkbox" checked={spec.followHost} onChange={e=>update('followHost',e.target.checked)}/><span className="track"><span className="thumb"/></span>Follow FL transport</label><div className="host-readout">{isNative?`${transport.hostPlaying?'HOST PLAYING':'HOST STOPPED'} · ${Math.round(transport.hostBpm)} BPM`:'Browser audio only · no FL connection'}</div><Meter peak={transport.peak}/></div>
 <div className="studio-grid"><section className="generator card"><div className="card-label"><span>01</span> IDEA GENERATOR</div><label>PROGRESSION<select value={spec.progression} onChange={e=>{const next={...spec,progression:e.target.value};regenerate(next)}}>{Object.entries(progressions).map(([id,p])=><option key={id} value={id}>{p.name} · {p.roman}</option>)}</select></label><div className="two-fields"><label>ROOT KEY<select value={spec.key} onChange={e=>regenerate({...spec,key:+e.target.value})}>{keys.map((k,i)=><option key={k} value={i}>{k} minor</option>)}</select></label><label>OCTAVE<select value={spec.octave} onChange={e=>regenerate({...spec,octave:+e.target.value})}>{[3,4,5].map(o=><option key={o}>{o}</option>)}</select></label></div><div className="range-label"><label htmlFor="density">MELODY DENSITY</label><b>{spec.density}%</b></div><input id="density" type="range" min="10" max="100" value={spec.density} style={{'--fill':((spec.density-10)/90*100)+'%'}} onChange={e=>update('density',+e.target.value)}/><div className="density-labels"><span>LESS IS MORE</span><span>LET IT RUN</span></div><label className="seed">VARIATION SEED<input type="number" min="0" max="999999" value={spec.seed} onChange={e=>update('seed',Math.min(999999,Math.max(0,+e.target.value||0)))}/></label><button className="generate" disabled={!ready} onClick={()=>regenerate({...spec,seed:(+spec.seed+1)%1000000})}><Glyph name="dice" size={16}/>Generate all parts</button><button className="text-button" onClick={()=>regenerate(spec)}>Regenerate with this seed <Glyph name="external" size={10}/></button><div className="generator-tip"><Glyph name="spark" size={15}/><p>Change the seed to explore. Keep it to reproduce an idea. Chords, bass and drums follow together.</p></div></section>
 <div className="sequence"><div className="progression-heading"><span>{progression.name.toUpperCase()} <i> / {progression.roman}</i></span><small>CLICK A CHORD TO AUDITION</small></div><div className="chord-pads">{chords.map((c,i)=><button key={i} className={'chord-pad '+(transport.step>=i*16&&transport.step<(i+1)*16?'current':'')} onClick={()=>{c.intervals.forEach(n=>call('audition',{pitch:48+c.root+n}).catch(()=>{}))}}><span className="pad-bar">BAR 0{i+1}</span><strong>{c.name}</strong><small>{c.minor?'MINOR':'MAJOR'} TRIAD</small><span className="pad-notes">{c.intervals.map(n=>keys[(c.root+n)%12]).join(' · ')}</span></button>)}</div>
 <section className="roll-card card"><div className="roll-header"><div className="lane-tabs">{laneNames.map((title,i)=><button key={title} className={i===lane?'selected':''} onClick={()=>setLane(i)}><i className={'lane-dot dot-'+i}/>{title}</button>)}</div><span>4 BARS <i>·</i> 1/16</span></div><PianoRoll spec={spec} lane={lane} step={transport.step} onChange={notes=>update('notes',notes)} onAudition={pitch=>call('audition',{pitch}).catch(()=>{})}/><div className="roll-footer"><span><i className={'lane-dot dot-'+lane}/>{spec.notes.filter(n=>n.lane===lane).length} notes <b>·</b> {keys[spec.key]} minor context</span><span>CLICK TO ADD · DRAG TO MOVE · RIGHT EDGE TO RESIZE</span><button onClick={()=>{update('notes',spec.notes.filter(n=>n.lane!==lane));tell(laneNames[lane]+' cleared.')}}>Clear lane</button></div></section></div></div>
 <section className="sound-strip card"><div className="sound-title"><div className="sound-icon"><Glyph name="wave" size={24}/></div><div><span>THE SOUND</span><strong>{presetById(sound).name}</strong><small>{isNative?'Audio rendered by C++ in your host':'Web Audio stand-in for interface preview'}</small></div><button className="sound-edit" onClick={()=>setPage('sounds')}>Edit <Glyph name="external" size={11}/></button></div><Knob label="TONE" value={tone} defaultValue={.4} onChange={v=>parameter('tone',v)}/><Knob label="OUTPUT" value={gain} defaultValue={.7} onChange={v=>parameter('gain',v)}/><div className="pattern-tools"><button onClick={()=>saveDownload(JSON.stringify(spec,null,2),'SPARK.pattern.json','application/json')}><Glyph name="save" size={13}/>Save pattern</button><button onClick={()=>fileRef.current?.click()}><Glyph name="upload" size={13}/>Load pattern</button><input className="hidden" type="file" ref={fileRef} accept=".json" onChange={importPattern}/></div></section>
 </>:page==='sounds'?<><div className="heading"><div><div className="overline">THE SOUND BANK · 32 PRESETS · 8 CATEGORIES</div><h1>Explore the sounds<span>.</span></h1><p>Pick a preset to load it into the instrument. Try one to hear it, then head back to the beat studio to play.</p></div><div className="sound-current"><Glyph name="check" size={14}/>Now playing <b>{presetById(sound).name}</b></div></div>
 <SoundBank sound={sound} onPick={pickSound} onAudition={auditionSound}/>
 </>:page==='samples'?<><div className="heading"><div><div className="overline">THE COLLECTION / COMPANION TOOLS</div><h1>Find it. Flip it. Make it yours<span>.</span></h1><p>The existing sample tools are included, but are not embedded in the VST yet.</p></div></div><div className="feature-grid">{[['01','search','Discover packs','Search public Reddit posts, review creator terms and save supported direct links. Anonymous search may be blocked.'],['02','activity','Sample & analyze','Import permitted local audio. Estimate key, BPM, chord changes, melody and drum patterns.'],['03','download','Bring it into FL','Export approximate MIDI and mono 22.05 kHz WAV chops. No original-project recovery or YouTube URL ripping.']].map(([n,icon,t,d])=><section className="feature card" key={n}><span>{n}</span><div className="feature-icon"><Glyph name={icon} size={22}/></div><h2>{t}</h2><p>{d}</p></section>)}</div><section className="helper-card card"><div className="eyebrow">SEPARATE LOCAL HELPER · PYTHON REQUIRED</div><h2>Keep the first plugin build focused.</h2><p>Start <code>companion/START-WINDOWS.bat</code> first (run its setup once). This button opens the existing sample workspace in your default browser. It does not embed it inside FL Studio or send its notes into this plugin.</p><button className="generate" onClick={()=>call('openCompanion').then(()=>tell('Opened the companion. If unavailable, start its Python helper first.')).catch(()=>{})}>Open local sample helper <Glyph name="external" size={13}/></button><p className="subtle">Next phase: move these screens into React and connect local analysis through a restricted native bridge.</p></section></>:<><div className="heading"><div><div className="overline">FROM VS CODE TO FL STUDIO</div><h1>A real plugin needs a native build<span>.</span></h1><p>You are looking at {isNative?'the embedded React interface.':'the browser preview of the React interface.'} The VST3 is compiled separately.</p></div></div><section className="guide card"><h2>Windows build checklist</h2><ol><li><b>Install the tools</b><p>Node.js 22 LTS, Git, CMake 3.24+ and Visual Studio 2022 Build Tools with Desktop development with C++ and a Windows SDK. Install Edge WebView2 Evergreen Runtime (x64).</p></li><li><b>Open Spark.code-workspace in VS Code</b><p>Run the “Build Windows VST3” task, or run <code>powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1</code> from this project folder. Review scripts before running them.</p></li><li><b>Build, then scan in FL Studio</b><p>The output is <code>build/Spark_artefacts/Release/VST3/SPARK.vst3</code>. Add the containing VST3 folder to FL’s Plugin Manager search paths, then Find installed plugins. Do not select a DLL inside the bundle.</p></li><li><b>Test at low volume first</b><p>Open SPARK as an instrument, click Preview loop, then stop it and try Follow FL transport. Save/reopen your FL project and check pattern recall.</p></li></ol><div className="build-warning">Windows compilation, WebView2 embedding and FL Studio hosting must be tested on your Windows PC. A React preview is not evidence that the VST3 loads.</div></section></>}
 <footer><div className={'message '+(error?'error':'')} role="status"><i/>{message}</div><span>SPARK / REACT × JUCE <b>0.4.0</b></span></footer>
 </main></div></div>
}
