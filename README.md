<div align="center">

# SPARK

### Sampling · Progressions · Analysis · Rhythm · Kits

**One sound. Endless ideas.**

A beat-making instrument built with **React + JUCE**, targeting **Windows x64 and FL Studio**.

**VST3 & Standalone · MIDI Export · Experimental / v0.3.1**

</div>

---

## What is SPARK?

SPARK is a developing music-production tool for turning ideas into editable patterns. Generate melodies, chord progressions, bass and drums, shape a four-bar loop, and export MIDI to continue producing in FL Studio.

The interface is written in React. In the native application, JUCE embeds that interface and renders audio in C++—the plugin is not just a browser tab playing sound.

A separate Python companion provides sample discovery, chopping and experimental song analysis. Those tools are included in the source project, but are **not yet embedded in the VST3**.

## Current status

| Area | Status |
| --- | --- |
| React interface and browser preview | Working; preview playback confirmed by the developer |
| Windows x64 VST3 build | Successfully compiled on the developer's PC |
| Windows standalone build | Successfully compiled |
| Native engine tests | Passed in the reported Windows build |
| FL Studio plugin loading and playback | Not yet confirmed; runtime troubleshooting is ongoing |
| Sample discovery and analysis | Separate, experimental Python companion |

**This repository contains source code and build scripts, not a ready-to-install Windows plugin release.** Successful compilation does not guarantee compatibility with every host or system.

## Features

### Beat studio

- Seeded, repeatable four-bar pattern generation.
- Melody, 808 bass, chord and drum lanes.
- Three minor-key progression presets with all 12 root keys.
- Melody density, octave and variation-seed controls.
- Clickable chord pads for auditioning.
- Piano-roll editing: add, move, resize and delete notes.
- Multi-track MIDI export and pattern JSON save/load.

### Native instrument

- Windows x64 **VST3** and **Standalone** build targets.
- Embedded React interface using **WebView2** on Windows.
- Basic C++ synth voices and synthesized percussion.
- Incoming MIDI note support.
- Internal loop preview and optional host transport/BPM following.
- Host-automatable Output and Tone parameters.
- Pattern and settings persistence through host project state.

Native runtime features still need verification in FL Studio. Browser preview audio is a simplified implementation and does not prove that native host playback works.

### Sample companion

- Search supported Reddit communities for sample posts, with manual-search fallback when anonymous access is blocked.
- Review and download supported direct HTTPS audio/archive files with permission confirmation.
- Import local audio and select waveform regions for chopping.
- Estimate tempo, key, major/minor chords, a single-pitch melody and drum patterns.
- Export approximate MIDI, analysis JSON and mono 22.05 kHz WAV chops.

The companion does **not** recover a song's original MIDI, perform source separation, automatically extract packs, or download YouTube URLs. Full-mix analysis can be inaccurate. Use recordings and samples you have permission to use.

## Quick start: React preview

This is the quickest way to work on the interface. It runs in a browser, **not inside FL Studio**.

### Requirements

