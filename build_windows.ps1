$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

if (!(Test-Path ".venv\Scripts\python.exe")) {
    python -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw "Creating the build environment failed." }
}

.\.venv\Scripts\python.exe -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new release ZIP was created." }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt pyinstaller waitress pillow
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new release ZIP was created." }

$iconScript = @"
from PIL import Image
img = Image.open("logo.png")
img.save("logo.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
"@
$iconScript | .\.venv\Scripts\python.exe
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new release ZIP was created." }

.\.venv\Scripts\pyinstaller.exe --clean --noconfirm ModbusUtility.spec
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new release ZIP was created." }

$isccCandidates = @(
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles}\Inno Setup 6\ISCC.exe"
)

$iscc = $isccCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (!$iscc) {
    Write-Host ""
    Write-Host "Inno Setup 6 is required to create the installer."
    Write-Host "Download and install it from: https://jrsoftware.org/isinfo.php"
    Write-Host "After installing Inno Setup, run this script again."
    exit 1
}

& $iscc installer_windows.iss
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new release ZIP was created." }

$installerPath = "release\ModbusUtilitySetup-Windows.exe"
$zipPath = "release\ModbusUtility-Windows-Installer.zip"
if (Test-Path $zipPath) {
    Remove-Item $zipPath
}
Copy-Item "README_USER_WINDOWS.txt" "release\README.txt" -Force
Compress-Archive -Path $installerPath, "release\README.txt" -DestinationPath $zipPath

Write-Host ""
Write-Host "Installer created:"
Write-Host $installerPath
Write-Host ""
Write-Host "User download zip created:"
Write-Host $zipPath
