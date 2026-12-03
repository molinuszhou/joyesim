[CmdletBinding()]
param([string]$JavaHome)
. "$PSScriptRoot/Release-Common.ps1"
$javaHomePath = Get-ProjectJavaHome $JavaHome
$keytool = Join-Path $javaHomePath 'bin/keytool.exe'
$directory = Join-Path $ProjectRoot '.signing'
$keyFile = Join-Path $directory 'joyesim-upload.p12'
$propertiesFile = Join-Path $directory 'signing.properties'

if ((Test-Path $keyFile) -or (Test-Path $propertiesFile)) {
    if (-not ((Test-Path $keyFile) -and (Test-Path $propertiesFile))) {
        throw 'Partial signing files exist. Restore the matching backup; existing files will NOT be overwritten.'
    }
    $existing = Read-SigningProperties
    $oldPassword = $env:JOYESIM_KEYTOOL_PASSWORD
    try {
        $env:JOYESIM_KEYTOOL_PASSWORD = $existing.storePassword
        Invoke-Checked $keytool @('-list', '-keystore', $keyFile, '-storetype', 'PKCS12', '-storepass:env', 'JOYESIM_KEYTOOL_PASSWORD', '-alias', $existing.keyAlias)
    } finally { $env:JOYESIM_KEYTOOL_PASSWORD = $oldPassword }
    Write-Host 'Existing upload key validated and reused; no key was regenerated.'
    return
}

New-Item -ItemType Directory -Force $directory | Out-Null
# NTFS ACL: only this Windows account and SYSTEM can access the private files.
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = New-Object Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true, $false)
$acl.SetOwner($sid)
foreach ($principal in @($sid, (New-Object Security.Principal.SecurityIdentifier('S-1-5-18')))) {
    $rule = New-Object Security.AccessControl.FileSystemAccessRule($principal, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.AddAccessRule($rule)
}
Set-Acl -Path $directory -AclObject $acl

$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
$password = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
$oldPassword = $env:JOYESIM_KEYTOOL_PASSWORD
try {
    $env:JOYESIM_KEYTOOL_PASSWORD = $password
    Invoke-Checked $keytool @('-genkeypair', '-noprompt', '-keystore', $keyFile, '-storetype', 'PKCS12', '-alias', 'joyesim-upload', '-keyalg', 'RSA', '-keysize', '3072', '-sigalg', 'SHA256withRSA', '-validity', '10000', '-dname', 'CN=JoyeSIM Upload, O=JoyelleAsia', '-storepass:env', 'JOYESIM_KEYTOOL_PASSWORD', '-keypass:env', 'JOYESIM_KEYTOOL_PASSWORD')
    $content = @('# PRIVATE: back up together with joyesim-upload.p12; never commit.', 'storeFile=.signing/joyesim-upload.p12', "storePassword=$password", 'keyAlias=joyesim-upload', "keyPassword=$password", '') -join "`n"
    [IO.File]::WriteAllText($propertiesFile, $content, (New-Object Text.UTF8Encoding($false)))
    Invoke-Checked $keytool @('-exportcert', '-rfc', '-keystore', $keyFile, '-storetype', 'PKCS12', '-storepass:env', 'JOYESIM_KEYTOOL_PASSWORD', '-alias', 'joyesim-upload', '-file', (Join-Path $directory 'upload-certificate.pem'))
    Invoke-Checked $keytool @('-list', '-v', '-keystore', $keyFile, '-storetype', 'PKCS12', '-storepass:env', 'JOYESIM_KEYTOOL_PASSWORD', '-alias', 'joyesim-upload')
    Write-Host "Upload key created in $directory. Password is stored ONLY in the protected local signing.properties."
    Write-Host 'Back up this directory securely offline. Never regenerate the key for app updates.'
} finally {
    $env:JOYESIM_KEYTOOL_PASSWORD = $oldPassword
    $password = $null
    [Array]::Clear($bytes, 0, $bytes.Length)
}
