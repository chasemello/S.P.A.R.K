#include "PluginEditor.h"
#include "BinaryData.h"
#include <cstring>

static juce::var object(std::initializer_list<std::pair<juce::Identifier,juce::var>> properties){
    auto* o=new juce::DynamicObject();for(const auto& [k,v]:properties)o->setProperty(k,v);return juce::var(o);
}
juce::WebBrowserComponent::Options SparkEditor::makeOptions(){
    auto options=juce::WebBrowserComponent::Options{}
        .withNativeIntegrationEnabled()
        .withKeepPageLoadedWhenBrowserIsHidden()
        .withEventListener("sparkRequest",[this](const juce::var& payload){request(payload);})
        .withResourceProvider([](const juce::String& path)->std::optional<juce::WebBrowserComponent::Resource>{
            if(path!="/"&&path!="/index.html")return std::nullopt;
            std::vector<std::byte> data((size_t)SparkAssets::index_htmlSize);
            std::memcpy(data.data(),SparkAssets::index_html,data.size());
            return juce::WebBrowserComponent::Resource{std::move(data),"text/html"};
        });
    #if JUCE_WINDOWS
    options=options.withBackend(juce::WebBrowserComponent::Options::Backend::webview2)
        .withWinWebView2Options(juce::WebBrowserComponent::Options::WinWebView2{}
            .withUserDataFolder(juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory).getChildFile("Spark/WebView2")));
    #endif
    return options;
}
SparkEditor::SparkEditor(SparkProcessor& p):AudioProcessorEditor(p),processor(p){
    setResizable(true,true);setResizeLimits(880,610,1700,1100);setSize(1160,780);
    fallback.setText("SPARK could not start its embedded browser.\nOn Windows install Microsoft Edge WebView2 Evergreen Runtime (x64), then reopen the plugin.",juce::dontSendNotification);
    fallback.setColour(juce::Label::textColourId,juce::Colour(0xffe9dccc));fallback.setJustificationType(juce::Justification::centred);
    #if JUCE_WINDOWS
    juce::File::getSpecialLocation(juce::File::userApplicationDataDirectory).getChildFile("Spark/WebView2").createDirectory();
    #endif
    const auto options=makeOptions();
    if(!juce::WebBrowserComponent::areOptionsSupported(options)){addAndMakeVisible(fallback);resized();return;}
    browser=std::make_unique<LocalBrowser>(options);addAndMakeVisible(*browser);
    browser->goToURL(juce::WebBrowserComponent::getResourceProviderRoot());
    resized();startTimerHz(12);
}
SparkEditor::~SparkEditor(){stopTimer();processor.setPreview(false);chooser.reset();browser.reset();}
void SparkEditor::resized(){if(browser)browser->setBounds(getLocalBounds());fallback.setBounds(getLocalBounds().reduced(40));}
void SparkEditor::paint(juce::Graphics& g){g.fillAll(juce::Colour(0xff121415));}
void SparkEditor::reply(int id,const juce::var& value,bool ok){if(browser)browser->emitEventIfBrowserIsVisible("sparkResponse",object({{"id",id},{"ok",ok},{"result",value}}));}
void SparkEditor::request(const juce::var& message){
    const auto id=int(message.getProperty("id",0));const auto method=message.getProperty("method",{}).toString();const auto payload=message.getProperty("payload",{});
    if(method=="getState"){
        reply(id,object({{"pattern",processor.getUiState()},{"sound",processor.preset()},{"gain",processor.parameters.getRawParameterValue("gain")->load()},{"tone",processor.parameters.getRawParameterValue("tone")->load()},{"engine","JUCE native audio"}}));
    }else if(method=="setPattern"){
        const bool ok=processor.setUiState(payload);reply(id,ok?juce::var(true):juce::var("Pattern queue busy or invalid pattern; try again."),ok);
    }else if(method=="setSound"){
        const auto id=int(payload.getProperty("id",0));
        processor.setPreset(id);
        juce::var ui=processor.getUiState();ui.setProperty("sound",id,nullptr);processor.setUiState(ui);
        reply(id,true);
    }else if(method=="setParameter"){
        const auto name=payload.getProperty("name",{}).toString();
        const auto value=float(payload.getProperty("value",0.));
        if(auto* param=processor.parameters.getParameter(name);param&&std::isfinite(value)){
            param->beginChangeGesture();param->setValueNotifyingHost(juce::jlimit(0.f,1.f,value));param->endChangeGesture();reply(id,true);
        }else reply(id,"Unknown parameter",false);
    }else if(method=="preview"){
        processor.setPreview(bool(payload.getProperty("on",false)));reply(id,true);
    }else if(method=="audition"){
        processor.audition(int(payload.getProperty("pitch",60)),.85f);reply(id,true);
    }else if(method=="panic"){
        processor.requestPanic();reply(id,true);
    }else if(method=="exportMidi"){
        exportMidi(id);
    }else if(method=="openCompanion"){
        const bool ok=juce::URL("http://127.0.0.1:8001/sample-lab.html").launchInDefaultBrowser();reply(id,ok,ok);
    }else reply(id,"Unknown native command",false);
}
void SparkEditor::timerCallback(){
    if(browser&&processor.stateRestored.exchange(false))browser->emitEventIfBrowserIsVisible("sparkRestore",object({{"pattern",processor.getUiState()},{"sound",processor.preset()},{"gain",processor.parameters.getRawParameterValue("gain")->load()},{"tone",processor.parameters.getRawParameterValue("tone")->load()}}));
    if(browser)browser->emitEventIfBrowserIsVisible("sparkTransport",object({
        {"step",processor.visibleStep.load()},{"peak",processor.peak.load()},{"hostBpm",processor.hostTempo.load()},
        {"hostPlaying",processor.hostPlaying.load()},{"preview",processor.isPreviewing()},
        {"gain",processor.parameters.getRawParameterValue("gain")->load()},{"tone",processor.parameters.getRawParameterValue("tone")->load()}}));
}
void SparkEditor::exportMidi(int id){
    if(saveDialogOpen){reply(id,"A save dialog is already open.",false);return;}
    chooser=std::make_unique<juce::FileChooser>("Export SPARK MIDI",juce::File::getSpecialLocation(juce::File::userDocumentsDirectory).getChildFile("SPARK.mid"),"*.mid",true);
    saveDialogOpen=true;
    const auto state=processor.getUiState();
    chooser->launchAsync(juce::FileBrowserComponent::saveMode|juce::FileBrowserComponent::canSelectFiles|juce::FileBrowserComponent::warnAboutOverwriting,
        [safe=juce::Component::SafePointer<SparkEditor>(this),id,state](const juce::FileChooser& fc){
            if(!safe)return;
            const auto chosen=fc.getResult();
            if(chosen==juce::File{}){safe->reply(id,"Cancelled");safe->saveDialogOpen=false;return;}
            const auto p=SparkProcessor::parsePattern(state);
            juce::MidiFile file;file.setTicksPerQuarterNote(480);
            juce::MidiMessageSequence tempo;auto tm=juce::MidiMessage::tempoMetaEvent(int(60000000./juce::jlimit(40.,240.,double(state.getProperty("bpm",140)))));tempo.addEvent(tm);
            tempo.addEvent(juce::MidiMessage::timeSignatureMetaEvent(4,4));file.addTrack(tempo);
            for(int lane=0;lane<4;++lane){
                juce::MidiMessageSequence seq;const int channel=lane==3?10:lane+1;
                for(int i=0;i<p.count;++i){const auto& n=p.notes[(size_t)i];if(n.lane!=lane)continue;
                    auto on=juce::MidiMessage::noteOn(channel,n.pitch,n.velocity);on.setTimeStamp(n.start*120.);seq.addEvent(on);
                    auto off=juce::MidiMessage::noteOff(channel,n.pitch);off.setTimeStamp((n.start+n.length)*120.);seq.addEvent(off);
                }
                auto end=juce::MidiMessage::endOfTrack();end.setTimeStamp(64*120.);seq.addEvent(end);seq.updateMatchedPairs();file.addTrack(seq);
            }
            const auto target=chosen.withFileExtension(".mid");juce::TemporaryFile temp(target);
            bool ok=false;{juce::FileOutputStream output(temp.getFile());if(output.openedOk()){ok=file.writeTo(output);output.flush();ok=ok&&output.getStatus().wasOk();}}
            if(ok)ok=temp.overwriteTargetFileWithTemporary();
            safe->reply(id,ok?juce::var(target.getFullPathName()):juce::var("Could not write MIDI file."),ok);safe->saveDialogOpen=false;
        });
}
