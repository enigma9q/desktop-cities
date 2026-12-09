# Desktop Cities

Desktop Cities is a native Windows app that runs animated pixel-art wallpapers behind your desktop icons. Packs range from medieval towns and farms to night skylines, highways, and islands. Some scenes react to the edges of open windows using local window bounds. The app does not read window titles or contents.

## Build and run

From PowerShell in the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File host\build.ps1
.\host\bin\DesktopCities.exe
```

The 64-bit Windows host uses the Microsoft Edge WebView2 Runtime. The SDK files used to compile are included and checksum-verified. The wallpaper runs offline. The installer build can download its build tools and the WebView2 bootstrapper.

Select a pack and display in Settings, then choose **Apply**. The app is accessible from the Windows system tray.

## Browser preview

Run `node prototype/serve.mjs` and open [the local preview](http://127.0.0.1:5178/settings.html). Browser preview shows the artwork and animations. Windows integration is provided by the native host.

## Credits and license

Desktop Cities builds on [Deskland by BLEZZ0102 and the Deskland contributors](https://github.com/BLEZZ0102/Deskland). This is an independent derivative.

OpenAI Codex assisted with development, documentation, and artwork integration. Some bundled artwork was created with generative tools.

Project source and included theme assets are distributed under [GPL-3.0](LICENSE). See [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.md), and [trademark notices](TRADEMARKS.md).
