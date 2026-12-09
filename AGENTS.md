# Desktop Cities development guide

- Communicate in English. Desktop Cities runs offline in a native Windows host with an HTML wallpaper.
- Keep preset entry pages, thumbnails and preset-specific assets under `prototype/packs/<preset>/`. Shared simulation and styles live under `prototype/`. Update the catalog and installer allowlist when adding pack files.
- Keep window bounds and icon tracking local. The host does not inspect the titles or contents of other apps.
- Build from the workspace root with `powershell -ExecutionPolicy Bypass -File host\build.ps1`. The executable is `host/bin/DesktopCities.exe`. The build uses the checked-in WebView2 SDK without downloads.
- Scene edits reload from the local filesystem. Native host changes require a rebuild.
- Preserve the original licensing and attribution in LICENSE, NOTICE, THIRD_PARTY_NOTICES.md, and TRADEMARKS.md.
