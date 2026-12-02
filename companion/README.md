# SPARK · Windows prototype v0.2

A VST-style beat sketchpad plus a local **Sample Lab** for Reddit pack discovery, audio chops and estimated audio-to-MIDI analysis.

**This is a browser app with a Python helper, NOT an installable VST3.** It cannot be loaded into FL Studio's Plugin Manager yet. Windows is your chosen target; your exact FL Studio version is still needed for the next native-plugin phase.

## Start on Windows

1. Extract the entire ZIP into a writable folder such as `Documents\SPARK`.
2. Install **Python 3.10 or newer** from python.org, including the Python launcher. Python 3.11 or 3.12 is a conservative choice. You need internet access for the one-time dependency installation.
3. Double-click **SETUP-WINDOWS.bat**. It creates a local virtual environment and installs NumPy, SciPy, SoundFile and imageio-ffmpeg from Python's package index. Do not run as administrator.
4. Once setup finishes, double-click **START-WINDOWS.bat**. Keep the console window open while using the app.
5. The browser opens **http://localhost:8001/sample-lab.html**. Use the top tabs to switch between Beat studio and Sample lab.
6. Press Ctrl+C in the console to stop the helper. Your library remains on disk.

Opening `sample-lab.html` directly does not run its backend. Use the local server URL. `index.html` (the older beat sketchpad) can still be used offline by itself.

### Other systems / developer start

```text
python -m venv .venv
# Activate the environment using your system's activation command.
python -m pip install -r requirements.txt
python server.py
```

The default server binds only to 127.0.0.1. For a controlled remote preview, the developer can explicitly pass `--host 0.0.0.0`. The prototype has no account/login system; do not expose it on an untrusted network or forward its port to the internet.

## 1. Reddit packs and one-shots

- Search public posts in r/Drumkits, r/FreeSounds and r/Samplepacks.
- Review the original Reddit post and creator's terms. A title containing “free” is not proof of a royalty-free license or permission to redistribute.
- Supported **direct HTTPS audio and archive links** show a review/download action. You must explicitly confirm permission before each download.
- You can also paste a direct file link yourself. Supported suffixes: WAV, MP3, FLAC, OGG, AIFF/AIF, M4A, AAC, ZIP, RAR and 7Z; max 100 MB each.
- Share pages, Google Drive, Mega, checkout pages and download pages without a supported direct file URL open manually. This app does not automate their buttons or enter credentials.
- Reddit may reject anonymous access or rate-limit requests. **It blocked requests from our test environment.** The app then offers a manual Reddit search link; it does not fake results, bypass restrictions, or promise a working anonymous API on your connection.
- Downloaded files appear in Local library. Audio can be previewed/analyzed after saving. Archives are not extracted, indexed, scanned for malware, or executed. Inspect and extract trusted packs yourself, then import individual sounds. There is no in-archive sample browser yet.

The downloader blocks private/local IPs, requires HTTPS, validates redirects, limits file size, and rejects HTML landing pages. These are basic safeguards, not a malware scanner or license verification service.

## 2. Sample songs and see estimated patterns

1. Import an audio file you own or have permission to download/analyze. Audio is processed on the computer running the helper, not by an external transcription service. In a hosted demo that means the demo server; on your Windows installation it means your PC.
2. Select start time and a 4–60 second analysis length. Enter BPM if known, or use 0 for an estimate.
3. Click **Analyze section**.
4. View tempo and key estimates, a waveform, chord candidates every two beats, a single-pitch melody piano roll and a 16-step drum-pattern view per estimated bar.
5. Click the waveform twice or type In/Out times to select a sample chop. Audition it or export WAV.
6. Click drum steps to correct the estimate. Corrections are included in that session's MIDI and JSON downloads. They are not saved back to the stored analysis; switching files or refreshing loses those edits.
7. Export chord, melody, drum or combined MIDI and import it into FL Studio. Export JSON if you want to preserve the displayed analysis and corrections externally.

### YouTube and other songs

There is **no YouTube URL downloader** in this build. Import a local audio file obtained with the necessary permission, such as a creator-provided download or your own export. YouTube Premium/offline-cache downloads are not ordinary audio files for this importer. No DRM, paywall, login, bot-check or other access-control bypass is included.

