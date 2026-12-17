param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference="Stop"
if(Test-Path -LiteralPath $Destination){throw 'Choose a new file path for the encrypted backup.'}
$secret=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'key-password.dpapi') -Raw | ConvertTo-SecureString
$cert=[System.Security.Cryptography.X509Certificates.X509Certificate2]::new((Join-Path $PSScriptRoot 'pace-release.p12'),$secret,([Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet -bor [Security.Cryptography.X509Certificates.X509KeyStorageFlags]::Exportable))
$password=Read-Host "Enter a new strong backup password (at least 18 characters). Save it separately" -AsSecureString
$again=Read-Host "Repeat backup password" -AsSecureString
if($password.Length -lt 18 -or [Net.NetworkCredential]::new('',$password).Password -cne [Net.NetworkCredential]::new('',$again).Password){throw "Passwords are short or do not match"}
$bytes=$cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pfx,$password)
$check=[System.Security.Cryptography.X509Certificates.X509Certificate2]::new($bytes,$password,[Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet)
if(!$check.HasPrivateKey -or $check.Thumbprint -ne $cert.Thumbprint){throw 'Verification failed'}
[IO.File]::WriteAllBytes([IO.Path]::GetFullPath($Destination),$bytes)
Write-Output 'Verified encrypted backup created. Keep this file and password separate.'
