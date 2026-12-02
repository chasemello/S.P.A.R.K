cmake_minimum_required(VERSION 3.24)
project(Spark VERSION 0.3.1 LANGUAGES C CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
enable_testing()
add_executable(SparkEngineTests tests/engine_test.cpp)
target_include_directories(SparkEngineTests PRIVATE Source)
add_test(NAME native_engine COMMAND SparkEngineTests)
option(SPARK_ENGINE_TESTS_ONLY "Build only framework-independent tests" OFF)
if(SPARK_ENGINE_TESTS_ONLY)
    return()
endif()
if(NOT EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/ui/packaged/index.html")
    message(FATAL_ERROR "Build React first: cd ui && npm ci && npm run build")
endif()
set(SPARK_JUCE_PATH "" CACHE PATH "Optional existing JUCE 9.0.6 source checkout")
if(SPARK_JUCE_PATH)
    add_subdirectory("${SPARK_JUCE_PATH}" JUCE)
else()
    include(FetchContent)
    FetchContent_Declare(JUCE GIT_REPOSITORY https://github.com/juce-framework/JUCE.git GIT_TAG 9.0.6 GIT_SHALLOW TRUE)
    FetchContent_MakeAvailable(JUCE)
endif()
juce_add_binary_data(SparkAssets NAMESPACE SparkAssets SOURCES "ui/packaged/index.html")
juce_add_plugin(Spark
    COMPANY_NAME "SPARK Project"
    BUNDLE_ID "com.spark.reactinstrument"
    PLUGIN_MANUFACTURER_CODE Btlb
    PLUGIN_CODE BtL3
    PRODUCT_NAME "SPARK"
    FORMATS VST3 Standalone
    IS_SYNTH TRUE
    NEEDS_MIDI_INPUT TRUE
    NEEDS_MIDI_OUTPUT FALSE
    IS_MIDI_EFFECT FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    NEEDS_WEBVIEW2 TRUE
    NEEDS_WEB_BROWSER TRUE
    COPY_PLUGIN_AFTER_BUILD FALSE
    VST3_CATEGORIES Instrument Synth)
target_sources(Spark PRIVATE Source/PluginProcessor.cpp Source/PluginProcessor.h Source/PluginEditor.cpp Source/PluginEditor.h Source/SparkEngine.h)
target_compile_definitions(Spark PUBLIC
    JUCE_WEB_BROWSER=1 JUCE_USE_CURL=0 JUCE_VST3_CAN_REPLACE_VST2=0
    $<$<PLATFORM_ID:Windows>:JUCE_USE_WIN_WEBVIEW2_WITH_STATIC_LINKING=1>)
target_link_libraries(Spark PRIVATE SparkAssets juce::juce_audio_utils juce::juce_gui_extra PUBLIC juce::juce_recommended_config_flags juce::juce_recommended_warning_flags)
