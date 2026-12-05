param(
    [switch]$SignedRelease,
    [ValidatePattern('^[A-Fa-f0-9]{40}$')]
    [string]$CertificateThumbprint,
    [string]$TimestampUrl = "http://timestamp.digicert.com"
)

$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

if ($env:OS -ne "Windows_NT") { throw "Build this installer on Windows." }
$signTool = $null
if ($SignedRelease) {
    if (!$CertificateThumbprint) { throw "SignedRelease requires CertificateThumbprint from the current user's certificate store." }
    if ($TimestampUrl -notmatch '^https?://[A-Za-z0-9./:_-]+$') { throw "Invalid timestamp URL." }
    $signTool = (Get-Command signtool.exe -ErrorAction Stop).Source
}

function Sign-ReleaseFile([string]$Path) {
    & $signTool sign /sha1 $CertificateThumbprint /fd SHA256 /tr $TimestampUrl /td SHA256 $Path
    if ($LASTEXITCODE -ne 0) { throw "Signing failed: $Path" }
    & $signTool verify /pa /all /tw $Path
    if ($LASTEXITCODE -ne 0) { throw "Signature verification failed: $Path" }
}

# Publish only after every build and verification step succeeds.
$stage = Join-Path $PSScriptRoot "build\windows-installer"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item $stage -ItemType Directory -Force | Out-Null

if (!(Test-Path ".venv\Scripts\python.exe")) {
    python -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw "Creating the build environment failed." }
}

.\.venv\Scripts\python.exe -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new installer was published." }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt pyinstaller waitress pillow
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new installer was published." }

.\.venv\Scripts\python.exe prepare_assets.py
if ($LASTEXITCODE -ne 0) { throw "Asset generation failed." }

.\.venv\Scripts\pyinstaller.exe --clean --noconfirm ModbusUtility.spec
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new installer was published." }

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

if ($SignedRelease) { Sign-ReleaseFile "dist\ModbusUtility\ModbusUtility.exe" }

$compilerArgs = @("/O$stage")
if ($SignedRelease) {
    # Inno signs both setup and its embedded uninstaller with this command.
    $signCommand = '"' + $signTool + '" sign /sha1 ' + $CertificateThumbprint + ' /fd SHA256 /tr ' + $TimestampUrl + ' /td SHA256 $f'
    $compilerArgs += "/DSignedRelease"
    $compilerArgs += "/Srelease=$signCommand"
}
& $iscc @compilerArgs installer_windows.iss
if ($LASTEXITCODE -ne 0) { throw "Build step failed; no new installer was published." }

$fileName = "ModbusUtilitySetup-Windows.exe"
if (!$SignedRelease) { $fileName = "ModbusUtilitySetup-Windows-UNSIGNED.exe" }
$builtInstaller = Join-Path $stage "ModbusUtilitySetup-Windows.exe"
if ($SignedRelease) {
    & $signTool verify /pa /all /tw $builtInstaller
    if ($LASTEXITCODE -ne 0) { throw "Installer signature verification failed." }

}
New-Item "release" -ItemType Directory -Force | Out-Null
$installerPath = Join-Path "release" $fileName
Copy-Item $builtInstaller $installerPath -Force
$hash = (Get-FileHash $installerPath -Algorithm SHA256).Hash.ToLowerInvariant()
"$hash  $fileName" | Set-Content "$installerPath.sha256" -Encoding ascii
Write-Host "Installer created: $installerPath"
Write-Host "SHA256: $installerPath.sha256"
if (!$SignedRelease) { Write-Warning "Unsigned testing build. Use -SignedRelease for publisher-verified distribution." }
