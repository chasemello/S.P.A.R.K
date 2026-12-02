# SPARK · React + JUCE VST3 source project

**Milestone 01 / v0.3.1** — a React interface embedded in a native JUCE instrument, targeting **Windows x64 / FL Studio**.

This ZIP is **source code and build tools, not a compiled Windows plugin or installer**. VS Code edits the code; Microsoft C++ tools compile it. The browser preview is for interface development only. Windows WebView2 embedding and FL Studio hosting still need testing on your PC.

## New to the setup?

Start with **START-HERE.md**. Run **CHECK-SETUP.bat** for a read-only tool report, then get the React preview working before attempting the native build. The working name is SPARK: Sampling, Progressions, Analysis, Rhythm and Kits. No name/trademark clearance is claimed.

## Start here: build it on Windows

### 1. Install prerequisites

- **VS Code** (your editor).
- **Node.js 22 LTS** and npm. Node 20.19+ also works with the pinned Vite 6 frontend.
- **Git for Windows**, on PATH.
- **Visual Studio 2022 Build Tools**, with **Desktop development with C++**, **MSVC v143 x64/x86 tools**, and a **Windows 10 or 11 SDK**. You do not need to use the Visual Studio editor.
- **CMake 3.24+**, on PATH. CMake must know your chosen compiler; a current release is recommended.
- **Microsoft Edge WebView2 Evergreen Runtime (x64)**, required at plugin runtime. The SDK downloaded by the build script does NOT replace this runtime.

Reopen VS Code after installing tools so its terminal sees PATH changes. Build in a writable folder such as `Documents\SPARK Source`, not Program Files. Allow several GB of free disk space for compiler/JUCE dependencies. Internet is required for the first build.

Read the licensing notes below before fetching/building JUCE.

### 2. Open and build

1. Extract the full project ZIP.
2. Open **Spark.code-workspace** in VS Code. Accept workspace trust only after reviewing the project/scripts.
3. Run **Terminal → Run Build Task → Build Windows VST3** (Ctrl+Shift+B).

Or double-click **BUILD-WINDOWS.bat**, or run this in a PowerShell terminal from the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-windows.ps1
```

This sets execution-policy behavior only for that PowerShell process; it does not change the machine policy. Review scripts before executing them and follow your organization's policy if scripts are blocked.

The script:
- Runs `npm ci`, frontend tests and the production React build.
- Downloads the pinned **Microsoft.Web.WebView2 1.0.3485.44 SDK** from NuGet into `dependencies/`.
- Configures CMake with **Visual Studio 17 2022 / x64** and fetches **JUCE 9.0.6**.
- Builds VST3, Standalone and the native engine test, then runs CTest.
- Does **not** install the plugin, request admin rights, start Python or change your FL configuration.

Parallel compilation defaults to two jobs to avoid RAM exhaustion. On a low-memory machine:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-windows.ps1 -Jobs 1
```

### 3. Find the output

```text
build/Spark_artefacts/Release/VST3/SPARK.vst3/
build/Spark_artefacts/Release/Standalone/SPARK.exe
```

The `.vst3` is a **bundle directory**. Keep the whole directory, including Contents/Resources, together. Do not pick or rename only the DLL inside it. The Linux check artifact is deliberately not included in the ZIP and is not usable in Windows FL Studio.

### 4. Load it in FL Studio

1. Close any running instance of the old SPARK plugin before rebuilding or copying it.
2. Copy the complete `SPARK.vst3` bundle to the standard Windows VST3 folder:
   `C:\Program Files\Common Files\VST3\SPARK.vst3`.
   Windows may ask for administrator permission to copy there; do the copy yourself. Alternatively, if your FL version supports a custom VST3 search location, add the containing build `VST3` folder to Plugin Manager instead.
