param(
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$Digest,
 [Parameter(Mandatory)][string]$KeyDirectory
)
$ErrorActionPreference="Stop"
$secret=Get-Content -LiteralPath (Join-Path $KeyDirectory "key-password.dpapi") -Raw | ConvertTo-SecureString
$cert=[System.Security.Cryptography.X509Certificates.X509Certificate2]::new((Join-Path $KeyDirectory "pace-release.p12"),$secret,[Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet)
if($cert.GetCertHashString([Security.Cryptography.HashAlgorithmName]::SHA256) -ne "6d2b7819ebeb4202d4bae7d70b4402445a8c3947aea28d9b01d758b8d32ccf94"){throw "Unexpected signing certificate"}
$rsa=[Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
$buffer=[IO.MemoryStream]::new()
$writer=[IO.BinaryWriter]::new($buffer)
try {
 # Fixed Android v2 digest record, public certificate and no extra attributes.
 $writer.Write([int]44)
 $writer.Write([int]40)
 $writer.Write([int]259)
 $writer.Write([int]32)
 $writer.Write([Convert]::FromHexString($Digest))
 $writer.Write([int]($cert.RawData.Length+4))
 $writer.Write([int]$cert.RawData.Length)
 $writer.Write($cert.RawData)
 $writer.Write([int]0)
 $writer.Flush()
 $signature=$rsa.SignData($buffer.ToArray(),[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
 [Convert]::ToBase64String($signature)
} finally {
 $writer.Dispose()
 $rsa.Dispose()
 $cert.Dispose()
 $secret.Dispose()
}
