#requires -Version 5.1
param(
 [string]$KeyDirectory = (Join-Path $HOME 'Documents\Codex\2026-12-17\new-chat\PaceSigning'),
 [long]$RunId = 0,
 [string]$BackupPath
)
$ErrorActionPreference = 'Stop'
$repo = 'marlonbino/pace'
$environment = 'pace-android'
$endpoint = "repos/$repo/environments/$environment"
$gh = (Get-Command gh -CommandType Application -ErrorAction Stop).Source
function Invoke-PaceGitHub {
 param([string[]]$Arguments)
 $response = & $gh @Arguments
 if ($LASTEXITCODE -ne 0) {throw 'GitHub CLI failed. Verify gh auth status and repository administration access.'}
 return $response
}
function Set-PaceSecret {
 param([string]$Name,[string]$Value)
 $info = [Diagnostics.ProcessStartInfo]::new()
 $info.FileName = $gh
 $info.UseShellExecute = $false
 $info.RedirectStandardInput = $true
 $info.Arguments = "secret set $Name --env $environment --repo $repo"
 $proc = [Diagnostics.Process]::Start($info)
 try {
  $raw=[Text.Encoding]::ASCII.GetBytes($Value)
  $proc.StandardInput.BaseStream.Write($raw,0,$raw.Length)
  [Array]::Clear($raw,0,$raw.Length)
  $proc.StandardInput.Close()
  $proc.WaitForExit()
  if($proc.ExitCode -ne 0){throw "Failed to set $Name"}
 } finally {$proc.Dispose()}
}
if($BackupPath){
 $path=(Resolve-Path -LiteralPath $BackupPath).Path
 $secret=Read-Host 'Encrypted Pace backup password' -AsSecureString
} else {
 $path=Join-Path $KeyDirectory 'pace-release.p12'
 $protected=(Get-Content -LiteralPath (Join-Path $KeyDirectory 'key-password.dpapi') -Raw).Trim()
 try {
  $secret=ConvertTo-SecureString -String $protected -ErrorAction Stop
 } catch {
  if($PSVersionTable.PSEdition -eq 'Core'){
   Write-Host 'Retrying with Windows PowerShell on this computer.'
   & "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -File $PSCommandPath -KeyDirectory $KeyDirectory -RunId $RunId
   exit $LASTEXITCODE
  }
  throw 'Windows could not unlock the protected password. No changes made. Use the original Windows profile or supply -BackupPath with a portable encrypted Pace backup.'
 }
}
$cert = [Security.Cryptography.X509Certificates.X509Certificate2]::new($path,$secret,([Security.Cryptography.X509Certificates.X509KeyStorageFlags]::EphemeralKeySet -bor [Security.Cryptography.X509Certificates.X509KeyStorageFlags]::Exportable))
try {
 $hash=[Security.Cryptography.SHA256]::Create()
 try {$fingerprint=[BitConverter]::ToString($hash.ComputeHash($cert.RawData)).Replace('-','')} finally {$hash.Dispose()}
 if(!$cert.HasPrivateKey -or $fingerprint -ne '6d2b7819ebeb4202d4bae7d70b4402445a8c3947aea28d9b01d758b8d32ccf94'){throw 'Wrong certificate. No secrets changed.'}
 $admin = Invoke-PaceGitHub @('api',"repos/$repo",'--jq','.permissions.admin')
 if($admin -ne 'true'){throw 'Repository admin access required.'}
 $settings = Invoke-PaceGitHub @('api',$endpoint) | ConvertFrom-Json
 if(!$settings.deployment_branch_policy.custom_branch_policies){
  if($settings.deployment_branch_policy -or $settings.protection_rules.Count){throw 'Existing environment protections found. Restrict to main manually, preserving all existing rules.'}
  $null = Invoke-PaceGitHub @('api','-X','PUT',$endpoint,'-F','deployment_branch_policy[protected_branches]=false','-F','deployment_branch_policy[custom_branch_policies]=true')
 }
 $policy = "$endpoint/deployment-branch-policies"
 $rules = Invoke-PaceGitHub @('api',$policy) | ConvertFrom-Json
 if($rules.total_count -eq 0){
  $null = Invoke-PaceGitHub @('api','-X','POST',$policy,'-f','name=main','-f','type=branch')
 }
 $rules = Invoke-PaceGitHub @('api',$policy) | ConvertFrom-Json
 $settings = Invoke-PaceGitHub @('api',$endpoint) | ConvertFrom-Json
 if(!$settings.deployment_branch_policy.custom_branch_policies -or $rules.total_count -ne 1 -or $rules.branch_policies[0].name -cne 'main' -or $rules.branch_policies[0].type -ne 'branch'){throw 'The environment must allow only the main branch.'}
 # Rewrap the SAME signing identity in memory with a separate password for Actions.
 $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
 $buffer=New-Object byte[] 32
 try {$rng.GetBytes($buffer); $password=[BitConverter]::ToString($buffer).Replace('-','')} finally {$rng.Dispose(); [Array]::Clear($buffer,0,32)}
 $bytes = $cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pfx,$password)
 $encoded = [Convert]::ToBase64String($bytes)
 if($encoded.Length -gt 48000){throw 'Archive exceeds the Actions secret size limit.'}
 Set-PaceSecret 'PACE_P12' $encoded
 Set-PaceSecret 'PACE_PASSWORD' $password
 Write-Host 'Pace signing environment configured. Original files unchanged.'
} finally {
 if($bytes){[Array]::Clear($bytes,0,$bytes.Length)}
 $password=$null
 $encoded=$null
 $cert.Dispose()
 $secret.Dispose()
}
if($RunId){
 $run=Invoke-PaceGitHub @('api',"repos/$repo/actions/runs/$RunId") | ConvertFrom-Json
 $head=Invoke-PaceGitHub @('api',"repos/$repo/commits/main",'--jq','.sha')
 if($run.path -ne '.github/workflows/android.yml' -or $run.head_branch -ne 'main' -or $run.head_sha -ne $head -or $run.conclusion -ne 'failure'){throw 'Check the latest Android workflow on main before rerunning.'}
 Invoke-PaceGitHub @('run','rerun',"$RunId",'--failed','-R',$repo)
 Invoke-PaceGitHub @('run','watch',"$RunId",'--exit-status','-R',$repo)
} else {
 Invoke-PaceGitHub @('workflow','run','android.yml','--ref','main','-R',$repo)
}
