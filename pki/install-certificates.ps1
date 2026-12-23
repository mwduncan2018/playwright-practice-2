<#
.SYNOPSIS
Puts the Super Apps users' test certificates into your Windows certificate store, so Edge and
Chrome can sign in to the local Keycloak with them.

.DESCRIPTION
Imports each user's certificate and key from pki\certs\<user>.pfx into Current User > Personal.
Only the user's own certificate goes in: the test CA is never added to the trusted roots.
Super Apps certificates that pki\certs no longer has (after it was made again, or a certificate was
renewed) are removed first, and a certificate that's already there is skipped, so it's safe to run
again at any time.
Needs no admin rights.

.PARAMETER Users
The users to install. All eight if left out.

.PARAMETER Remove
Removes every Super Apps test certificate from Current User > Personal instead.

.PARAMETER Passphrase
The .pfx files' passphrase. Defaults to CERTIFICATE_PASSPHRASE if it's set, else super-apps-test.

.EXAMPLE
.\pki\install-certificates.ps1

.EXAMPLE
.\pki\install-certificates.ps1 -Users standard1, admin1

.EXAMPLE
.\pki\install-certificates.ps1 -Remove

.EXAMPLE
.\pki\install-certificates.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [ValidateSet('admin1', 'admin2', 'admin3', 'admin4', 'standard1', 'standard2', 'standard3', 'standard4')]
    [string[]] $Users = @('admin1', 'admin2', 'admin3', 'admin4', 'standard1', 'standard2', 'standard3', 'standard4'),
    [switch] $Remove,
    [string] $Passphrase
)

$ErrorActionPreference = 'Stop'
$issuerName = 'Super Apps Test CA'
$certificateFolder = Join-Path $PSScriptRoot 'certs'
if (-not $Passphrase) { $Passphrase = if ($env:CERTIFICATE_PASSPHRASE) { $env:CERTIFICATE_PASSPHRASE } else { 'super-apps-test' } }

# Takes a certificate out of the store and deletes its key from Windows' key folders too.
function Remove-UserCertificate($certificate) {
    Remove-Item -Path "Cert:\CurrentUser\My\$($certificate.Thumbprint)" -DeleteKey
}

$store = New-Object System.Security.Cryptography.X509Certificates.X509Store('My', 'CurrentUser')
$store.Open('ReadWrite')
try {
    $installed = @($store.Certificates | Where-Object { $_.Issuer -like "*CN=$issuerName*" })

    if ($Remove) {
        if ($installed.Count -eq 0) { Write-Host 'No Super Apps test certificates are installed.' }
        foreach ($certificate in $installed) {
            if ($PSCmdlet.ShouldProcess($certificate.Subject, 'Remove from Current User > Personal')) {
                Remove-UserCertificate $certificate
                Write-Host "Removed $($certificate.GetNameInfo('SimpleName', $false))"
            }
        }
        return
    }

    if (-not (Test-Path (Join-Path $certificateFolder 'ca.crt'))) {
        throw "There are no certificates in $certificateFolder yet. Run 'docker compose up -d --wait' from the repo root first."
    }
    $currentThumbprints = @(Get-ChildItem $certificateFolder -Filter '*.crt' | Where-Object { $_.Name -ne 'ca.crt' } | ForEach-Object {
        (New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($_.FullName)).Thumbprint
    })

    foreach ($certificate in $installed) {
        if ($currentThumbprints -notcontains $certificate.Thumbprint -and $PSCmdlet.ShouldProcess($certificate.Subject, 'Remove, because pki\certs no longer has it')) {
            Remove-UserCertificate $certificate
            Write-Host "Removed an out-of-date certificate for $($certificate.GetNameInfo('SimpleName', $false))"
        }
    }

    $keyFlags = [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]'UserKeySet, PersistKeySet'
    foreach ($user in $Users) {
        $pfxFile = Join-Path $certificateFolder "$user.pfx"
        $crtFile = Join-Path $certificateFolder "$user.crt"
        if (-not (Test-Path $pfxFile) -or -not (Test-Path $crtFile)) { throw "$user's certificate is missing from $certificateFolder. Run 'docker compose up -d --wait' from the repo root." }

        # The .crt has no key, so checking it saves nothing to Windows' key folders.
        $publicCertificate = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($crtFile)
        if ($store.Certificates.Find('FindByThumbprint', $publicCertificate.Thumbprint, $false).Count -gt 0) {
            Write-Host "Already installed: $user"
            continue
        }
        if (-not $PSCmdlet.ShouldProcess($publicCertificate.Subject, 'Add to Current User > Personal')) { continue }

        # Loading a .pfx with PersistKeySet saves its key, so it's only loaded when it's being installed.
        $pfxContents = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2Collection
        try {
            $pfxContents.Import($pfxFile, $Passphrase, $keyFlags)
        } catch {
            throw "Couldn't open $pfxFile. Is the passphrase right? $($_.Exception.Message)"
        }
        $userCertificate = $pfxContents | Where-Object { $_.HasPrivateKey } | Select-Object -First 1
        $store.Add($userCertificate)
        Write-Host "Installed: $user (valid until $($userCertificate.NotAfter.ToString('yyyy-MM-dd')))"
    }
} finally {
    $store.Close()
}