3. In FL Studio, open **Options → Manage plugins**, then **Find installed plugins**.
4. Load **SPARK** as a generator/instrument. Use low monitoring volume for the first test.
5. Click **Preview loop** for internal playback through FL's audio engine. Stop preview, enable **Follow FL transport**, then press FL's Play button for host-clock playback.
6. Play notes from your MIDI keyboard or FL Piano Roll to test incoming MIDI.
7. Save and reopen an FL project to check pattern and parameter recall. Verify that the plugin really opens embedded in FL, not in a separate browser tab.

If FL reports a failed plugin scan, first build/run the Standalone for diagnostics, check the FIRST compiler/runtime error and confirm you are using 64-bit FL Studio and the WebView2 x64 runtime.

## What this milestone implements

### React studio
- Seeded four-bar trap patterns: melody, 808 bass, chord triads and a basic drum lane.
- Three minor-key progression presets, all 12 roots, octave and density controls.
- Chord pads for auditioning.
- Click to add notes; drag notes to move time/pitch; drag their right edge to resize; double-click or focus + Delete to remove.
- Native/browser connection indicator that does not pretend a browser preview is inside FL.
- MIDI export, pattern JSON save/load, native output/tone controls.

### Native instrument
- JUCE C++ VST3 and Standalone targets with an embedded, offline React page.
- Windows WebView2 backend; no external development server required in the built plugin.
- Fixed-capacity, framework-independent synth core with basic keys, sine bass and synthesized drums.
- Audio rendered in C++, not by the WebView's audio engine.
- Incoming MIDI, stereo/mono output, 4/4 four-bar looping and optional host transport/BPM following.
- Independent preview uses pattern BPM. Host following uses the host BPM; exported MIDI embeds the pattern BPM, so match it before exporting if you need the same tempo.
- Host-automatable Output and Tone parameters, pattern/setting persistence through the host state, native Save MIDI dialog.
- Fixed-size pattern/audition queues. The core render loop does not allocate or take locks. UI/state serialization and dialogs are off the audio thread.

### Included companion (still separate)

