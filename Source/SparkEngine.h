#pragma once
#include <array>
#include <algorithm>
#include <cmath>
#include <cstdint>

// Framework-independent, fixed-capacity audio core. No heap operations or locks.
namespace spark {
constexpr int maxNotes = 256;
constexpr double pi = 3.14159265358979323846;
struct Note { int pitch=60, start=0, length=2, lane=0; float velocity=.8f; };
struct Pattern { std::array<Note,maxNotes> notes{}; int count=0; };
struct Voice { bool active=false, released=false; int pitch=0,lane=0,source=0,identity=-1,preset=0; double phase=0,phase2=0,age=0; float envelope=0,velocity=0; };

// A sound preset. The table below is mirrored in ui/src/sounds.mjs — keep the ids,
// wave values and parameters in sync so the native synth and the browser preview match.
struct Preset {
    int id=0;
    const char* name="Default";
    int wave=0;       // 0 sine, 1 triangle, 2 saw, 3 square, 4 pulse
    float harmonics=.5f;   // harmonic brightness, scaled further by the Tone control
    float attack=.005f, decay=1.5f, sustain=.5f, release=.2f; // seconds
    float vibrato=0.f, vRate=5.5f;  // vibrato depth (cents-ish) and rate Hz
    int detune=0;     // unison detune in cents; 0 = single oscillator
    float drum=.55f;  // percussion tone/brightness
};

enum PresetCategory { CatGuitars=0, CatPianos, CatFlutes, CatVoices, CatSynths, CatPads, CatBass, CatKeys, CatCount };
constexpr int kPresetCount = 32;

// 8 categories x 4 presets. Order matches ui/src/sounds.mjs exactly.
static const std::array<Preset,kPresetCount> kPresets = {{
    // Guitars
    {0,"Acoustic Gtr",2,.50f,.004f,.90f,.30f,.12f,0.f,5.5f,4,.50f},
    {1,"Clean Gtr",   1,.40f,.003f,.70f,.25f,.10f,0.f,5.5f,6,.50f},
    {2,"Electric Gtr",3,.70f,.004f,1.20f,.35f,.20f,3.f,5.0f,5,.60f},
    {3,"Resonant Gtr",2,.80f,.005f,1.00f,.40f,.25f,2.f,5.5f,8,.60f},
    // Pianos
    {4,"Grand Piano", 0,.40f,.004f,2.50f,.45f,.30f,0.f,5.5f,3,.55f},
    {5,"Electric Pno",1,.60f,.006f,2.00f,.50f,.25f,4.f,5.5f,5,.55f},
    {6,"Clavinet",    3,.80f,.003f,1.60f,.30f,.15f,5.f,6.0f,6,.55f},
    {7,"Pad Piano",   0,.30f,.120f,3.50f,.70f,.60f,2.f,5.0f,6,.55f},
    // Flutes
    {8,"Flute",       0,.20f,.080f,3.00f,.75f,.40f,12.f,5.5f,2,.45f},
    {9,"Piccolo",     0,.30f,.050f,2.50f,.70f,.35f,15.f,6.5f,3,.50f},
    {10,"Alto Flute", 0,.15f,.100f,3.50f,.80f,.50f,9.f,5.0f,2,.45f},
    {11,"Whistle",    0,.10f,.060f,2.80f,.70f,.40f,18.f,7.0f,1,.40f},
    // Voices
    {12,"Choir",      0,.35f,.150f,3.00f,.80f,.50f,6.f,5.2f,6,.50f},
    {13,"Warm Voice", 1,.50f,.100f,2.50f,.70f,.40f,8.f,5.5f,4,.50f},
    {14,"Bell Voice", 0,.50f,.010f,2.00f,.50f,.60f,4.f,6.0f,8,.50f},
    {15,"Whisper",    0,.20f,.200f,2.50f,.75f,.40f,10.f,6.0f,3,.45f},
    // Synths
    {16,"Analog Synth",2,.80f,.010f,2.50f,.70f,.30f,5.f,5.5f,10,.60f},
    {17,"FM Synth",    3,.90f,.005f,2.00f,.60f,.25f,3.f,6.0f,4,.60f},
    {18,"Wave Synth",  2,.70f,.020f,2.80f,.75f,.35f,4.f,5.0f,12,.60f},
    {19,"Lead Synth",  3,.85f,.008f,2.20f,.65f,.30f,7.f,5.5f,9,.60f},
    // Pads
    {20,"Warm Pad",    1,.50f,.400f,4.00f,.85f,.80f,3.f,4.5f,14,.50f},
    {21,"Space Pad",   0,.40f,.600f,5.00f,.90f,1.0f,5.f,4.0f,18,.45f},
    {22,"Shimmer Pad", 2,.60f,.500f,4.50f,.85f,.90f,6.f,5.0f,20,.50f},
    {23,"Dark Pad",    1,.40f,.350f,4.00f,.80f,.70f,2.f,4.5f,10,.45f},
    // Bass
    {24,"Sub Bass",    0,.10f,.005f,1.50f,.70f,.20f,0.f,5.5f,1,.50f},
    {25,"Analog Bass", 2,.60f,.004f,1.20f,.60f,.18f,2.f,5.0f,4,.55f},
    {26,"Reese Bass",  2,.80f,.006f,1.00f,.55f,.15f,1.5f,5.5f,14,.55f},
    {27,"808 Bass",    0,.20f,.002f,1.80f,.80f,.25f,0.f,5.5f,2,.60f},
    // Keys
    {28,"Rhodes",      1,.60f,.006f,2.20f,.55f,.30f,5.f,5.5f,5,.55f},
    {29,"Wurli",       0,.40f,.008f,2.50f,.50f,.30f,4.f,5.5f,4,.55f},
    {30,"Clav",        3,.80f,.004f,1.50f,.35f,.18f,6.f,6.0f,6,.55f},
    {31,"Organ",       1,.90f,.020f,3.00f,.85f,.30f,3.f,5.5f,3,.55f},
}};

static inline const Preset& presetFor(int id){
    if(id<0||id>=kPresetCount)return kPresets[0];
    return kPresets[(size_t)id];
}

// One-shot oscillator shape. `bright` scales the added harmonics so the Tone
// control can brighten or darken any preset without changing its character.
static inline double oscShape(int wave,double phase,float bright){
    switch(wave){
        case 1: { const double s=std::sin(phase); return s - bright*.11*std::sin(3*phase); }          // triangle
        case 2: { const double s=std::sin(phase); return s + bright*.33*std::sin(2*phase) + bright*.20*std::sin(3*phase) + bright*.14*std::sin(4*phase); } // saw
        case 3: { return std::sin(phase) + bright*.33*std::sin(3*phase) + bright*.20*std::sin(5*phase); } // square
        case 4: { const double s=std::sin(phase); return s + bright*.40*std::sin(2*phase) - bright*.20*std::sin(4*phase); } // pulse
        default: return std::sin(phase);                                                                // sine
    }
}

class Engine {
public:
    void prepare(double rate) { sampleRate=rate; reset(); }
    void reset() { for(auto& v:voices)v.active=false; previousStep=-1; wasPlaying=false; }
    void setPattern(const Pattern& p) { pattern=p; releaseGenerated(); previousStep=-1; }
    void releaseGenerated() { for(auto& v:voices)if(v.source==0)v.released=true; }
    void panic() { for(auto& v:voices)v.released=true; previousStep=-1; }

