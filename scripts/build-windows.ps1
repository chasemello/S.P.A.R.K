# Review before running. Installs npm dependencies and downloads pinned JUCE/WebView2 SDK source.
# Does not install the plugin, change machine execution policy, or request administrator rights.
param([int]$Jobs = 2)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
foreach ($name in @('git','cmake','npm.cmd')) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { throw "Missing $name. Read README.md prerequisites, then reopen VS Code." }
}
$Jobs = [Math]::Max(1, [Math]::Min(8, $Jobs))
$env:CMAKE_BUILD_PARALLEL_LEVEL = "$Jobs"
Write-Host 'Building React assets...' -ForegroundColor Cyan
Push-Location "$root/ui"
try {
    & npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'UI tests failed.' }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'React production build failed.' }
} finally { Pop-Location }
$sdkVersion = '1.0.3485.44'
$deps = Join-Path $root 'dependencies'
$sdk = Join-Path $deps "Microsoft.Web.WebView2.$sdkVersion"
if (-not (Test-Path "$sdk/build/native/include/WebView2.h")) {
    New-Item -ItemType Directory -Force $deps | Out-Null
    $archive = Join-Path $deps 'webview2-sdk.zip'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Write-Host "Downloading Microsoft WebView2 SDK $sdkVersion (NuGet)..." -ForegroundColor Cyan
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg" -OutFile $archive
    Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
    Remove-Item $archive
}
Write-Host 'Configuring native x64 build. First run fetches JUCE 9.0.6...' -ForegroundColor Cyan
& cmake -S $root -B "$root/build" -G 'Visual Studio 17 2022' -A x64 "-DJUCE_WEBVIEW2_PACKAGE_LOCATION=$deps"
if ($LASTEXITCODE -ne 0) { throw 'CMake configuration failed. Check C++ workload, Windows SDK, WebView2 SDK and README.' }
& cmake --build "$root/build" --config Release --target Spark_VST3 Spark_Standalone SparkEngineTests --parallel $Jobs
if ($LASTEXITCODE -ne 0) { throw 'Native compilation failed. Copy the FIRST error from the build log.' }
& ctest --test-dir "$root/build" -C Release --output-on-failure
if ($LASTEXITCODE -ne 0) { throw 'Native engine tests failed.' }
Write-Host ''
Write-Host 'Build complete. Plugin bundle:' -ForegroundColor Green
Write-Host "$root/build/Spark_artefacts/Release/VST3/SPARK.vst3"
Write-Host 'See README.md for FL Studio scan and first-sound checks.'