The existing Python sample helper is in **companion/**. Its Reddit search/direct downloads, WAV chopping and approximate audio-to-MIDI tools are preserved.

Run `companion/SETUP-WINDOWS.bat` once and `companion/START-WINDOWS.bat` when needed. The plugin's Sample Lab page opens it in the **external default browser** at `http://127.0.0.1:8001/sample-lab.html`. **Those tools are not embedded in the plugin yet, and there is no direct audio/notes transfer into the new instrument.** Import its MIDI into FL Studio manually.

Reddit blocked anonymous search in our earlier environment tests, so manual-search fallback is provided. Only permitted direct audio/archive downloads are supported. No paid-pack leaks, login bypasses, DRM circumvention or YouTube URL downloader. Import local audio you are allowed to use. Audio analysis is heuristic, not original-MIDI recovery. See `companion/README.md` for its limitations and setup.

## Develop the React interface in VS Code

```powershell
cd ui
npm ci
npm run dev
```

Open `http://localhost:5173`. This uses a clearly labeled browser fallback, not the JUCE engine. Browser sound is a simple Web Audio stand-in; it does not exactly match native sound, host automation or transport. Tone is a native-engine parameter; its browser fallback does not model the native harmonic change.

The frontend dev server binds to all network interfaces for hosted-preview support. Use `npm run dev -- --host 127.0.0.1` if you only want local access on your own PC. Native builds do not serve this dev port.

Changes to the interface do **not** hot-reload into an already compiled VST. Run `npm run build`, then rebuild the native target to re-embed `ui/packaged/index.html`. This initial shell deliberately has no native dev-server loading mode.

React tests:

```text
cd ui
npm test
npm run build
```

Core-only tests, without downloading JUCE or building a WebView:

```text
cmake -S . -B build-core -DSPARK_ENGINE_TESTS_ONLY=ON
cmake --build build-core --config Release
ctest --test-dir build-core -C Release --output-on-failure
```

### Manual native build, after frontend and WebView2 SDK setup

```powershell
cmake -S . -B build -G "Visual Studio 17 2022" -A x64 -DJUCE_WEBVIEW2_PACKAGE_LOCATION="C:/path/to/spark-vst/dependencies"
cmake --build build --config Release --target Spark_VST3 Spark_Standalone --parallel 2
```

`JUCE_WEBVIEW2_PACKAGE_LOCATION` points at the directory CONTAINING `Microsoft.Web.WebView2.1.0.3485.44`, not its include folder. The build script creates this layout for you. An optional `-DSPARK_JUCE_PATH=C:/path/to/JUCE` can use an existing JUCE **9.0.6** checkout instead of FetchContent.

## Known limits / not yet implemented

- **Windows compilation and FL Studio runtime testing are still required.** See `docs/VALIDATION.md` for the actual checks run here; do not confuse Linux compilation with a verified Windows plugin.
- No embedded Reddit browser/analysis, source separation, polyphonic transcription, YouTube ripping, sampler/pack indexing or direct companion-to-plugin transfer.
- No native sample import, time stretching, audio-loop rendering, reverb/delay or production-grade synth patches. Basic native sound differs from the earlier browser app.
- No live MIDI output routing to other plugins: this instrument consumes MIDI and generates audio. Use exported MIDI files for other FL instruments.
- Notes use 16th-note starts/lengths, four bars of 4/4, maximum 256 notes and 48 synth voices. Editing is not scale-snapped; "minor context" describes the generator, not a restriction on your edits. The V chord in the After hours preset uses the raised minor-key leading tone intentionally.
- Density changes apply on regeneration. Generate all parts replaces manual edits; save pattern JSON first if you want to keep them.
- Input MIDI supports note-on/off and all-notes-off; sustain pedal, pitch bend and full MIDI expression are not implemented.
- Host-clock playback starting in the middle of a held chord does not reconstruct notes that began earlier; start on a bar boundary for the first test.
- Preview stops when its editor closes. With Follow FL transport enabled, host-driven playback continues while the host plays. Stopping preview does not stop FL's transport; stop FL or uncheck Follow FL transport too.
- Native/browser interfaces have different audio and save-dialog implementations. Browser local storage is separate from host project state.
- No installer, code signing, Windows binary, DAW compatibility certification or crash recovery is provided.

## Project map

```text
Spark.code-workspace       VS Code workspace
CMakeLists.txt              JUCE 9.0.6 / VST3 / Standalone / core tests
Source/SparkEngine.h         Fixed-capacity synthesis/sequencing core
Source/PluginProcessor.*    Audio/MIDI/host state and queues
Source/PluginEditor.*       WebView resource provider + restricted native bridge
ui/src/App.jsx              React screens and piano roll
ui/src/bridge.mjs           Native event protocol + browser preview fallback
ui/src/music.mjs            Seeded generation and browser MIDI writer
ui/packaged/index.html      Built single-file React resource (included)
scripts/                    Windows build/development helpers
companion/                  Previous Python sample-analysis helper
```

The native WebView only navigates to its embedded resource root. It has no general URL opener, command runner, file-read endpoint or arbitrary native function access. Native commands are fixed: state, parameters, audition, preview, panic, save MIDI, and open the fixed local companion URL. Do not relax that navigation policy to browse Reddit inside the privileged WebView; keep third-party content separate.

## Licensing and dependencies

This project does not grant rights to JUCE, Microsoft SDKs, sample packs or songs. JUCE 9.0.6 is fetched separately; choose a suitable **commercial JUCE licence or comply with its AGPLv3 option** before building/distributing. The SDK/runtime, VST3 SDK and npm libraries have their own terms. See `THIRD_PARTY.md`. Do not assume this source ZIP is a licence to ship a closed-source commercial plugin with JUCE for free.

## Next milestone

After the plugin loads on your Windows PC, move the sample-library and analysis screens into React, connect a restricted local analysis service through the native layer, then add source-quality stereo sampling. First verify the shell/audio/recall in your actual FL version.
