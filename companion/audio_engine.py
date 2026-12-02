"""Local, heuristic audio analysis. No cloud upload or trained separation model."""
import io
import math
import shutil
import struct
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import minimum_filter1d

SR = 22050
NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']


def load_audio(path, start=0, duration=30):
    start = max(0, min(float(start), 7200))
    duration = max(4, min(float(duration), 60))
    try:
        with sf.SoundFile(str(path)) as f:
            rate = f.samplerate
            total = len(f) / rate
            f.seek(min(len(f), int(start * rate)))
            x = f.read(int(duration * rate), dtype='float32', always_2d=True).mean(axis=1)
        if rate != SR:
            g = math.gcd(rate, SR)
            x = signal.resample_poly(x, SR // g, rate // g)
    except Exception:
        exe = shutil.which('ffmpeg')
        if not exe:
            try:
                import imageio_ffmpeg
                exe = imageio_ffmpeg.get_ffmpeg_exe()
            except Exception:
                raise ValueError('Cannot decode this file. Install requirements, or convert it to WAV first.')
        cmd = [exe, '-v','error','-ss',str(start),'-i',str(path),'-t',str(duration),'-ac','1','-ar',str(SR),'-f','f32le','pipe:1']
        p = subprocess.run(cmd, capture_output=True, timeout=90)
        if p.returncode:
            raise ValueError('Audio decoding failed. Try a WAV, FLAC, MP3, or M4A file.')
        x = np.frombuffer(p.stdout, dtype='<f4').copy()
        total = None
    if len(x) < SR:
        raise ValueError('Choose a section with at least one second of audible audio.')
    x = np.nan_to_num(x)
    if np.max(np.abs(x)) < 0.0001:
        raise ValueError('This section is silent. Choose another section.')
    x /= max(1.0, float(np.max(np.abs(x))))
    return x, total


def analyze(path, start=0, duration=30, bpm_override=0):
    x, total = load_audio(path, start, duration)
    hop, nfft = 512, 4096
    freq, times, z = signal.stft(x, SR, nperseg=nfft, noverlap=nfft-hop, boundary='zeros')
    mag = np.abs(z)
    flux = np.maximum(0, np.diff(np.log1p(mag * 100), axis=1)).sum(axis=0)
    flux = np.r_[0, flux]
    flux /= max(float(np.max(flux)), 1e-9)
    env = np.maximum(0, flux - signal.medfilt(flux, 9))
    ac = signal.correlate(env, env, mode='full', method='fft')[len(env)-1:]
    lo, hi = int(60 * SR / hop / 180), int(60 * SR / hop / 65)
    lags = np.arange(lo, min(hi + 1, len(ac)))
    if not len(lags):
        raise ValueError('Section too short to estimate tempo.')
    lag = int(lags[np.argmax(ac[lags])])
    bpm = round(60 * SR / hop / lag, 1)
    tempo_conf = float(np.clip(ac[lag] / max(ac[0], 1e-9), 0, 1))
    if 40 <= float(bpm_override) <= 240:
        bpm = float(bpm_override)
    beat = 60 / bpm
    peaks, _ = signal.find_peaks(env, height=max(0.08, float(np.percentile(env, 70))), distance=max(1,int(.09 * SR / hop)), prominence=.04)
    # Align the grid to a strong onset; it may not be the true musical downbeat.
    early = [int(p) for p in peaks if times[p] < min(2, beat*4)]
    offset = float(times[max(early, key=lambda p: env[p])]) if early else 0.0
    offset = offset % beat

    chroma = np.zeros((12, mag.shape[1]))
    valid = np.where((freq >= 65) & (freq < 2200))[0]
    midi = np.rint(69 + 12*np.log2(freq[valid]/440)).astype(int)
    for pc in range(12):
        bins = valid[midi % 12 == pc]
        chroma[pc] = np.sqrt(mag[bins]).sum(axis=0)
    chroma = np.maximum(0, chroma - np.percentile(chroma, 20, axis=0))
    mean_chroma = chroma.mean(axis=1)
    major = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88])
    minor = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
    key_scores = []
    for mode, template in [('major',major),('minor',minor)]:
        for root in range(12):
            score = np.corrcoef(mean_chroma, np.roll(template, root))[0,1]
            key_scores.append((float(np.nan_to_num(score)), root, mode))
    key_scores.sort(reverse=True)
    key = key_scores[0]
    templates = []
    for root in range(12):
        for mode, third in [('major',4),('minor',3)]:
            v = np.zeros(12); v[[root,(root+third)%12,(root+7)%12]] = [1,.85,.8]
            templates.append((root, mode, v / np.linalg.norm(v)))
    chords = []
    t = 0.0
    while t < len(x)/SR:
        end = min(t + beat*2, len(x)/SR)
        mask = (times >= t) & (times < end)
        v = chroma[:, mask].mean(axis=1) if mask.any() else np.zeros(12)
        v /= max(float(np.linalg.norm(v)), 1e-9)
        scores = sorted([(float(v @ temp),root,mode) for root,mode,temp in templates], reverse=True)
        score, root, mode = scores[0]
        chords.append({'start':round(t,3),'end':round(end,3),'name':NAMES[root]+('m' if mode=='minor' else ''),'root':root,'minor':mode=='minor','confidence':round(float(np.clip((score-scores[1][0])*5,0,1)),2)})
        t = end

    # Autocorrelation fundamental track: suitable for isolated melody, NOT polyphonic transcription.
    melody = []
    frame, pitch_hop = 2048, 512
    sample_times, pitches, confidences = [], [], []
    for pos in range(0, len(x)-frame, pitch_hop):
        a = x[pos:pos+frame].astype(float)
        a -= a.mean()
        rms = np.sqrt(np.mean(a*a))
        if rms < .007:
            pitch, conf = -1, 0
        else:
            a *= np.hanning(frame)
            corr = signal.correlate(a,a,mode='full',method='fft')[frame-1:]
            low, high = int(SR/1200), min(int(SR/75), frame-1)
            ps, _ = signal.find_peaks(corr[low:high])
            if len(ps):
                ls = ps+low
                best = int(ls[np.argmax(corr[ls])])
                conf = float(corr[best] / max(corr[0],1e-9))
                pitch = int(round(69+12*np.log2((SR/best)/440))) if conf>.45 else -1
            else:
                pitch, conf = -1, 0
        sample_times.append(pos/SR); pitches.append(pitch); confidences.append(conf)
    # Three-frame median to reduce isolated jumps.
    pitches = signal.medfilt(np.array(pitches),3) if len(pitches)>3 else np.array(pitches)
    prev=-1; st=0; vals=[]
    for i in range(len(pitches)+1):
        p = int(pitches[i]) if i < len(pitches) else -1
        if p != prev:
            end = i*pitch_hop/SR
            if prev>=0 and end-st>=.085:
                melody.append({'pitch':prev,'start':round(st,3),'end':round(end,3),'velocity':90,'confidence':round(float(np.mean(vals)),2)})
            prev=p; st=end; vals=[]
        if i<len(confidences): vals.append(confidences[i])

    # Transient band classification is intentionally labelled approximate.
    bars = []
    bar_count = max(1, min(48, int(np.ceil((len(x)/SR-offset)/(beat*4)))))
    for b in range(bar_count):
        bars.append({'kick':[0]*16,'snare':[0]*16,'hat':[0]*16})
    onsets=[]
    band_energy=np.array([np.sum(mag[(freq>=a)&(freq<b)]**2,axis=0) for a,b in [(35,180),(180,2500),(5000,10000)]])
    band_novelty=np.maximum(0,band_energy-minimum_filter1d(band_energy,size=9,axis=1))
    band_novelty/=np.maximum(np.percentile(band_novelty,98,axis=1,keepdims=True),1e-9)
    for p in peaks:
        seconds=float(times[p]); step=int(round((seconds-offset)/(beat/4)))
        if step<0 or step>=bar_count*16: continue
        # Remove local sustained energy before comparing independently normalized bands.
        # This reduces (but cannot eliminate) melodic bleed into drum labels.
        energies=band_novelty[:,p]
        label=['kick','snare','hat'][int(np.argmax(energies*[1,.85,1]))]
        strength=round(float(env[p]),2)
        bars[step//16][label][step%16]=max(bars[step//16][label][step%16],strength)
        onsets.append({'time':round(seconds,3),'kind':label,'strength':strength})
    bucket=max(1,int(len(x)/1100))
    waveform=[round(float(np.max(np.abs(x[i:i+bucket]))),4) for i in range(0,len(x),bucket)]
    return {'duration':round(len(x)/SR,3),'source_duration':total,'start':float(start),'bpm':bpm,'tempo_confidence':round(tempo_conf,2),'grid_offset':round(offset,3),'key':NAMES[key[1]]+' '+key[2],'key_alternatives':[NAMES[k[1]]+' '+k[2] for k in key_scores[1:3]],'chords':chords,'melody':melody,'drums':bars,'onsets':onsets,'waveform':waveform,'method':'Heuristic chroma chords, autocorrelation melody and band-energy transient classification. Not original MIDI, not source separation.'}


def vlq(n):
    n=max(0,int(n)); b=[n&127]; n>>=7
    while n: b.insert(0,(n&127)|128); n>>=7
    return bytes(b)


def make_midi(data, part='all'):
    bpm=float(data['bpm']); ticks=lambda t: max(0,round(float(t)*bpm/60*480))
    tracks=[]
    def track(events):
        events.sort(key=lambda e:(e[0],e[1][0]&0xf0==0x90))
        blob=b''; prev=0
        for t,msg in events: blob+=vlq(t-prev)+msg; prev=t
        blob+=b'\x00\xff\x2f\x00'
        return b'MTrk'+struct.pack('>I',len(blob))+blob
    tempo=round(60000000/bpm)
    tracks.append(track([(0,b'\xff\x51\x03'+tempo.to_bytes(3,'big'))]))
    if part in ('all','melody'):
        ev=[]
        for n in data['melody']:
            p=max(0,min(127,int(n['pitch'])))
            ev.extend([(ticks(n['start']),bytes([0x90,p,90])),(ticks(n['end']),bytes([0x80,p,0]))])
        tracks.append(track(ev))
    if part in ('all','chords'):
        ev=[]
        for c in data['chords']:
            for p in [48+c['root'],48+c['root']+(3 if c['minor'] else 4),55+c['root']]:
                ev.extend([(ticks(c['start']),bytes([0x91,p,80])),(ticks(c['end']),bytes([0x81,p,0]))])
        tracks.append(track(ev))
    if part in ('all','drums'):
        ev=[]; sixteenth=60/bpm/4
        for b,bar in enumerate(data['drums']):
            for name,pitch in [('kick',36),('snare',38),('hat',42)]:
                for s,vel in enumerate(bar[name]):
                    if vel:
                        t=data['grid_offset']+(b*16+s)*sixteenth
                        ev.extend([(ticks(t),bytes([0x99,pitch,max(30,min(127,round(vel*127)))])),(ticks(t+.06),bytes([0x89,pitch,0]))])
        tracks.append(track(ev))
    return b'MThd'+struct.pack('>IHHH',6,1,len(tracks),480)+b''.join(tracks)
