# Third-party dependencies and notices

## JUCE

The build fetches JUCE **9.0.6** from https://github.com/juce-framework/JUCE/tree/9.0.6 (release reference commit `654bdbc7a9db0dae90849b44abe91f339e9f0768`). JUCE source is not bundled in this project ZIP.

JUCE's framework offers commercial licensing and an AGPLv3 option. Review the applicable terms before fetching, using or distributing a build:

- https://juce.com/legal/juce-9-licence/
- https://www.gnu.org/licenses/agpl-3.0.en.html
- JUCE CMake documentation: https://github.com/juce-framework/JUCE/blob/9.0.6/docs/CMake%20API.md
- Embedded browser API: https://docs.juce.com/master/classjuce_1_1WebBrowserComponent.html

The VST3 SDK fetched with JUCE has separate licensing/notices in JUCE's third-party SDK directories. Preserve them and review their distribution requirements. No Image-Line, Reddit or YouTube affiliation is implied.

## Microsoft Edge WebView2

The Windows build script downloads the **Microsoft.Web.WebView2 1.0.3485.44** NuGet SDK package from Microsoft's package feed. The source package does not bundle it. Building links its loader statically; running requires the separate installed WebView2 Evergreen Runtime.

- https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3485.44
- https://developer.microsoft.com/microsoft-edge/webview2/

Review Microsoft's SDK/runtime licence and redistribution terms before distributing compiled binaries. The build script is not a runtime installer.

## React / React DOM

The packaged UI includes React and React DOM (exact resolved versions in `ui/package-lock.json`). Their licence is MIT:

MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Build tools / Python companion

Vite, vite-plugin-singlefile, esbuild, npm dependencies, NumPy, SciPy, SoundFile and imageio-ffmpeg have their own licences. They are installed separately through their normal package managers; inspect their resolved package licences when preparing a distribution. FFmpeg build licensing depends on the distributed binary and configuration. The companion's pack/file sources are independent of these software licences.

Downloading, analyzing or transcribing a song does not clear its recording/composition rights. A freely shared Reddit pack title is not evidence of a royalty-free licence. The developer/user must check permissions.
