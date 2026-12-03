Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path $PSScriptRoot -Parent

function Get-ProjectJavaHome([string]$Requested) {
    $candidates = @()
    if ($Requested) { $candidates += $Requested }
    if ($env:JOYESIM_JAVA_HOME) { $candidates += $env:JOYESIM_JAVA_HOME }
    $gradleProperties = Join-Path $ProjectRoot 'gradle.properties'
    if (Test-Path $gradleProperties) {
        foreach ($line in [IO.File]::ReadAllLines($gradleProperties)) {
            if ($line -match '^\s*org\.gradle\.java\.home\s*=\s*(.+)$') {
                $candidates += $Matches[1].Trim().Replace('\:', ':').Replace('\\', '\')
            }
        }
    }
    if ($env:JAVA_HOME) { $candidates += $env:JAVA_HOME }
    $jdks = Join-Path $env:USERPROFILE '.jdks'
    if (Test-Path $jdks) { $candidates += @(Get-ChildItem $jdks -Directory | ForEach-Object { $_.FullName }) }
    $candidates += 'C:\Program Files\Android\Android Studio\jbr'
    foreach ($candidate in $candidates) {
        $java = Join-Path $candidate 'bin/java.exe'
        if (-not (Test-Path $java)) { continue }
        $oldPreference = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        $version = (& $java -version 2>&1 | Out-String)
        $ErrorActionPreference = $oldPreference
        if ($version -match 'version "(17|21)\.') { return (Resolve-Path $candidate).Path }
        if ($Requested -and $candidate -eq $Requested) { throw 'Use JDK 17 or 21 for this Gradle version; system Java remains unchanged.' }
    }
    throw 'JDK 17/21 not found. Pass -JavaHome or set JOYESIM_JAVA_HOME for this process only.'
}

function Read-SigningProperties {
    $path = Join-Path $ProjectRoot '.signing/signing.properties'
    if (-not (Test-Path $path)) { throw 'Signing credentials missing. Run scripts/Init-ReleaseKey.ps1 first.' }
    $values = @{}
    foreach ($line in [IO.File]::ReadAllLines($path)) {
        if ($line -match '^\s*([^#!\s][^=]*)=(.*)$') { $values[$Matches[1].Trim()] = $Matches[2].Trim() }
    }
    foreach ($required in @('storeFile', 'storePassword', 'keyAlias', 'keyPassword')) {
        if (-not $values.ContainsKey($required) -or -not $values[$required]) { throw "Missing signing setting: $required" }
    }
    return $values
}

function Invoke-Checked([string]$Executable, [string[]]$Arguments) {
    if (-not (Test-Path $Executable)) { throw "Executable missing: $Executable" }
    $oldPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & $Executable @Arguments
        $exitCode = $LASTEXITCODE
    } finally { $ErrorActionPreference = $oldPreference }
    if ($exitCode -ne 0) { throw "Command failed ($exitCode): $([IO.Path]::GetFileName($Executable))" }
}

function Get-ProjectAndroidSdk {
    $local = Join-Path $ProjectRoot 'local.properties'
    if (Test-Path $local) {
        foreach ($line in [IO.File]::ReadAllLines($local)) {
            if ($line -match '^sdk\.dir=(.+)$') {
                $sdk = $Matches[1].Trim().Replace('\:', ':').Replace('\\', '\')
                if (Test-Path $sdk) { return $sdk }
            }
        }
    }
    foreach ($sdk in @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, (Join-Path $env:LOCALAPPDATA 'Android/Sdk'))) {
        if ($sdk -and (Test-Path $sdk)) { return $sdk }
    }
    throw 'Android SDK not found. Set sdk.dir in ignored local.properties.'
}
