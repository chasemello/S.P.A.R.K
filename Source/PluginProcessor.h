#pragma once
#include <juce_audio_processors/juce_audio_processors.h>
#include "SparkEngine.h"

class SparkProcessor final : public juce::AudioProcessor {
public:
    SparkProcessor();
    ~SparkProcessor() override = default;
    void prepareToPlay(double,int) override;
    void releaseResources() override {}
    bool isBusesLayoutSupported(const BusesLayout&) const override;
    void processBlock(juce::AudioBuffer<float>&,juce::MidiBuffer&) override;
    using juce::AudioProcessor::processBlock;
    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }
    const juce::String getName() const override { return JucePlugin_Name; }
    bool acceptsMidi() const override { return true; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return .5; }
    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram(int) override {}
    const juce::String getProgramName(int) override { return {}; }
    void changeProgramName(int,const juce::String&) override {}
    void getStateInformation(juce::MemoryBlock&) override;
    void setStateInformation(const void*,int) override;

    juce::var getUiState() const;
    bool setUiState(const juce::var&);
    static spark::Pattern parsePattern(const juce::var&);
    void audition(int pitch,float velocity);
    void setPreset(int id) { engine.setPreset(id); presetId.store(id); }
    int preset() const { return presetId.load(); }
    void setPreview(bool on) { preview.store(on); }
    bool isPreviewing() const { return preview.load(); }
    void requestPanic() { panicPending.store(true); preview.store(false); }
    juce::AudioProcessorValueTreeState parameters;
    std::atomic<bool> stateRestored{false};
    std::atomic<int> visibleStep{-1};
    std::atomic<float> peak{0};
    std::atomic<double> hostTempo{140};
    std::atomic<bool> hostPlaying{false};
private:
    spark::Engine engine;
    static juce::AudioProcessorValueTreeState::ParameterLayout makeParameters();
    mutable juce::CriticalSection stateMutex;
    juce::var uiState;
    juce::AbstractFifo patternFifo{8}, auditionFifo{32};
    std::array<spark::Pattern,8> patterns{};
    struct Tap { int pitch=60;float velocity=.8f; };
    std::array<Tap,32> taps{};
    std::atomic<double> localTempo{140};
    std::atomic<bool> followHost{true},preview{false},panicPending{false};
    std::atomic<int> presetId{0};
    double sampleRate=44100,previewPpq=0;
    bool previewWasOn=false;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(SparkProcessor)
};
