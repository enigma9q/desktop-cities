# Third-party notices

## Microsoft Edge WebView2

The Windows host uses the Microsoft Edge WebView2 SDK and WebView2 Runtime. The build uses three SDK files vendored from `Microsoft.Web.WebView2` version `1.0.4191.47`:

- `Microsoft.Web.WebView2.Core.dll`
- `Microsoft.Web.WebView2.WinForms.dll`
- `WebView2Loader.dll`

The SDK files and their license are in `host/vendor/webview2/1.0.4191.47/`. The exact package and license are documented at [NuGet](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4191.47). The package license is reproduced in `host/vendor/webview2/1.0.4191.47/LICENSE.txt`.

These files are covered by Microsoft's license, which permits source and binary redistribution subject to its notice, conditions, and disclaimer. They remain separate from this project's GPL-3.0 license. The WebView2 Runtime is a separate Microsoft component and is not bundled in this repository.

## NSIS

The Windows installer is built with NSIS 3.13. Its portable compiler is downloaded at build time and is not included in the source repository. NSIS and its compression modules retain their respective licenses; see [the NSIS license](https://nsis.sourceforge.io/License). The installer includes the corresponding project source ZIP.