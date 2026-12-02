#pragma once
#include <juce_gui_extra/juce_gui_extra.h>
#include "PluginProcessor.h"

class LocalBrowser final : public juce::WebBrowserComponent {
public:
    explicit LocalBrowser(const Options& o):WebBrowserComponent(o){}
    bool pageAboutToLoad(const juce::String& url) override {
        // Native integration is never exposed to third-party documents.
        return url==getResourceProviderRoot() || url==getResourceProviderRoot()+"index.html" || url=="about:blank";
    }
    void newWindowAttemptingToLoad(const juce::String&) override {}
};
class SparkEditor final : public juce::AudioProcessorEditor,private juce::Timer {
public:
    explicit SparkEditor(SparkProcessor&);
    ~SparkEditor() override;
    void resized() override;
    void paint(juce::Graphics&) override;
private:
    SparkProcessor& processor;
    std::unique_ptr<LocalBrowser> browser;
    std::unique_ptr<juce::FileChooser> chooser;
    juce::Label fallback;
    bool saveDialogOpen=false;
    juce::WebBrowserComponent::Options makeOptions();
    void request(const juce::var&);
    void reply(int id,const juce::var& value,bool ok=true);
    void exportMidi(int id);
    void timerCallback() override;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(SparkEditor)
};