Analysis does not confer sample clearance. Releasing a track using another recording may require permission for the recording and composition.

### Accuracy and output limits

- These are **heuristic estimates**, not recovery of a producer's original MIDI or FL project.
- Tempo uses onset autocorrelation and can be half/double time or wrong; override it and reanalyze if needed. Grid downbeat is estimated and may be offset.
- Key/chords use chroma templates. Only major/minor triads are offered; complex chords, inversions, ambiguous sections and changing harmony can be mislabeled.
- Melody uses autocorrelation to track **one fundamental at a time**. It works best with an isolated monophonic melody. A full song can produce wrong notes from bass, vocals, harmonics or overlapping sounds. This is not polyphonic note transcription.
- Drum types use transient frequency bands, **not stem separation** or a trained drum classifier. Expect missed and incorrect events in full mixes.
- Timing is displayed relative to the selected section. Exported MIDI starts at the section's start, not the original full-song timestamp. MIDI PPQ is 480 and tempo is embedded.
- Chops are **mono, 22.05 kHz, 16-bit WAV** with tiny edge fades. This is analysis-quality output, not source-quality/stereo sample rendering. WAV rendering of the Beat studio synthesizer is still not implemented.
- Browser preview depends on codec support; WAV is the most reliable. The helper uses SoundFile and falls back to FFmpeg supplied by imageio-ffmpeg when necessary.
- Only the last analysis per imported file is stored. No source-separation model, polyphonic AI transcription, real-time FL sync, or VST3 wrapper is included.

## 3. Beat studio

Click PLAY for the generated trap loop. Generate Melody, 808 Bass or Drums, choose presets, edit notes and export MIDI. Drag notes to move pitch/time, drag the right edge to resize, and double-click to delete. Scroll the piano roll vertically/horizontally as needed.

Import melody and bass MIDI into separate FL instruments. MIDI contains note data, not the browser synth sound. Match project BPM to the app. Keyboard: Space play/stop, G melody, B bass, Ctrl/Cmd+E export MIDI.

## Experimental Piano Roll script

`SPARK.pyscript` is a separate, simpler generator using Image-Line's documented `flpianoroll` API. It has not been executed inside FL Studio here.

1. Use an FL Studio version with Piano Roll scripting support.
2. In your FL user-data folder, put the script under `Settings/Scripts/Piano roll`.
3. Reopen FL if needed, open an instrument's Piano Roll and select it under Tools > Scripts.
4. Pick key, Melody or Bass, density and seed. Change seed for a different variation.
5. Save your project first. Existing notes are preserved unless you explicitly select Replace existing notes.

The script creates four bars of natural-minor i–VI–III–VII notes; it does not set tempo or create instruments. Reference: https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_scripting_api.htm

## Files and privacy

- `index.html`: original offline beat sketchpad.
- `sample-lab.html`: new sample/discovery/analysis UI.
- `server.py`: local HTTP helper and direct-file downloader.
- `audio_engine.py`: analysis, decoding and MIDI writer.
- `SETUP-WINDOWS.bat` / `START-WINDOWS.bat`: Windows setup and launcher.
- `requirements.txt`: Python dependencies.
- `test_spark.py`: synthetic/mocked regression tests.
- `library_data/`: created automatically for audio, packs, source metadata and last analysis. Not included in the distributed ZIP. To delete an item, stop the helper and remove its ID-prefixed files, or remove this entire directory to clear the library. There is no in-app delete action yet.

Files are not sent to Reddit. Reddit receives search requests; file hosts receive explicit download requests. File names, sources and analysis remain on the helper's disk. Avoid pasting private/signed links into a public hosted preview.

## Validation status

Tested in this Linux-hosted environment: original synthetic demo generation, audio analysis, isolated A4 note recognition, expected Am–F–C–G demo chord matches at supplied tempo, MIDI generation, WAV chops, local-library flow, basic browser analysis interactions and mocked direct-download safeguards. Reddit access was blocked; fallback behavior is implemented. No live third-party pack download was verified. Codec fallback, Windows batch execution, FL Studio import, Piano Roll script execution and native plugin hosting have not been verified on Windows/FL Studio.

Run tests after installing dependencies:

```text
python -m unittest -v test_spark.py
```