    void setPreset(int id){ presetId=std::clamp(id,0,kPresetCount-1); }
    int preset() const { return presetId; }

    void noteOn(int pitch,float velocity,int lane=0,int source=1,int identity=-1) {
        Voice* voice=nullptr;
        for(auto& v:voices)if(!v.active){voice=&v;break;}
        if(!voice) voice=&*std::max_element(voices.begin(),voices.end(),[](const auto& a,const auto& b){return a.age<b.age;});
        *voice=Voice{};voice->active=true;voice->pitch=std::clamp(pitch,0,127);voice->velocity=std::clamp(velocity,0.f,1.f);voice->lane=lane;voice->source=source;voice->identity=identity;voice->preset=presetId;
    }
    void noteOff(int pitch,int source=1) { for(auto& v:voices)if(v.pitch==pitch&&v.source==source)v.released=true; }
    void advance(int step,bool playing) {
        if(!playing){if(wasPlaying)releaseGenerated();previousStep=-1;wasPlaying=false;return;}
        step=((step%64)+64)%64;
        if(step!=previousStep){
            if(previousStep>=0 && step!=(previousStep+1)%64) releaseGenerated();
            for(int i=0;i<pattern.count;++i){const auto& n=pattern.notes[(size_t)i];if((n.start+n.length)%64==step)for(auto& v:voices)if(v.source==0&&v.identity==i)v.released=true;}
            for(int i=0;i<pattern.count;++i){const auto& n=pattern.notes[(size_t)i];if(n.start==step)noteOn(n.pitch,n.velocity,n.lane,0,i);}
            previousStep=step;
        }
        wasPlaying=true;
    }
    float render(float gain,float tone) {
        const Preset& p=presetFor(presetId);
        float sum=0;
        for(auto& v:voices){
            if(!v.active)continue;
            const auto dt=1.0/sampleRate;
            v.age+=dt;
            const auto freq=440.0*std::pow(2.0,(v.pitch-69)/12.0);
            double wave=0;
            if(v.lane==3){
                noiseState^=noiseState<<13;noiseState^=noiseState>>17;noiseState^=noiseState<<5;
                const double noise=double(noiseState)/2147483648.0-1.0;
                const double bright=std::clamp(p.drum*(.4f+tone),0.f,1.8f);
                if(v.pitch==36){v.phase+=2*pi*(45+100*std::exp(-v.age*40))*dt;wave=std::sin(v.phase)*std::exp(-v.age*20)*(.6f+bright*.4f);}
                else if(v.pitch==38){v.phase+=2*pi*180*dt;wave=(noise*.8+std::sin(v.phase)*.2)*std::exp(-v.age*32)*(.6f+bright*.4f);}
                else wave=noise*std::exp(-v.age*100)*.45f*(.4f+bright*.6f);
                v.envelope=1;
                if(v.age>.4)v.active=false;
            } else {
                // Harmonic brightness blends the preset character with the Tone knob.
                const float bright=std::clamp(p.harmonics*(.25f+.75f*std::clamp(tone,0.f,1.f)),0.f,1.6f);
                // Vibrato ramps in to avoid a click at note start.
                const double vib=p.vibrato*std::sin(2*pi*p.vRate*v.age)*(1-std::exp(-v.age*5));
                const double f=freq*(1+vib/1200.0);
                v.phase=std::fmod(v.phase+2*pi*f*dt,2*pi);
                if(p.detune>0) v.phase2=std::fmod(v.phase2+2*pi*freq*std::pow(2.0,(p.detune/1200.0))*dt,2*pi);
                wave=oscShape(p.wave,v.phase,bright);
                if(p.detune>0) wave+=oscShape(p.wave,v.phase2,bright)*.5;
                // ADSR envelope.
                if(v.released){
                    const float rel=std::max(.01f,p.release);
                    v.envelope*=float(std::exp(-dt/rel));
                } else {
                    const double atk=std::max(.0005,double(p.attack));
                    const double dec=std::max(.0005,double(p.decay));
                    const double a=v.age;
                    double env;
                    if(a<atk) env=a/atk;
                    else if(a<atk+dec) env=1.0-(1.0-p.sustain)*((a-atk)/dec);
                    else env=p.sustain;
                    v.envelope=float(std::clamp(env,0.,1.));
                }
                // UI audition notes end automatically; incoming MIDI notes wait for note-off.
                if(v.source==2&&v.age>.35)v.released=true;
                if(v.released&&v.envelope<.0001f)v.active=false;
            }
            sum+=float(wave)*v.envelope*v.velocity*.14f;
        }
        smoothedGain+=.002f*(std::clamp(gain,0.f,1.f)-smoothedGain);
        return std::tanh(sum)*smoothedGain;
    }
    int activeVoices() const { int n=0;for(const auto& v:voices)if(v.active)++n;return n; }
private:
    Pattern pattern{};
    std::array<Voice,48> voices{};
    double sampleRate=44100;
    float smoothedGain=.7f;
    uint32_t noiseState=0xabc123u;
    int previousStep=-1;
    bool wasPlaying=false;
    int presetId=0;
};
}
