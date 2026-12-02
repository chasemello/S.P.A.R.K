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
struct Voice { bool active=false, released=false; int pitch=0,lane=0,source=0,identity=-1; double phase=0,age=0; float envelope=0,velocity=0; };
class Engine {
public:
    void prepare(double rate) { sampleRate=rate; reset(); }
    void reset() { for(auto& v:voices)v.active=false; previousStep=-1; wasPlaying=false; }
    void setPattern(const Pattern& p) { pattern=p; releaseGenerated(); previousStep=-1; }
    void releaseGenerated() { for(auto& v:voices)if(v.source==0)v.released=true; }
    void panic() { for(auto& v:voices)v.released=true; previousStep=-1; }
    void noteOn(int pitch,float velocity,int lane=0,int source=1,int identity=-1) {
        Voice* voice=nullptr;
        for(auto& v:voices)if(!v.active){voice=&v;break;}
        if(!voice) voice=&*std::max_element(voices.begin(),voices.end(),[](const auto& a,const auto& b){return a.age<b.age;});
        *voice=Voice{};voice->active=true;voice->pitch=std::clamp(pitch,0,127);voice->velocity=std::clamp(velocity,0.f,1.f);voice->lane=lane;voice->source=source;voice->identity=identity;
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
                if(v.pitch==36){v.phase+=2*pi*(45+100*std::exp(-v.age*40))*dt;wave=std::sin(v.phase)*std::exp(-v.age*20);}
                else if(v.pitch==38){v.phase+=2*pi*180*dt;wave=(noise*.8+std::sin(v.phase)*.2)*std::exp(-v.age*32);}
                else wave=noise*std::exp(-v.age*100)*.45;
                v.envelope=1;
                if(v.age>.4)v.active=false;
            } else {
                v.phase=std::fmod(v.phase+2*pi*freq*dt,2*pi);
                wave=std::sin(v.phase);
                if(v.lane!=1)wave+=tone*.28*std::sin(v.phase*2)+tone*.12*std::sin(v.phase*3);
                if(v.released)v.envelope*=float(std::exp(-dt/0.045));
                else { const auto decay=v.lane==1?1.0:(.30+.70*std::exp(-v.age*3));v.envelope=float(std::min(1.0,v.age/.005)*decay); }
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
};
}
