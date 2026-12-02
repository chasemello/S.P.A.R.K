# SPARK branding refresh · v0.3.1

The checks below describe the preceding v0.3.0 baseline, before the rename from Beat Lab to SPARK. For v0.3.1 the React build/tests and renamed framework-independent C++ engine tests are checked again. The renamed full JUCE processor/editor has not been recompiled against JUCE, and Windows scripts (including the new read-only setup checker), WebView2 and FL Studio hosting remain untested on Windows.

# Validation record · v0.3.0

Environment: Linux x64 sandbox; Node 20.20.2, npm 10.8.2, GNU C++ 14.2, CMake installed from system packages; JUCE source tag 9.0.6.

## Passed

- `npm ci` / dependency install and `npm run build`: production React single-file resource generated successfully (approximately 262 KB uncompressed).
- `npm test`: four frontend test cases pass. They cover deterministic/varied seeds, Am–F–C–G roots, generated-note bounds across 12 keys / 3 octaves / 10 seeds, and the MIDI header / five track lengths / 480 PPQ / drum channel.
- `npm audit --omit=dev`: no reported production dependency vulnerabilities at test time. This is not a security certification.
- Framework-independent C++ engine test passes through CTest in normal and core-only configurations: silence initially, native audio energy, finite bounded output, scheduled release, host stop, independent overlapping same-pitch pattern notes, auto-ending audition, fixed voice count, panic and self-terminating percussion.
- CMake configuration against JUCE 9.0.6 succeeded on Linux with GTK/WebKit and audio development libraries installed.
- The final `PluginProcessor.cpp` and `PluginEditor.cpp` object files compiled successfully against that JUCE source after fixes. Embedded BinaryData source also compiled.
- Browser UI interactions checked using Chromium: generation populates the piano roll, preview button starts/stops its browser mode, MIDI export starts a download, and Sample Lab accurately describes the separate helper status.
- Vite's same-origin `/companion` + `/api` proxy was checked: the existing helper page reports connected.

## Not completed / not verified

- A full Linux plugin link was **not** completed. The JUCE GUI framework build exceeded practical resource limits in the 2 GB sandbox; the full build was stopped. This was not a successful complete native plugin build. The application-specific object compile checks and core tests above were run separately afterward.
- No Windows/MSVC compilation or Windows VST3 binary has been produced here.
- The Windows SDK download/build script was reviewed but not executed on Windows.
- WebView2 native rendering, native bridge messages, native Save MIDI dialog and Standalone sound output were not exercised on Windows.
- No FL Studio plugin scan, live-host audio, MIDI import, host automation, project save/restore, repeated plugin instances or DAW crash/lifetime tests were run.
- Browser preview audio is a separate implementation. Its functioning does not prove native host audio or WebView2 works.
- The Python companion is preserved from v0.2. Its previous tests used synthetic audio and mocked download sources. Live Reddit search was blocked in the test environment. No successful live third-party pack download is claimed.

## Windows acceptance checklist

Before relying on this plugin:

1. Build VST3 + Standalone with the provided Windows script; keep the first error if unsuccessful.
2. Confirm WebView2 Runtime x64 is installed and the React UI appears inside the Standalone and then inside FL Studio.
3. At low volume, verify Preview loop audio, Stop/Panic behavior, incoming keyboard notes and all-notes-off.
4. Verify Follow FL transport at several tempos and playlist positions; try looping and starting/stopping repeatedly.
5. Confirm the complete VST3 bundle scans, exports a valid multi-track MIDI file and recalls its pattern/gain/tone after saving/reopening an FL project.
6. Test two plugin instances, closing/reopening the editor, saving while playing, unloading and rescan/rebuild behavior.
7. Confirm external companion opening stays separate and third-party pages cannot navigate the privileged plugin WebView.

The source project is a starting implementation, not a certified/release-ready plugin.
