# SPARK — start here

**Sampling · Progressions · Analysis · Rhythm · Kits**  
*One sound. Endless ideas.*

We are building a Windows VST3 with a React interface. This download contains **source code**, not a ready-to-install `.vst3` binary. We have not yet tested a Windows build in FL Studio.

## Step 1 — extract and check your PC

1. Extract this whole ZIP into a new folder, e.g. `Documents\SPARK`.
2. Open the extracted folder. Do not run the files from inside the ZIP.
3. Review and run **CHECK-SETUP.bat**. It only checks installed tools; it does not install or change anything.
4. Copy its report into our chat if anything is missing or unclear.

## Step 2 — get the interface running first

For this step you only need **VS Code** and **Node.js LTS (22 or newer)**, including npm. Reopen VS Code after installing Node.

Open **Spark.code-workspace** in VS Code, then use Terminal → New Terminal. From the project folder, run:

```powershell
cd ui
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:5173** in your browser. Keep the terminal running. If that port is already in use, stop the older preview with Ctrl+C before trying again.

Alternatively, run **PREVIEW-SPARK.bat** and open the same address.

**Success looks like:** the SPARK interface appears, Generate all parts changes the notes, and Preview loop starts/stops. This is a UI preview, not the plugin inside FL Studio yet.

`npm.cmd` avoids a common PowerShell issue with blocked `npm.ps1` scripts. If Node/npm is not recognized, check installation and restart VS Code. Do not change your machine-wide execution policy just to get past an error.

## Step 3 — prepare the native plugin build

After the interface works, install the remaining tools reported by CHECK-SETUP:

- **Git for Windows**, available on PATH.
- **CMake 3.24+**, added to PATH.
- **Visual Studio 2022 Build Tools** with **Desktop development with C++**, **MSVC v143 x64/x86 build tools**, and a **Windows 10 or 11 SDK**.
- **Microsoft Edge WebView2 Evergreen Runtime (x64)**.

VS Code is the editor. Visual Studio Build Tools is the compiler; they are different products. The build script specifically targets the VS 2022 toolchain.

Read the JUCE licensing section of README.md before building. The first build downloads dependencies and requires internet access. Python is not needed for the core plugin; it is only needed for the separate sampling/analysis helper.

## Step 4 — build SPARK

In VS Code, press **Ctrl+Shift+B → Build Windows VST3**. Or review and run **BUILD-WINDOWS.bat**.

If it succeeds, the output should be:

```text
build\Spark_artefacts\Release\VST3\SPARK.vst3
```

Keep the entire `.vst3` bundle directory together. Follow `docs/WINDOWS_FIRST_RUN.md` to scan it in FL Studio and check sound, transport and saving.

## What to send me next

- Did the **React interface** open?
- The **CHECK-SETUP report**, if anything is missing.
- Your **FL Studio version**.
- If a command fails: copy the **first error message**. A screenshot is fine too.

For now, focus on Steps 1–2. We will troubleshoot the native build separately once the interface is working.

## What is still separate

The Reddit/sample/song-analysis helper is included under `companion/`. Its screens are **not embedded in the VST yet**. It does not recover original MIDI from finished songs, and live Reddit access can be blocked. We will bring those screens into React after the native shell works on your PC.

The SPARK name is a working name; no trademark/name clearance is claimed.