- [Node.js](https://nodejs.org/) 22 or newer is recommended for this setup.
- npm, included with Node.js.
- Git to clone the repository.

```powershell
git clone https://github.com/chasemello/S.P.A.R.K.git
cd S.P.A.R.K
cd ui
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:5173**, then try **Generate all parts** and **Preview loop**. Keep the terminal open. Press **Ctrl+C** to stop it.

On macOS/Linux, use `npm` instead of `npm.cmd`; this does not imply native plugin builds are verified on those platforms.

Alternatively, on Windows, review and run **PREVIEW-SPARK.bat** from the project root. Open **Spark.code-workspace** to edit the project in VS Code.

## Build the Windows plugin

### Prerequisites

- Git for Windows, available on PATH.
- Node.js and npm.
- **CMake 3.24+**, available on PATH.
- **Visual Studio 2022 Build Tools**, including:
  - Desktop development with C++.
  - MSVC v143 x64/x86 build tools.
  - A Windows 10 or Windows 11 SDK.
- **Microsoft Edge WebView2 Evergreen Runtime, x64**.

VS Code is the editor; Visual Studio Build Tools supplies the compiler. Python is not required for the core instrument.

Review the JUCE licensing requirements below before building. Run **CHECK-SETUP.bat** for a read-only prerequisite check. Reopen VS Code after installing tools so it sees updated PATH settings.

### Build command

From the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-windows.ps1
```

Or review and run **BUILD-WINDOWS.bat**, or use **Ctrl+Shift+B → Build Windows VST3** in the supplied VS Code workspace.

The script installs locked npm dependencies, runs frontend tests, builds the interface, downloads the pinned WebView2 SDK, fetches JUCE 9.0.6, builds the native targets and runs the engine test. It does not automatically install the plugin into FL Studio.

The first build needs internet access and can take a long time. **Stop the Vite preview before building**: `npm ci` may fail if a running preview has locked `esbuild.exe`. A local project folder outside OneDrive is recommended to reduce file-locking and sync conflicts.

For a lower-memory machine:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-windows.ps1 -Jobs 1
```

### Build outputs

```text
build/Spark_artefacts/Release/VST3/SPARK.vst3/
build/Spark_artefacts/Release/Standalone/SPARK.exe
```

The outer **SPARK.vst3 is a bundle directory**. Keep its entire contents together; do not copy only the binary inside `Contents`.

## Try SPARK in FL Studio

1. Test `SPARK.exe` first at low monitoring volume. Check that the interface opens and Preview loop produces audio.
2. Close SPARK/FL Studio instances before replacing a built plugin.
3. Copy the complete `SPARK.vst3` bundle to:
   ```text
   C:\Program Files\Common Files\VST3\SPARK.vst3
   ```
   Windows may request permission for this manual copy.
4. In FL Studio, open **Options → Manage plugins → Find installed plugins**.
5. Locate SPARK and load it as an instrument.
6. Test internal preview, incoming MIDI, host transport and project save/reopen.

**FL Studio loading is not yet confirmed.** If it fails, record the exact error, FL Studio version and whether the standalone opens. A successful build or plugin-list entry is not proof that the editor/audio is working.

For other locations and troubleshooting, see [Windows first run](docs/WINDOWS_FIRST_RUN.md) and the [detailed build guide](docs/BUILD-GUIDE.md).

## Run the sample companion

On Windows:

1. Install Python 3.10+ with the Python launcher.
2. Review and run `companion/SETUP-WINDOWS.bat` once.
3. Run `companion/START-WINDOWS.bat`.
4. Open **http://localhost:8001/sample-lab.html**.

The instrument's Sample Lab button opens this helper in an **external browser**. There is no automatic companion-to-plugin sample or note transfer yet. Export MIDI and import it into FL Studio manually.

Read the [companion README](companion/README.md) for detailed permissions, privacy, codec and analysis limitations. Processing occurs on the machine hosting that helper; on a local installation, that is your PC.

## Tests

Frontend generator and MIDI tests:

```powershell
cd ui
npm.cmd test
npm.cmd run build
```

Framework-independent C++ engine tests, from the project root:

```powershell
cmake -S . -B build-core -DSPARK_ENGINE_TESTS_ONLY=ON
cmake --build build-core --config Release
ctest --test-dir build-core -C Release --output-on-failure
```

Python companion tests, after installing its dependencies:

```powershell
cd companion
python -m unittest -v test_spark.py
```

The Windows build script also runs the native engine test. See the [validation record](docs/VALIDATION.md) for the history of checks and their limits.

## Project layout

```text
Source/                  C++ instrument, audio engine and embedded WebView bridge
ui/src/                  React interface, generation logic and browser fallback
ui/packaged/index.html   Built single-file interface embedded by JUCE
ui/tests/                Frontend tests
companion/               Separate Python sample/download/analysis helper
scripts/                 Windows setup, preview and build scripts
tests/                   Framework-independent C++ engine test
docs/                    Setup, build and validation documentation
CMakeLists.txt           Native build configuration
Spark.code-workspace     VS Code workspace
```

## Known limitations

- Experimental software; Windows host/runtime checks are still in progress.
- Basic synth sound, not a production-grade sample library or full sampler.
- Four bars of 4/4, 16th-note timing, up to 256 pattern notes and 48 synth voices.
- Generated notes are editable without scale snapping.
- Generate all parts replaces manual edits; save pattern JSON to keep an idea.
- No live MIDI-output routing to other instruments; use MIDI-file export.
- Host playback started mid-note does not reconstruct notes that began earlier.
- Browser audio and native audio are different implementations; Tone is not modeled by the browser fallback.
- Native preview stops when its editor closes; host-driven playback can continue while the host plays.
- Reddit can block anonymous requests; direct share/checkout pages may need manual handling.
- No embedded song-analysis screens, source separation, source-quality stereo chopping, automatic pack extraction or YouTube URL downloader.
- No installer, code signing or DAW compatibility certification.

## Roadmap

- [ ] Confirm standalone and FL Studio editor/audio behavior on Windows.
- [ ] Verify transport, automation, MIDI export and host project recall.
- [ ] Move the companion's sample-library and analysis screens into React.
- [ ] Connect local analysis through a restricted native bridge.
- [ ] Add native sample import and source-quality stereo chopping.
- [ ] Improve sound design, sample organization and analysis accuracy.

## Security and responsible use

The native WebView is restricted to the embedded interface. Do not expose its privileged bridge to arbitrary websites. The Python helper is intended for local use, not public internet hosting.

Do not commit `.env` files, credentials, personal recordings, downloaded packs or private library data. Build outputs, dependencies and local library data should remain outside version control.

Downloading or transcribing a recording does not grant sample clearance. Check the creator's licence and any recording/composition permissions before distributing music or samples.

## Licensing and acknowledgements

JUCE is downloaded separately and requires an appropriate **commercial licence or compliance with its AGPLv3 option**. Microsoft WebView2, the VST3 SDK, React and other dependencies have their own terms. See [THIRD_PARTY.md](THIRD_PARTY.md).

This README does not grant a licence for the original project code. A project licence should be selected before public distribution; do not assume third-party notices cover the entire repository.

SPARK is a working name. Trademark/name clearance has not been established. This project is not affiliated with Image-Line, Microsoft, Reddit or YouTube.
