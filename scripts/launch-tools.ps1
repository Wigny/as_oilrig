<#
Launches the CS2 Workshop Tools (Hammer) for an addon WITHOUT -gpuraytracing.

Why: the Workshop Tools launcher always adds -gpuraytracing, which forces Vulkan ray
tracing. On Intel Iris Xe this times out the GPU (Windows TDR 0x141) and crashes with
VK_ERROR_DEVICE_LOST. Steam launch options such as -dx11 are ignored by that launcher.

Usage:  pwsh scripts/launch-tools.ps1 [-Addon as_oilrig] [-Map as_oilrig] [-Renderer dx11|vulkan]
#>
param(
    [string]$Addon = 'as_oilrig',
    [string]$Map = '',
    [ValidateSet('dx11', 'vulkan')][string]$Renderer = 'dx11'
)

$steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).SteamPath
if (-not $steam) { $steam = 'C:/Program Files (x86)/Steam' }
$exe = Join-Path $steam 'steamapps/common/Counter-Strike Global Offensive/game/bin/win64/cs2.exe'
if (-not (Test-Path $exe)) { throw "cs2.exe not found at $exe" }

$cliArgs = @('-addon', $Addon, '-tools', '-steam', '-retail', "-$Renderer")
if ($Map) { $cliArgs += @('-asset', "maps\$Map.vmap") }

Write-Host "Starting: $exe $($cliArgs -join ' ')"
Start-Process -FilePath $exe -ArgumentList $cliArgs
