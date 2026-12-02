# Your next steps in VS Code

## A. Install these first

- VS Code
- Node.js 22 LTS
- Git for Windows
- CMake 3.24+ (add it to PATH)
- Visual Studio **2022 Build Tools** → **Desktop development with C++**, MSVC v143, Windows SDK
- Microsoft Edge **WebView2 Evergreen Runtime x64**

Read the JUCE licensing section in README.md before building.

## B. Open the project

Extract the ZIP into your Documents folder. In VS Code, open **Spark.code-workspace**.

You can preview/edit React first:

```powershell
cd ui
npm ci
npm run dev
```

The browser preview is NOT the VST plugin. It is only for checking the interface.

## C. Build the actual plugin

From the root workspace, press **Ctrl+Shift+B** and choose **Build Windows VST3**.

Or double-click **BUILD-WINDOWS.bat**. Review the scripts before running.

The first run downloads dependencies and may take several minutes. No administrator rights should be needed to build. Keep the first error if it fails; later errors often just follow from the first one.

## D. Load in FL Studio

The build creates this complete plugin bundle:

```text
build\Spark_artefacts\Release\VST3\SPARK.vst3
```

Copy the whole `SPARK.vst3` directory to:

```text
C:\Program Files\Common Files\VST3\SPARK.vst3
```

Windows may ask permission for this copy. The project does not do it automatically.

Open FL Studio → **Options → Manage plugins → Find installed plugins**. Load SPARK as an instrument.

## E. First sound and first save

1. Lower your monitor/headphone volume.
2. Click **Preview loop** inside the plugin.
3. Stop preview. Enable **Follow FL transport**, then press FL Play.
4. Export MIDI and try importing it into an FL Piano Roll.
5. Save the FL project, reopen it and check the same pattern returns.

If the plugin is blank, check the **WebView2 Runtime**, not just the WebView2 SDK. If you have no sound, confirm it loaded as an instrument, FL audio is active, Preview is on or the host is playing, and output is above zero.

**This source package has not been compiled or hosted on Windows here.** If the build fails, send the FIRST error and your FL Studio version so the Windows-specific issue can be fixed.

The sample/Reddit/song-analysis helper is still separate: run `companion/SETUP-WINDOWS.bat` once, then `companion/START-WINDOWS.bat`. Its screens are not embedded in the VST yet.
