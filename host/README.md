# Desktop Cities Windows Host

The C# / .NET Framework and WebView2 host places theme pages beneath the Windows desktop icons.

## Build and Run

```powershell
powershell -ExecutionPolicy Bypass -File host\build.ps1
host\bin\DesktopCities.exe
```

The build uses the C# compiler included with Windows .NET Framework and the checked-in WebView2 SDK files in `host/vendor/`. It does not download dependencies. Generated libraries go to `host/lib/`; the executable is written to `host/bin/`. Both output folders are excluded from source control.

## Command-Line Options

| Option | Behavior |
| --- | --- |
| No arguments | Start the wallpaper; Settings open on the first normal launch, then later launches start in the tray |
| `--autostart` | Start in the background without opening Settings |
| `--offline` | Compatibility option; the host always blocks WebView network resources, external navigation and website launches |
| `--settings` | Open Settings |
| `--menu` | Open the tray menu |
| `--exit` | Exit normally and restore the system wallpaper |
| `--exit-installed` | Installer option: stop only the instance launched from this executable path |

## Behavior and Data

- Themes come from `prototype/themes.json`; only themes marked `ready` can be selected.
- Desktop icon positions are checked every 400 ms and sent to the page only when they change.
- The wallpaper pauses automatically only while a window covers the full primary monitor. Visible window bounds and temporary handles are sent to themes; titles and contents are never read. The host skips itself, invisible windows and cloaked windows. The wallpaper does not take foreground focus. The tray menu can also pause or resume it.
- The host disables WebView background networking, blocks non-local pages and resources, and prevents opening external websites. The local `app.local` virtual host remains available.
- Windows 11 24H2 and later use a layered child window under Progman; earlier versions use WorkerW.
- Only the primary monitor is supported. A Windows slideshow or Spotlight wallpaper may briefly flash when the background changes.
- Settings and logs are stored under `%LOCALAPPDATA%\PetMePlease` in normal mode. Existing Deskland Preview settings are copied across on first launch.
- After the first normal launch, later starts go directly to the system tray. Saving a pack page, `buildings.js` or `city.js` reloads the running scene after a short debounce.
- No account, purchase restoration, automatic update check or store API is included. The app does not check for updates at startup or when Settings opens.
- For isolated testing, set `DESKLAND_PROFILE_DIR` to an absolute path. This uses separate settings, WebView2 data and instance events, skips data migration, and disables startup registration.

## Page Messaging

The Settings page sends `hello`, `set`, `reset`, `theme`, `lang`, `autostart` and sharing messages. The host sends initial settings, icon rectangles and sharing results.

After the theme page sends `ready`, the host sends settings, icon positions and window bounds. It then sends parameter changes, icon changes and pause state. Both views use local virtual hosts; external navigation, downloads and resource requests are blocked.
