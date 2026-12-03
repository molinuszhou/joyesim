[CmdletBinding()]
param([string]$JavaHome, [switch]$SkipTests)
. "$PSScriptRoot/Release-Common.ps1"
$javaHomePath = Get-ProjectJavaHome $JavaHome
& "$PSScriptRoot/Init-ReleaseKey.ps1" -JavaHome $javaHomePath
$credentials = Read-SigningProperties
$oldJavaHome = $env:JAVA_HOME
$oldPath = $env:PATH
$oldPassword = $env:JOYESIM_KEYTOOL_PASSWORD
Push-Location $ProjectRoot
try {
    $env:JAVA_HOME = $javaHomePath
    $env:PATH = "$javaHomePath/bin;$oldPath"
    $gradle = Join-Path $PSScriptRoot 'Invoke-Gradle.bat'
    if (-not (Test-Path $gradle)) { throw 'scripts/Invoke-Gradle.bat missing. Restore the checked-in release launcher.' }
    if (-not (Test-Path 'app/src/main/assets/assets/joyesim-android.js')) { throw 'Prebuilt H5 assets missing.' }
    # Disable configuration cache for signing runs so passwords are not serialized there.
    $arguments = @("-Dorg.gradle.java.home=$javaHomePath", '--no-configuration-cache', '--no-daemon', '--max-workers=2', ':app:bundleRelease', ':app:assembleRelease')
    if (-not $SkipTests) { $arguments += ':app:testReleaseUnitTest' }
    Invoke-Checked $gradle $arguments

    $apk = Join-Path $ProjectRoot 'app/build/outputs/apk/release/app-release.apk'
    $aab = Join-Path $ProjectRoot 'app/build/outputs/bundle/release/app-release.aab'
    foreach ($artifact in @($apk, $aab)) {
        if (-not (Test-Path $artifact) -or (Get-Item $artifact).Length -eq 0) { throw "Release artifact missing: $artifact" }
    }
    $sdk = Get-ProjectAndroidSdk
    $tools = @(Get-ChildItem (Join-Path $sdk 'build-tools') -Directory | Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' } | Sort-Object { [version]$_.Name } -Descending)
    if ($tools.Count -eq 0) { throw 'Android build-tools missing.' }
    $buildTools = $tools[0].FullName
    $output = Join-Path $ProjectRoot 'release-output'
    New-Item -ItemType Directory -Force $output | Out-Null

    $env:JOYESIM_KEYTOOL_PASSWORD = $credentials.storePassword
    $keytool = Join-Path $javaHomePath 'bin/keytool.exe'
    $oldPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $certText = (& $keytool '-J-Duser.language=en' '-printcert' '-file' (Join-Path $ProjectRoot '.signing/upload-certificate.pem') 2>&1 | Out-String)
    $certCode = $LASTEXITCODE
    $ErrorActionPreference = $oldPreference
    if ($certCode -ne 0 -or $certText -notmatch 'SHA256:\s*([A-Fa-f0-9:]+)') { throw 'Cannot read upload certificate fingerprint.' }
    $fingerprint = $Matches[1].Replace(':', '').ToLowerInvariant()

    $ErrorActionPreference = 'Continue'
    $apkVerification = (& (Join-Path $buildTools 'apksigner.bat') verify --verbose --print-certs $apk 2>&1 | Out-String)
    $apkCode = $LASTEXITCODE
    $ErrorActionPreference = $oldPreference
    [IO.File]::WriteAllText((Join-Path $output 'apk-signature.txt'), $apkVerification)
    # SDK 36 uses "Signer #1"; SDK 37 can use "V3.0 Signer:".
    if ($apkCode -ne 0 -or $apkVerification -notmatch '(?m)^[^\r\n]*certificate SHA-256 digest:\s*([a-fA-F0-9]+)' -or $Matches[1].ToLowerInvariant() -ne $fingerprint) { throw 'APK signature verification or upload-certificate comparison failed.' }
    Invoke-Checked (Join-Path $buildTools 'zipalign.exe') @('-c', '-P', '16', '-v', '4', $apk)

    $ErrorActionPreference = 'Continue'
    $aabVerification = (& (Join-Path $javaHomePath 'bin/jarsigner.exe') '-J-Duser.language=en' '-verify' '-verbose' '-certs' $aab 2>&1 | Out-String)
    $aabCode = $LASTEXITCODE
    $aabCertificate = (& $keytool '-J-Duser.language=en' '-printcert' '-jarfile' $aab 2>&1 | Out-String)
    $aabCertificateCode = $LASTEXITCODE
    $ErrorActionPreference = $oldPreference
    [IO.File]::WriteAllText((Join-Path $output 'aab-signature.txt'), $aabVerification)
    if ($aabCode -ne 0 -or $aabVerification -notmatch 'jar verified\.' -or $aabVerification -match 'unsigned entries') { throw 'AAB JAR signature verification failed.' }
    if ($aabCertificateCode -ne 0 -or $aabCertificate -notmatch 'SHA256:\s*([A-Fa-f0-9:]+)' -or $Matches[1].Replace(':', '').ToLowerInvariant() -ne $fingerprint) { throw 'AAB signing certificate does not match the local upload certificate.' }

    $badging = (& (Join-Path $buildTools 'aapt.exe') dump badging $apk | Out-String)
    if ($LASTEXITCODE -ne 0 -or $badging -notmatch "package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'") { throw 'Cannot read APK application metadata.' }
    $applicationId = $Matches[1]
    $versionCode = $Matches[2]
    $versionName = $Matches[3]
    if ($applicationId -ne 'com.joyelleasia.esim') { throw "Unexpected package name: $applicationId" }
    if ($badging -match 'application-debuggable') { throw 'Release APK must not be debuggable.' }
    [IO.File]::WriteAllText((Join-Path $output 'apk-metadata.txt'), $badging)

    $bundletool = Join-Path $ProjectRoot '.tools/bundletool.jar'
    if (Test-Path $bundletool) {
        Invoke-Checked (Join-Path $javaHomePath 'bin/java.exe') @('-jar', $bundletool, 'validate', "--bundle=$aab")
        $manifest = (& (Join-Path $javaHomePath 'bin/java.exe') -jar $bundletool dump manifest "--bundle=$aab" --module=base | Out-String)
        if ($LASTEXITCODE -ne 0) { throw 'Cannot read AAB manifest.' }
        [xml]$manifestXml = $manifest
        if ($manifestXml.manifest.package -ne $applicationId) { throw 'AAB application ID differs from APK.' }
        if ($manifestXml.manifest.GetAttribute('versionCode', 'http://schemas.android.com/apk/res/android') -ne $versionCode) { throw 'AAB version differs from APK.' }
        [IO.File]::WriteAllText((Join-Path $output 'aab-manifest.xml'), $manifest)
    }
    $prefix = "JoyeSIM-$versionName-$versionCode"
    $finalAab = Join-Path $output "$prefix-release.aab"
    $finalApk = Join-Path $output "$prefix-local-test.apk"
    Copy-Item $aab $finalAab -Force
    Copy-Item $apk $finalApk -Force
    $report = [ordered]@{
        applicationId = $applicationId
        versionName = $versionName
        versionCode = [int]$versionCode
        javaHome = $javaHomePath
        buildTools = (Split-Path $buildTools -Leaf)
        uploadCertificateSha256 = $fingerprint
        generatedAt = (Get-Date).ToString('o')
        aabSha256 = (Get-FileHash $finalAab -Algorithm SHA256).Hash.ToLowerInvariant()
        apkSha256 = (Get-FileHash $finalApk -Algorithm SHA256).Hash.ToLowerInvariant()
        unitTestsRun = (-not $SkipTests.IsPresent)
        bundletoolValidated = (Test-Path $bundletool)
        apk = $finalApk
        aab = $finalAab
    }
    [IO.File]::WriteAllText((Join-Path $output 'release-report.json'), ($report | ConvertTo-Json), (New-Object Text.UTF8Encoding($false)))
    Write-Host "Verified signed AAB: $finalAab"
    Write-Host "Verified signed local test APK: $finalApk"
    Write-Host 'This APK is signed with the upload key. Google Play may use a different app-signing key; those installations cannot update each other directly.'
} finally {
    Pop-Location
    $env:JAVA_HOME = $oldJavaHome
    $env:PATH = $oldPath
    $env:JOYESIM_KEYTOOL_PASSWORD = $oldPassword
}
