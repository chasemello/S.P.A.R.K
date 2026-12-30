#include "PluginProcessor.h"
#include "PluginEditor.h"

juce::AudioProcessorValueTreeState::ParameterLayout SparkProcessor::makeParameters(){
    juce::AudioProcessorValueTreeState::ParameterLayout p;
    p.add(std::make_unique<juce::AudioParameterFloat>(juce::ParameterID{"gain",1},"Output",juce::NormalisableRange<float>{0.f,1.f},.7f));
    p.add(std::make_unique<juce::AudioParameterFloat>(juce::ParameterID{"tone",1},"Tone",juce::NormalisableRange<float>{0.f,1.f},.4f));
    return p;
}
SparkProcessor::SparkProcessor():AudioProcessor(BusesProperties().withOutput("Output",juce::AudioChannelSet::stereo(),true)),parameters(*this,nullptr,"SparkState",makeParameters()){}
void SparkProcessor::prepareToPlay(double rate,int){sampleRate=rate;previewPpq=0;engine.prepare(rate);}
bool SparkProcessor::isBusesLayoutSupported(const BusesLayout& l)const{return l.getMainOutputChannelSet()==juce::AudioChannelSet::mono()||l.getMainOutputChannelSet()==juce::AudioChannelSet::stereo();}
spark::Pattern SparkProcessor::parsePattern(const juce::var& state){
    spark::Pattern p;
    const auto noteValues=state.getProperty("notes",{});
    if(auto* a=noteValues.getArray()){
        for(const auto& value:*a){
            if(p.count>=spark::maxNotes)break;
            spark::Note n;
            n.pitch=juce::jlimit(0,127,int(value.getProperty("pitch",60)));
            n.start=juce::jlimit(0,63,int(value.getProperty("start",0)));
            n.length=juce::jlimit(1,64-n.start,int(value.getProperty("length",2)));
            n.lane=juce::jlimit(0,3,int(value.getProperty("lane",0)));
            auto velocity=float(value.getProperty("velocity",.8));
            n.velocity=std::isfinite(velocity)?juce::jlimit(0.f,1.f,velocity):.8f;
            p.notes[(size_t)p.count++]=n;
        }
    }
    return p;
}
juce::var SparkProcessor::getUiState()const{const juce::ScopedLock lock(stateMutex);return juce::JSON::parse(juce::JSON::toString(uiState));}
bool SparkProcessor::setUiState(const juce::var& state){
    if(!state.isObject()||juce::JSON::toString(state).length()>100000)return false;
    const juce::ScopedLock lock(stateMutex); // Producers only: never acquired by the audio thread.
    int start1=0,size1=0,start2=0,size2=0;
    patternFifo.prepareToWrite(1,start1,size1,start2,size2);
    if(size1!=1)return false;
    patterns[(size_t)start1]=parsePattern(state);
    patternFifo.finishedWrite(1);
    uiState=juce::JSON::parse(juce::JSON::toString(state));
    const double value=double(state.getProperty("bpm",140));
    localTempo.store(std::isfinite(value)?juce::jlimit(40.,240.,value):140.);
    followHost.store(bool(state.getProperty("followHost",true)));
    if(state.hasProperty("sound"))engine.setPreset(int(state.getProperty("sound",0)));
    return true;
}
void SparkProcessor::audition(int pitch,float velocity){
    const juce::ScopedLock lock(stateMutex);
    int a=0,n=0,b=0,m=0;auditionFifo.prepareToWrite(1,a,n,b,m);
    if(n){taps[(size_t)a]={juce::jlimit(0,127,pitch),juce::jlimit(0.f,1.f,velocity)};auditionFifo.finishedWrite(1);}
}
void SparkProcessor::processBlock(juce::AudioBuffer<float>& buffer,juce::MidiBuffer& midi){
    juce::ScopedNoDenormals noDenormals;
    buffer.clear();
    while(patternFifo.getNumReady()>0){int a=0,n=0,b=0,m=0;patternFifo.prepareToRead(1,a,n,b,m);if(!n)break;engine.setPattern(patterns[(size_t)a]);patternFifo.finishedRead(1);}
    if(panicPending.exchange(false))engine.panic();
    while(auditionFifo.getNumReady()>0){int a=0,n=0,b=0,m=0;auditionFifo.prepareToRead(1,a,n,b,m);if(!n)break;const auto tap=taps[(size_t)a];engine.noteOn(tap.pitch,tap.velocity,0,2);auditionFifo.finishedRead(1);}
    double ppq=0,bpm=localTempo.load();bool playing=false;
    if(auto* ph=getPlayHead())if(const auto pos=ph->getPosition()){
        if(const auto tempo=pos->getBpm())if(std::isfinite(*tempo)&&*tempo>0)bpm=*tempo;
        if(const auto q=pos->getPpqPosition())if(std::isfinite(*q))ppq=*q;
        playing=pos->getIsPlaying();
    }
    hostTempo.store(bpm);hostPlaying.store(playing);
    const bool isPreview=preview.load();
    if(isPreview&&!previewWasOn){previewPpq=0;engine.releaseGenerated();}
    if(!isPreview&&previewWasOn)engine.releaseGenerated();
    previewWasOn=isPreview;
    if(isPreview){ppq=previewPpq;bpm=localTempo.load();playing=true;}
    else playing=playing&&followHost.load();
    const auto gain=parameters.getRawParameterValue("gain")->load();
    const auto tone=parameters.getRawParameterValue("tone")->load();
    auto event=midi.cbegin();
    float blockPeak=0;
    for(int i=0;i<buffer.getNumSamples();++i){
        while(event!=midi.cend()&&(*event).samplePosition<=i){
            const auto message=(*event).getMessage();
            if(message.isNoteOn())engine.noteOn(message.getNoteNumber(),message.getFloatVelocity());
            else if(message.isNoteOff())engine.noteOff(message.getNoteNumber());
            else if(message.isAllNotesOff()||message.isAllSoundOff())engine.panic();
            ++event;
        }
        const auto q=ppq+double(i)*bpm/(60*sampleRate);
        const auto wrapped=std::fmod(std::fmod(q,16.)+16.,16.);
        const auto step=juce::jlimit(0,63,int(wrapped*4));
        engine.advance(step,playing);
        const auto sample=engine.render(gain,tone);blockPeak=std::max(blockPeak,std::abs(sample));
        for(int c=0;c<buffer.getNumChannels();++c)buffer.setSample(c,i,sample);
        if(i==buffer.getNumSamples()-1)visibleStep.store(playing?step:-1);
    }
    if(isPreview)previewPpq+=double(buffer.getNumSamples())*bpm/(60*sampleRate);
    peak.store(blockPeak);midi.clear();
}
void SparkProcessor::getStateInformation(juce::MemoryBlock& dest){
    auto tree=parameters.copyState();tree.setProperty("ui",juce::JSON::toString(getUiState()),nullptr);
    if(auto xml=tree.createXml())copyXmlToBinary(*xml,dest);
}
void SparkProcessor::setStateInformation(const void* data,int size){
    if(auto xml=getXmlFromBinary(data,size)){
        const auto tree=juce::ValueTree::fromXml(*xml);
        if(tree.hasType("SparkState")){parameters.replaceState(tree);const auto saved=juce::JSON::parse(tree.getProperty("ui").toString());if(saved.isObject())setUiState(saved);}
    }
    requestPanic();stateRestored.store(true);
}
juce::AudioProcessorEditor* SparkProcessor::createEditor(){return new SparkEditor(*this);}
juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter(){return new SparkProcessor();}
