# ci/set-secrets.ps1: copies GitHub Actions secrets to the Popuri app repositories with gh.
#
# Keep one file per secret in a folder OUTSIDE every repository (e.g. $HOME\popuri-secrets), the
# file named like the secret (WEB_DEPLOY_SSH_KEY, EXPO_TOKEN, ...). Only the files present are
# set, only on the repositories that use them (see README.md). Values never reach the console.
#
#   .\set-secrets.ps1 -Folder $HOME\popuri-secrets            # every app repository
#   .\set-secrets.ps1 -Folder $HOME\popuri-secrets -Repos beatmatched

param(
  [Parameter(Mandatory = $true)][string]$Folder,
  [string[]]$Repos,
  [string]$Owner = "CyrilGendarme"
)

$web = @("WEB_DEPLOY_SSH_KEY")
$desktop = @("WIN_CSC_LINK", "WIN_CSC_KEY_PASSWORD", "MAC_CSC_LINK", "MAC_CSC_KEY_PASSWORD",
  "APPLE_ID", "APPLE_APP_SPECIFIC_PASSWORD", "APPLE_TEAM_ID", "MSSTORE_TENANT_ID", "MSSTORE_SELLER_ID",
  "MSSTORE_CLIENT_ID", "MSSTORE_CLIENT_SECRET")
$mobile = @("EXPO_TOKEN", "GOOGLE_PLAY_SERVICE_ACCOUNT_JSON", "ASC_API_KEY_P8", "ASC_KEY_ID", "ASC_ISSUER_ID")
# Per app (product ids differ per app): put them in a subfolder named like the repository,
# e.g. popuri-secrets\beatmatched\MSSTORE_PRODUCT_ID, ...\ASC_APP_ID
$perApp = @("MSSTORE_PRODUCT_ID", "MSSTORE_IDENTITY_NAME", "MSSTORE_PUBLISHER", "MSSTORE_PUBLISHER_DISPLAY_NAME",
  "ASC_APP_ID", "FOLLOWED_DEPLOY_KEY", "POPURI_KIT_TOKEN")

$targets = [ordered]@{
  "live-voice-enhancer"                  = $web + $desktop + $mobile
  "voice-to-midi-notes"                  = $web + $desktop
  "track-to-something"                   = $desktop + $mobile
  "Followed"                             = $desktop + $mobile
  "beatmatched"                          = $web + $desktop + $mobile
  "easy-45-to-33"                        = $web + $desktop
  "DJControl-Inpulse-200-Mk2-to-Rekordbox" = $desktop
  "digger-helper"                        = $mobile
}

foreach ($repo in $targets.Keys) {
  if ($Repos -and $Repos -notcontains $repo) { continue }
  $names = $targets[$repo] + $perApp
  $set = 0
  foreach ($name in $names) {
    # A file in the repository's subfolder wins; shared secrets may also sit in the folder itself
    $file = Join-Path (Join-Path $Folder $repo) $name
    if (-not (Test-Path $file)) {
      if ($perApp -contains $name -and $name -ne "POPURI_KIT_TOKEN") { continue }
      $file = Join-Path $Folder $name
      if (-not (Test-Path $file)) { continue }
    }
    Get-Content -Raw $file | gh secret set $name -R "$Owner/$repo"
    if ($LASTEXITCODE -eq 0) { Write-Host "$repo  $name set"; $set++ } else { Write-Warning "$repo  $name failed" }
  }
  if ($set -eq 0) {
    Write-Warning "$repo  nothing set: no file named like a secret in $Folder or $(Join-Path $Folder $repo) (expected names: $($names -join ', '))"
  }
}
