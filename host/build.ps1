# Build Desktop Cities from source with the C# compiler included in Windows .NET Framework.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$lib = Join-Path $root 'lib'
$sdk = Join-Path $root 'vendor\webview2\1.0.4191.47'
$bin = Join-Path $root 'bin'
New-Item -ItemType Directory -Force $lib, $bin | Out-Null
$assemblies = @(
    @{ Name = 'Microsoft.Web.WebView2.Core.dll'; SHA256 = 'E6F54C8CE208E3797C427D01AD671B47CB25ABC85604753D6EC2546D0FFEF550' },
    @{ Name = 'Microsoft.Web.WebView2.WinForms.dll'; SHA256 = 'CC3D2937C350A4F5E20399855BCAB4FE695A395308FEB2ED67394FAA6A1AE849' },
    @{ Name = 'WebView2Loader.dll'; SHA256 = 'C66E4A92FDC7A216118E43B7A5024EA2200E8C43F9310BF20D96A0084F82C5BC' }
)
foreach ($assembly in $assemblies) {
    $source = Join-Path $sdk $assembly.Name
    if (-not (Test-Path -LiteralPath $source)) { throw "Missing vendored WebView2 SDK file: $($assembly.Name)" }
    $sourceHash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
    if ($sourceHash -cne $assembly.SHA256) { throw "Vendored WebView2 SDK SHA256 mismatch: $($assembly.Name)" }
    $destination = Join-Path $lib $assembly.Name
    if (-not (Test-Path -LiteralPath $destination) -or (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash -cne $assembly.SHA256) {
        Copy-Item -LiteralPath $source -Destination $destination -Force
    }
}
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $csc)) { throw 'The .NET Framework C# compiler was not found. Build on 64-bit Windows.' }
$appVersion = (Get-Content -LiteralPath (Join-Path $root '..\tools\version.json') -Raw | ConvertFrom-Json).version
if ($appVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid application version.' }
$versionSource = Join-Path $bin 'DesktopCities-version.cs'
$versionText = @"
using System.Reflection;
[assembly: AssemblyTitle("Desktop Cities")]
[assembly: AssemblyProduct("Desktop Cities")]
[assembly: AssemblyVersion("$appVersion.0")]
[assembly: AssemblyFileVersion("$appVersion.0")]
[assembly: AssemblyCopyright("Copyright 2026 Desktop Cities authors")]
"@
[IO.File]::WriteAllText($versionSource, $versionText, (New-Object Text.UTF8Encoding($false)))
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32manifest:"$root\app.manifest" `
    /win32icon:"$root\PetMePlease.ico" `
    /out:"$bin\DesktopCities.exe" `
    /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll `
    /r:"$lib\Microsoft.Web.WebView2.Core.dll" /r:"$lib\Microsoft.Web.WebView2.WinForms.dll" `
    "$root\DesktopHost.cs" "$root\Themes.cs" "$root\IslandWindowOverlay.cs" "$root\SkylineAirportOverlay.cs" "$root\SlateWindowOverlay.cs" "$root\BarnWindowOverlay.cs" "$root\HighwayWindowOverlay.cs" "$root\PlayMode.cs" "$versionSource"
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
foreach ($assembly in $assemblies) { Copy-Item -LiteralPath (Join-Path $lib $assembly.Name) -Destination $bin -Force }
Copy-Item -LiteralPath (Join-Path $root 'PetMePlease.ico') -Destination (Join-Path $bin 'PetMePlease.ico') -Force
Write-Host "Build complete: $bin\DesktopCities.exe"
