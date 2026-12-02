# Read-only preflight: no downloads, installs, account changes or plugin copying.
$ErrorActionPreference = 'Stop'
$script:missing = 0
function Report([string]$Name, [bool]$Good, [string]$Detail) {
    if ($Good) { Write-Host "[OK]      $Name - $Detail" -ForegroundColor Green }
    else { Write-Host "[MISSING] $Name - $Detail" -ForegroundColor Yellow; $script:missing++ }
}
Write-Host ''
Write-Host 'SPARK - Windows setup check' -ForegroundColor Cyan
Write-Host 'This checks tools only. It does not install anything.'
Write-Host ''
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    $v = (& node --version).Trim()
    $major = [int](($v -replace '^v','').Split('.')[0])
    Report 'Node.js' ($major -ge 22) "$v (22 or newer recommended for this setup)"
} else { Report 'Node.js' $false 'Install Node.js LTS, then reopen VS Code.' }
Report 'npm' ([bool](Get-Command npm.cmd -ErrorAction SilentlyContinue)) 'Normally installed with Node.js.'
Report 'Git' ([bool](Get-Command git -ErrorAction SilentlyContinue)) 'Install Git for Windows and enable command-line use.'
$cmake = Get-Command cmake -ErrorAction SilentlyContinue
if ($cmake) {
    $versionLine = (& cmake --version | Select-Object -First 1)
    $valid = $false
    if ($versionLine -match '(\d+\.\d+\.\d+)') { $valid = ([version]$Matches[1] -ge [version]'3.24.0') }
    Report 'CMake' $valid "$versionLine (3.24+ required)"
} else { Report 'CMake' $false 'Install CMake 3.24+ and add it to PATH.' }
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
$vs = $null
if (Test-Path $vswhere) {
    $vs = & $vswhere -latest -products '*' -version '[17.0,18.0)' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
}
Report 'VS 2022 C++ tools' (-not [string]::IsNullOrWhiteSpace(($vs -join ''))) 'Desktop development with C++, MSVC v143. Also select a Windows SDK in the installer.'
$runtime = $false
foreach ($base in @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA)) {
    if ($base -and (Test-Path (Join-Path $base 'Microsoft/EdgeWebView/Application/*/msedgewebview2.exe'))) { $runtime = $true }
}
Report 'WebView2 Runtime' $runtime 'Detected by executable location; install Evergreen Runtime x64 if missing. The SDK is separate.'
Write-Host ''
Write-Host 'To try React only, you need Node.js + npm. The remaining tools are for the native plugin build.'
Write-Host 'Open START-HERE.md for the next step. You can copy this report back into the chat.'
Write-Host ''
if ($script:missing -gt 0) { exit 1 }
exit 0
