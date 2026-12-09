//
//

using System;
using System.Diagnostics;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

static class Program
{
    public static readonly string ExitEventName = "PetMePleaseHost_Exit" + InstallProfile.Suffix;
    public static readonly string MenuEventName = "PetMePleaseHost_Menu" + InstallProfile.Suffix;
    public static readonly string SettingsEventName = "PetMePleaseHost_Settings" + InstallProfile.Suffix;
    public static bool OfflineMode { get; private set; }

    static void Signal(string name)
    {
        Native.AllowSetForegroundWindow(-1);
        EventWaitHandle ev;
        if (EventWaitHandle.TryOpenExisting(name, out ev)) ev.Set();
    }

    [STAThread]
    static void Main(string[] args)
    {
        // The shipped host is deliberately offline: local pages only, with no external launches.
        OfflineMode = true;
        if (args.Length > 0 && args[0] == "--exit") { Signal(ExitEventName); return; }
        if (args.Length > 0 && args[0] == "--menu") { Signal(MenuEventName); return; }
        if (args.Length > 0 && args[0] == "--settings") { Signal(SettingsEventName); return; }
        if (args.Length > 0 && args[0] == "--exit-installed") { Environment.ExitCode = InstallProfile.StopInstalled(); return; }
        bool fromAutostart = Array.IndexOf(args, "--autostart") >= 0;
        if (fromAutostart) AutoStartCheck.MarkLaunched();
        bool created;
        var mutex = new Mutex(true, "PetMePleaseHost_Singleton" + InstallProfile.Suffix, out created);
        if (!created)
        {
            return;
        }
        Rename.Migrate();
        if (!Native.SetProcessDpiAwarenessContext(new IntPtr(-4))) Native.SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        Application.ThreadException += delegate(object s, ThreadExceptionEventArgs e) { Log.Write("Unhandled exception: " + e.Exception); };
        AppDomain.CurrentDomain.UnhandledException += delegate(object s, UnhandledExceptionEventArgs e) { Log.Write("Fatal exception: " + e.ExceptionObject); };
        string exeDir = AppDomain.CurrentDomain.BaseDirectory;
        string pageDir = Path.GetFullPath(Path.Combine(exeDir, @"..\..\prototype"));
        string attach = "progman";
        bool autostart = false;
        foreach (string a in args)
        {
            if (a == "--legacy") attach = "legacy";
            else if (a == "--defview") attach = "defview";
            else if (a == "--autostart") autostart = true;
            else if (!a.StartsWith("--")) pageDir = a;
        }
        WallpaperForm.AttachMode = attach;
        bool showSettings = !autostart && !File.Exists(Path.Combine(InstallProfile.DataDir, "welcome.shown"));
        Application.Run(new HostContext(pageDir, showSettings));
        GC.KeepAlive(mutex);
    }
}

static class WebViewPolicy
{
    static bool HasLocalOrigin(string value, string host)
    {
        Uri uri;
        return Uri.TryCreate(value, UriKind.Absolute, out uri)
            && uri.Scheme == Uri.UriSchemeHttps
            && string.Equals(uri.Host, host, StringComparison.OrdinalIgnoreCase);
    }

    public static bool IsTrustedPage(string value)
    {
        Uri uri;
        return Uri.TryCreate(value, UriKind.Absolute, out uri)
            && uri.Scheme == Uri.UriSchemeHttps
            && string.Equals(uri.Host, "app.local", StringComparison.OrdinalIgnoreCase)
            && uri.AbsolutePath.EndsWith(".html", StringComparison.OrdinalIgnoreCase);
    }

    static bool IsLocalResource(string value)
    {
        Uri uri;
        if (!Uri.TryCreate(value, UriKind.Absolute, out uri)) return false;
        if (uri.Scheme == "data" || uri.Scheme == "blob" || uri.Scheme == "about") return true;
        return HasLocalOrigin(value, "app.local");
    }

    public static void Configure(CoreWebView2 core)
    {
        core.NavigationStarting += delegate(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            if (!IsTrustedPage(e.Uri)) e.Cancel = true;
        };
        core.FrameNavigationStarting += delegate(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            if (!IsTrustedPage(e.Uri)) e.Cancel = true;
        };
        core.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e)
        {
            e.Handled = true;
        };
        core.DownloadStarting += delegate(object sender, CoreWebView2DownloadStartingEventArgs e)
        {
            e.Cancel = true;
        };
        core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
        core.WebResourceRequested += delegate(object sender, CoreWebView2WebResourceRequestedEventArgs e)
        {
            if (IsLocalResource(e.Request.Uri)) return;
            var body = new MemoryStream(new byte[0]);
            e.Response = core.Environment.CreateWebResourceResponse(body, 403, "Blocked", "Content-Type: text/plain\r\n");
        };
    }
}

static class Log
{
    public static readonly string DataDir = InstallProfile.DataDir;
    public static readonly string FilePath = Path.Combine(DataDir, "host.log");

    public static void Write(string msg)
    {
        try
        {
            Directory.CreateDirectory(DataDir);
            File.AppendAllText(FilePath, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + msg + "\r\n");
        }
        catch { }
    }
}

static class Rename
{
    static readonly string[] OldNames = { "DesklandPreview", "HabitatWallpaper" };
    public static void Migrate()
    {
        foreach (string oldName in OldNames)
        {
            string oldDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), oldName);
            try
            {
                if (Directory.Exists(oldDir))
                {
                    Directory.CreateDirectory(Log.DataDir);
                    foreach (string src in Directory.GetFiles(oldDir))
                    {
                        string dst = Path.Combine(Log.DataDir, Path.GetFileName(src));
                        if (!File.Exists(dst)) File.Copy(src, dst, false);
                    }
                    Log.Write("Rename migration: copied data from " + oldDir + " to " + Log.DataDir);
                }
            }
            catch (Exception ex) { Log.Write("Rename migration failed for " + oldDir + ": " + ex.Message); }
            try
            {
                using (RegistryKey k = Registry.CurrentUser.OpenSubKey(HostContext.RunKey, true))
                {
                    if (k != null && k.GetValue(oldName) != null)
                    {
                        k.DeleteValue(oldName, false);
                        k.SetValue(HostContext.RunName, "\"" + Application.ExecutablePath + "\" --autostart");
                        Log.Write("Rename migration: updated the startup entry from " + oldName + " to " + HostContext.RunName);
                    }
                }
            }
            catch (Exception ex) { Log.Write("Rename migration: could not update startup entry " + oldName + ": " + ex.Message); }
        }
        try
        {
            string startup = Environment.GetFolderPath(Environment.SpecialFolder.Startup);
            string oldLink = Path.Combine(startup, "Deskland.lnk"), newLink = Path.Combine(startup, "Desktop Cities.lnk");
            string priorLink = Path.Combine(startup, "Pet Me Please.lnk");
            if (!File.Exists(newLink) && File.Exists(priorLink)) File.Move(priorLink, newLink);
            if (File.Exists(oldLink) && !File.Exists(newLink)) File.Move(oldLink, newLink);
            if (File.Exists(newLink))
            {
                object shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                try
                {
                    object link = shell.GetType().InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { newLink });
                    try
                    {
                        link.GetType().InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, new object[] { Application.ExecutablePath });
                        link.GetType().InvokeMember("Arguments", BindingFlags.SetProperty, null, link, new object[] { "--autostart" });
                        link.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
                    }
                    finally { Marshal.FinalReleaseComObject(link); }
                }
                finally { Marshal.FinalReleaseComObject(shell); }
            }
        }
        catch (Exception ex) { Log.Write("Rename migration: could not update startup shortcut: " + ex.Message); }
    }
}

static class AutoStartCheck
{
    static string LastPath { get { return Path.Combine(Log.DataDir, "autostart.last"); } }
    static string EnabledPath { get { return Path.Combine(Log.DataDir, "autostart.enabled"); } }

    static void Stamp(string path)
    {
        try { Directory.CreateDirectory(Log.DataDir); File.WriteAllText(path, DateTime.UtcNow.Ticks.ToString()); } catch { }
    }
    static DateTime ReadStamp(string path)
    {
        try { return new DateTime(long.Parse(File.ReadAllText(path).Trim()), DateTimeKind.Utc); } catch { return DateTime.MinValue; }
    }
    public static void MarkLaunched() { Stamp(LastPath); }
    public static void MarkEnabled() { Stamp(EnabledPath); }

    public static DateTime LogonTimeUtc()
    {
        IntPtr buf; int bytes;
        if (!Native.WTSQuerySessionInformation(IntPtr.Zero, -1, 24, out buf, out bytes)) return DateTime.MinValue;
        try { return bytes >= 216 ? DateTime.FromFileTimeUtc(Marshal.ReadInt64(buf, 200)) : DateTime.MinValue; }
        catch { return DateTime.MinValue; }
        finally { Native.WTSFreeMemory(buf); }
    }

    public static string SecuritySoftware()
    {
        string[,] known = { { "HipsTray", "Huorong Security" }, { "HipsDaemon", "Huorong Security" }, { "360Tray", "360 Total Security" }, { "360sd", "360 Antivirus" },
                            { "QQPCTray", "Tencent PC Manager" }, { "kxetray", "Kingsoft Antivirus" }, { "2345SafeTray", "2345 Security" } };
        for (int i = 0; i < known.GetLength(0); i++)
            if (Process.GetProcessesByName(known[i, 0]).Length > 0) return known[i, 1];
        return "";
    }

    public static string Detect(bool autoStartOn)
    {
        if (!autoStartOn) return null;
        DateTime logon = LogonTimeUtc();
        if (logon == DateTime.MinValue || (DateTime.UtcNow - logon).TotalMinutes < 3) return null;
        if (ReadStamp(EnabledPath) > logon) return null;
        if (ReadStamp(LastPath) > logon) return null;
        string sw = SecuritySoftware();
        Log.Write("Desktop Cities did not start automatically at sign-in (" + logon.ToLocalTime().ToString("yyyy-MM-dd HH:mm") + ")" + (sw != "" ? "; security software running: " + sw : ""));
        return sw;
    }
}

static class Json
{
    static readonly JavaScriptSerializer S = new JavaScriptSerializer();
    public static object Parse(string s) { return S.DeserializeObject(s); }
    public static string Stringify(object o) { return S.Serialize(o); }
    public static Dictionary<string, object> Obj(params object[] kv)
    {
        var d = new Dictionary<string, object>();
        for (int i = 0; i + 1 < kv.Length; i += 2) d[(string)kv[i]] = kv[i + 1];
        return d;
    }
}

static class Settings
{
    static readonly string FilePath = Path.Combine(Log.DataDir, "settings.json");
    public static readonly int[] MemoryTargets = { 50, 100, 200, 400 };
    public static readonly int[] ResetIntervals = { 5, 10, 20, 30, 45, 60, 120 };
    public static int ResetMinutes = 20;
    public static int MemoryTarget = 200;
    public static string DisplayDevice = "";

    public static Screen SelectedDisplay()
    {
        if (DisplayDevice.Length != 0)
            foreach (var display in Screen.AllScreens)
                if (display.DeviceName == DisplayDevice) return display;
        return Screen.PrimaryScreen;
    }
    public static int Speed = 100;
    public static bool DayNight = true;
    public static string Theme = "builders";
    public static string Lang = "auto";                // "auto" uses the system language; English is the only supported language.
    public static Dictionary<string, Dictionary<string, object>> Params = new Dictionary<string, Dictionary<string, object>>();

    public static void Load()
    {
        try
        {
            if (!File.Exists(FilePath)) return;
            var root = Json.Parse(File.ReadAllText(FilePath, Encoding.UTF8)) as Dictionary<string, object>;
            if (root == null) return;
            object v;
            if (root.TryGetValue("displayDevice", out v) && v is string) DisplayDevice = (string)v;
            if (root.TryGetValue("dayNight", out v) && v is bool) DayNight = (bool)v;
            if (root.TryGetValue("speed", out v) && v is int) Speed = Math.Max(50, Math.Min(200, (int)v));
            if (root.TryGetValue("resetMinutes", out v) && v is int && Array.IndexOf(ResetIntervals, (int)v) >= 0) ResetMinutes = (int)v;
            if (root.TryGetValue("memoryTarget", out v) && v is int && Array.IndexOf(MemoryTargets, (int)v) >= 0)
                MemoryTarget = (int)v;
            if (root.TryGetValue("theme", out v) && v is string) Theme = (string)v;
            if (root.TryGetValue("lang", out v) && v is string) Lang = (string)v;
            if (root.TryGetValue("params", out v) && v is Dictionary<string, object>)
                foreach (var kv in (Dictionary<string, object>)v)
                {
                    var d = kv.Value as Dictionary<string, object>;
                    if (d != null) Params[kv.Key] = d;
                }
            Log.Write("Loaded settings for theme " + Theme);
        }
        catch (Exception ex) { Log.Write("Could not load settings; defaults will be used: " + ex.Message); }
    }

    public static void Save()
    {
        try
        {
            Directory.CreateDirectory(Log.DataDir);
            File.WriteAllText(FilePath, Json.Stringify(Json.Obj("version", 1, "theme", Theme, "lang", Lang, "params", Params, "memoryTarget", MemoryTarget, "speed", Speed, "displayDevice", DisplayDevice, "dayNight", DayNight, "resetMinutes", ResetMinutes)), new UTF8Encoding(false));
        }
        catch (Exception ex) { Log.Write("Could not save settings: " + ex.Message); }
    }

    public static Dictionary<string, object> For(string theme)
    {
        Dictionary<string, object> d;
        if (!Params.TryGetValue(theme, out d)) Params[theme] = d = new Dictionary<string, object>();
        return d;
    }
}

// The application uses English for host menus, dialogs and theme metadata.
static class I18n
{
    public static readonly string[] Supported = { "en" };
    public static string Code = "en", Sys = "en";
    static Dictionary<string, object> cur, en;

    public static string FromCulture(System.Globalization.CultureInfo c) { return "en"; }

    public static void Load(string pageDir, string setting)
    {
        Sys = "en";
        Code = "en";
        en = Read(pageDir);
        cur = en;
        Log.Write("Interface language: English");
    }

    static Dictionary<string, object> Read(string pageDir)
    {
        try
        {
            var root = Json.Parse(File.ReadAllText(Path.Combine(Path.Combine(pageDir, "i18n"), "en.json"), Encoding.UTF8)) as Dictionary<string, object>;
            object h;
            return root != null && root.TryGetValue("host", out h) ? h as Dictionary<string, object> : null;
        }
        catch (Exception ex) { Log.Write("Could not load English strings: " + ex.Message); return null; }
    }

    public static string T(string key, params string[] kv)
    {
        object v = null;
        bool found = cur != null && cur.TryGetValue(key, out v);
        string str = found ? (v as string ?? key) : key;
        for (int i = 0; i + 1 < kv.Length; i += 2) str = str.Replace("{" + kv[i] + "}", kv[i + 1]);
        return str;
    }
}
class HostContext : ApplicationContext
{
    public const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run", RunName = "PetMePlease";
    static readonly MethodInfo ShowTrayMenu =
        typeof(NotifyIcon).GetMethod("ShowContextMenu", BindingFlags.Instance | BindingFlags.NonPublic);

    readonly string pageDir;
    readonly NotifyIcon tray;
    readonly MenuItem pauseItem, autoStartItem, settingsItem, reloadItem, exitItem, playItem;
    readonly PlayModeHook playHook;
    readonly System.Windows.Forms.Timer watch;
    readonly FileSystemWatcher contentWatcher;
    readonly object reloadLock = new object();
    System.Threading.Timer contentReloadTimer;
    readonly EventWaitHandle exitEvent, menuEvent, settingsEvent;
    readonly HotkeyWindow hotkey = new HotkeyWindow();
    readonly Queue<DateTime> restarts = new Queue<DateTime>();
    WallpaperForm form, dead;
    SettingsForm settingsWin;
    DateTime nextStart = DateTime.MaxValue, saveDue = DateTime.MaxValue;
    bool manualPause, exiting;
    string autoStartSw;
    string updateVersion, updateUrl, updateStatus = "", updateError = "";
    double updateProgress = -1;

    public HostContext(string pageDir, bool showSettings)
    {
        this.pageDir = pageDir;
        Log.Write("Starting; page directory: " + pageDir + (showSettings ? "" : " (started at sign-in)"));
        if (showSettings) autoStartSw = AutoStartCheck.Detect(IsAutoStart());
        Settings.Load();
        I18n.Load(pageDir, Settings.Lang);
        exitEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.ExitEventName);
        menuEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.MenuEventName);
        settingsEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.SettingsEventName);

        bool hotkeyOk = hotkey.Register(Native.MOD_CONTROL | Native.MOD_ALT | Native.MOD_NOREPEAT, Keys.H);
        hotkey.Pressed += delegate { ShowMenu(); };
        Log.Write(hotkeyOk ? "Registered Ctrl+Alt+H hotkey" : "Could not register Ctrl+Alt+H; another app may be using it");

        pauseItem = new MenuItem(I18n.T("trayPause"), delegate
        {
            manualPause = !manualPause;
            pauseItem.Checked = manualPause;
            if (form != null) form.SetManualPause(manualPause);
        });
        playHook=new PlayModeHook(QueuePlayClick);
        playItem=new MenuItem("Play mode",delegate {
            int error;
            if(!playHook.SetEnabled(!playHook.Enabled,out error)){
                Log.Write("Could not change Play mode mouse hook: "+error);
                MessageBox.Show("Play mode could not be changed (Windows error "+error+").", "Desktop Cities");
            }
            playItem.Checked=playHook.Enabled;
        });
        autoStartItem = new MenuItem(I18n.T("trayAutostart"), delegate { SetAutoStart(!autoStartItem.Checked); });
        autoStartItem.Checked = IsAutoStart();
        if (autoStartItem.Checked && AutoStartValue() != "")
        {
            try
            {
                if (CreateAutoStartShortcut())
                {
                    DeleteRunAutoStart();
                    Log.Write("Moved startup shortcut to the current user startup folder");
                }
                else if (AutoStartValue().IndexOf("--autostart") < 0)
                    using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RunKey))
                        k.SetValue(RunName, "\"" + Application.ExecutablePath + "\" --autostart");
            }
            catch (Exception ex) { Log.Write("Could not move startup shortcut; keeping the existing startup entry: " + ex.Message); }
        }
        settingsItem = new MenuItem(I18n.T("traySettings"), delegate { OpenSettings(); });
        settingsItem.DefaultItem = true;

        tray = new NotifyIcon();
        tray.Icon = AppIcon.Create();
        tray.Text = "Desktop Cities";
        tray.ContextMenu = new ContextMenu(new[] {
            settingsItem,
            CreateMemoryMenu(),
            playItem,
            pauseItem,
            reloadItem = new MenuItem(I18n.T("trayReload"), delegate { RefreshDesktopAttachment(); }),
            autoStartItem,
            new MenuItem("-"),
            exitItem = new MenuItem(I18n.T("trayExit"), delegate { Exit(); }),
        });
        tray.MouseUp += delegate(object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) ShowMenu(); };
        tray.DoubleClick += delegate { OpenSettings(); };
        tray.Visible = true;
        ShowWelcomeOnce(hotkeyOk);

        watch = new System.Windows.Forms.Timer();
        watch.Interval = 500;
        watch.Tick += delegate { Watch(); };
        watch.Start();
        if (Directory.Exists(pageDir))
        {
            contentWatcher = new FileSystemWatcher(pageDir, "*");
            contentWatcher.IncludeSubdirectories = true;
            contentWatcher.NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.FileName | NotifyFilters.Size;
            FileSystemEventHandler changed = delegate(object sender, FileSystemEventArgs e) { QueueContentReload(e.Name); };
            RenamedEventHandler renamed = delegate(object sender, RenamedEventArgs e) { QueueContentReload(e.Name); };
            contentWatcher.Changed += changed;
            contentWatcher.Created += changed;
            contentWatcher.Deleted += changed;
            contentWatcher.Renamed += renamed;
            contentWatcher.EnableRaisingEvents = true;
        }
        StartForm();
        if (showSettings) OpenSettings();
    }

    void QueuePlayClick(Point point)
    {
        var target=form;
        if(exiting||!playHook.Enabled||target==null||target.IsDisposed||!target.IsHandleCreated)return;
        try {target.BeginInvoke(new Action(delegate {
            if(!exiting&&playHook.Enabled&&form==target&&!target.IsDisposed)target.PostPlayClick(point,()=>!exiting&&playHook.Enabled&&form==target);
        }));} catch(InvalidOperationException) { }
    }

    MenuItem memoryMenu;
    MenuItem CreateMemoryMenu()
    {
        var menu = memoryMenu = new MenuItem("Memory target");
        foreach (int value in Settings.MemoryTargets)
        {
            int target = value;
            var choice = new MenuItem(target + " MB");
            choice.RadioCheck = true;
            choice.Checked = target == Settings.MemoryTarget;
            choice.Click += delegate {
                Settings.MemoryTarget = target;
                foreach (MenuItem item in menu.MenuItems) item.Checked = item == choice;
                Settings.Save();
                if (settingsWin != null) settingsWin.Post(Json.Stringify(Json.Obj("t","usagePreferences","memoryTarget",target)));
                memoryLimited = false;
                nextMemorySample = DateTime.MinValue;
            };
            menu.MenuItems.Add(choice);
        }
        return menu;
    }

    void QueueContentReload(string relativePath)
    {
        if (relativePath == null) return;
        string name = Path.GetFileName(relativePath);
        bool packChange = relativePath.StartsWith("packs" + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
        bool refreshLibrary = packChange || name.Equals("themes.json",StringComparison.OrdinalIgnoreCase);
        if (!refreshLibrary && !(name.Equals("builders.html", StringComparison.OrdinalIgnoreCase)
            || name.Equals("medieval.html", StringComparison.OrdinalIgnoreCase)
            || name.Equals("skyline.html", StringComparison.OrdinalIgnoreCase)
            || name.Equals("skyline.js", StringComparison.OrdinalIgnoreCase)
            || name.Equals("1990s.html", StringComparison.OrdinalIgnoreCase)
            || name.Equals("nineties.js", StringComparison.OrdinalIgnoreCase)
            || name.Equals("city.js", StringComparison.OrdinalIgnoreCase)
            || name.Equals("buildings.js", StringComparison.OrdinalIgnoreCase))) return;
        lock (reloadLock)
        {
            if (contentReloadTimer == null)
                contentReloadTimer = new System.Threading.Timer(delegate
                {
                    try
                    {
                        if (exiting || form == null || form.IsDisposed || !form.IsHandleCreated) return;
                        form.BeginInvoke(new Action(delegate { if (!exiting && form != null && !form.IsDisposed) { if(settingsWin!=null&&settingsWin.Visible)settingsWin.RefreshLibrary(); Log.Write("Reloading scene after local file change"); form.Reload(); } }));
                    }
                    catch (Exception ex) { Log.Write("Could not hot-reload scene: " + ex.Message); }
                }, null, System.Threading.Timeout.Infinite, System.Threading.Timeout.Infinite);
            contentReloadTimer.Change(700, System.Threading.Timeout.Infinite);
        }
    }

    void ApplyTrayTexts()
    {
        settingsItem.Text = I18n.T("traySettings");
        pauseItem.Text = I18n.T("trayPause");
        reloadItem.Text = I18n.T("trayReload");
        autoStartItem.Text = I18n.T("trayAutostart");
        exitItem.Text = I18n.T("trayExit");
    }

    public bool SettingsVisible { get; private set; }

    public void SetSettingsVisible(bool visible)
    {
        if (SettingsVisible == visible) return;
        SettingsVisible = visible;
        if (!exiting && form != null) form.SetDesktopPolling(!visible);
    }

    public void OpenSettings()
    {
        if (exiting) return;
        if (settingsWin == null || settingsWin.IsDisposed)
        {
            settingsWin = new SettingsForm(pageDir, this);
            settingsWin.FormClosed += delegate { settingsWin = null; };
            Log.Write("Opening Settings");
        }
        settingsWin.RefreshLibrary();
        if (settingsWin.WindowState == FormWindowState.Minimized) settingsWin.WindowState = FormWindowState.Normal;
        settingsWin.Show();
        Native.ShowWindow(settingsWin.Handle, Native.SW_RESTORE);
        settingsWin.Activate();
        if (settingsWin.PageReady) SendDisplays();
    }

    static bool UsesDarkTheme()
    {
        try {
            object value = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 1);
            return value is int && (int)value == 0;
        } catch { return false; }
    }

    string SettingsMessage()
    {
        return Json.Stringify(Json.Obj("t", "settings", "v", Settings.For(Settings.Theme), "speed", Settings.Speed, "dark", UsesDarkTheme(), "dayNight", Settings.DayNight, "resetMinutes", Settings.ResetMinutes));
    }

    string UpdateStateMessage()
    {
        return Json.Stringify(Json.Obj("t", "updateState", "version", updateVersion,
            "status", updateStatus, "progress", updateProgress, "error", updateError));
    }

    void PostUpdateState()
    {
        if (settingsWin != null) settingsWin.Post(UpdateStateMessage());
    }

    public void OfferUpdate(string version, string url)
    {
        Uri uri;
        if (string.IsNullOrWhiteSpace(version) || !Uri.TryCreate(url, UriKind.Absolute, out uri) || uri.Scheme != Uri.UriSchemeHttps)
            throw new ArgumentException("Update information must include a version and a valid HTTPS URL");
        updateVersion = version.Trim();
        updateUrl = uri.AbsoluteUri;
        updateStatus = "available";
        updateProgress = -1;
        updateError = "";
        PostUpdateState();
    }

    void SaveSoon() { saveDue = DateTime.Now.AddMilliseconds(600); }

    bool ThemeAllowed(string id)
    {
        return Themes.Allowed(pageDir, id, delegate(string product) { return false; });
    }

    void SendDisplays()
    {
        var devices = new List<object>();
        int index = 0;
        foreach (var display in Screen.AllScreens)
        {
            var bounds = display.Bounds;
            string label = string.Format("Display {0} ({1} × {2}){3}", ++index, bounds.Width, bounds.Height,
                display.Primary ? " · Primary" : "");
            devices.Add(Json.Obj("id", display.DeviceName, "label", label));
        }
        settingsWin.Post(Json.Stringify(Json.Obj("t", "displays", "items", devices,
            "selected", Settings.SelectedDisplay().DeviceName)));
    }

    public string ApplySettings(string id, string device, int speed, int memory, int resetMinutes, bool dayNight, bool autostart)
    {
        string page = ThemeAllowed(id) ? Themes.PageFor(pageDir, id) : null;
        if (page == null) return "This pack is no longer available.";
        var monitor = Array.Find(Screen.AllScreens, screen => screen.DeviceName == device);
        if (monitor == null) return "This display is no longer available.";

        bool themeChanged = Settings.Theme != id;
        bool displayChanged = Settings.DisplayDevice != device;
        if (Settings.MemoryTarget != memory)
        {
            Settings.MemoryTarget = memory;
            for (int i = 0; i < memoryMenu.MenuItems.Count; i++)
                memoryMenu.MenuItems[i].Checked = Settings.MemoryTargets[i] == memory;
            memoryLimited = false;
            nextMemorySample = DateTime.MinValue;
        }
        Settings.Theme = id;
        Settings.DisplayDevice = device;
        Settings.Speed = speed;
        if (Array.IndexOf(Settings.ResetIntervals, resetMinutes) >= 0) Settings.ResetMinutes = resetMinutes;
        Settings.DayNight = dayNight;
        if (IsAutoStart() != autostart) SetAutoStart(autostart);
        Settings.Save();

        if (form != null)
        {
            if (displayChanged) form.RefreshDisplay();
            if (themeChanged) form.LoadPage(page);
            else form.Post(SettingsMessage());
        }
        if (themeChanged) Log.Write("Switched theme: " + id);
        settingsWin.Post(Json.Stringify(Json.Obj("t", "autostart", "v", IsAutoStart())));
        return IsAutoStart() == autostart ? null : "Settings applied. Windows startup could not be updated.";
    }

    public void OnSettingsMessage(string s)
    {
        var m = Json.Parse(s) as Dictionary<string, object>;
        if (m == null || settingsWin == null) return;
        object t;
        m.TryGetValue("t", out t);
        switch (t as string)
        {
            case "usagePreferences":
                object value;
                if (m.TryGetValue("dayNight", out value) && value is bool) Settings.DayNight = (bool)value;
                if (m.TryGetValue("speed",out value) && value is int) Settings.Speed=Math.Max(50,Math.Min(200,(int)value));
                if (m.TryGetValue("resetMinutes",out value) && value is int && Array.IndexOf(Settings.ResetIntervals,(int)value)>=0) Settings.ResetMinutes=(int)value;
                if (m.TryGetValue("memoryTarget",out value) && value is int && Array.IndexOf(Settings.MemoryTargets,(int)value)>=0){
                    Settings.MemoryTarget=(int)value;
                    for(int i=0;i<memoryMenu.MenuItems.Count;i++)memoryMenu.MenuItems[i].Checked=Settings.MemoryTargets[i]==Settings.MemoryTarget;
                    memoryLimited=false;
                    nextMemorySample=DateTime.MinValue;
                }
                SaveSoon();
                if(form!=null)form.Post(SettingsMessage());
                break;
            case "displays":
                SendDisplays();
                break;
            case "display":
                object device;
                if (m.TryGetValue("id", out device) && device is string)
                {
                    foreach (var display in Screen.AllScreens)
                    {
                        if (display.DeviceName != (string)device) continue;
                        Settings.DisplayDevice = display.DeviceName;
                        Settings.Save();
                        if (form != null) form.RefreshDisplay();
                        break;
                    }
                }
                SendDisplays();
                break;
            case "settingsReady":
                settingsWin.PageReady = true;
                break;
            case "hello":
                SendDisplays();
                Rectangle scr = Settings.SelectedDisplay().Bounds;
                settingsWin.Post(Json.Stringify(Json.Obj("t", "init", "theme", Settings.Theme, "params", Settings.Params,
                    "speed", Settings.Speed, "memoryTarget", Settings.MemoryTarget, "dayNight", Settings.DayNight, "resetMinutes", Settings.ResetMinutes,
                    "screen", Json.Obj("w", scr.Width, "h", scr.Height), "autostart", IsAutoStart(),
                    "autostartWarn", autoStartSw != null, "autostartSw", autoStartSw ?? "",
                    "lang", Settings.Lang, "langEff", I18n.Code, "langSys", I18n.Sys)));
                if (updateVersion != null) PostUpdateState();

                break;
            case "set":
            {
                string theme = m["theme"] as string, key = m["key"] as string;
                if (theme == null || key == null) return;
                Settings.For(theme)[key] = m["value"];
                if (theme == Settings.Theme && form != null)
                    form.Post(Json.Stringify(Json.Obj("t", "settings", "v", Json.Obj(key, m["value"]))));
                SaveSoon();
                break;
            }
            case "reset":
            {
                string theme = m["theme"] as string;
                if (theme == null) return;
                Settings.Params.Remove(theme);
                if (theme == Settings.Theme && form != null) form.Post("{\"t\":\"reset\"}");
                SaveSoon();
                Log.Write("Reset settings for theme: " + theme);
                break;
            }
            case "theme":
            {
                string id = m["id"] as string;
                if (id == null || !ThemeAllowed(id))
                {
                    settingsWin.Post(Json.Stringify(Json.Obj("t", "themeChanged", "id", Settings.Theme)));
                    Log.Write("Rejected unauthorized or unknown theme change: " + (id ?? "null"));
                    return;
                }
                string page = Themes.PageFor(pageDir, id);
                if (page == null || id == Settings.Theme) return;
                Settings.Theme = id;
                SaveSoon();
                if (form != null) form.LoadPage(page);
                Log.Write("Switched theme: " + id);
                break;
            }
            case "autostartWarnSeen":
                autoStartSw = null;
                break;
            case "lang":
            {
                object v;
                if (!m.TryGetValue("v", out v) || !(v is string)) return;
                Settings.Lang = (string)v;
                SaveSoon();
                I18n.Load(pageDir, Settings.Lang);
                ApplyTrayTexts();
                settingsWin.Post(Json.Stringify(Json.Obj("t", "lang", "v", Settings.Lang, "eff", I18n.Code, "sys", I18n.Sys)));
                break;
            }
            case "openWebsite":
                if (!Program.OfflineMode) Process.Start("https://deskland.app/");
                break;
            case "updateProgram":
                if (!Program.OfflineMode && updateUrl != null) Process.Start(updateUrl);
                break;
            case "autostart":
                SetAutoStart(m["v"] is bool && (bool)m["v"]);
                settingsWin.Post(Json.Stringify(Json.Obj("t", "autostart", "v", IsAutoStart())));
                break;
        }
    }

    void ShowMenu()
    {
        if (exiting) return;
        autoStartItem.Checked = IsAutoStart();
        if (ShowTrayMenu != null) ShowTrayMenu.Invoke(tray, null);
    }

    void ShowWelcomeOnce(bool hotkeyOk)
    {
        try
        {
            string flag = Path.Combine(Log.DataDir, "welcome.shown");
            if (File.Exists(flag)) return;
            Directory.CreateDirectory(Log.DataDir);
            tray.ShowBalloonTip(10000, I18n.T("welcomeTitle"),
                I18n.T("welcomeBody", "hotkey", hotkeyOk ? I18n.T("welcomeHotkey") : ""), ToolTipIcon.Info);
            File.WriteAllText(flag, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"));
        }
        catch (Exception ex) { Log.Write("Could not show first-run notification: " + ex.Message); }
    }

    static string AutoStartShortcutPath
    {
        get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), "Desktop Cities.lnk"); }
    }

    static object OpenAutoStartShortcut()
    {
        object shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        try
        {
            return shell.GetType().InvokeMember("CreateShortcut", BindingFlags.InvokeMethod,
                null, shell, new object[] { AutoStartShortcutPath });
        }
        finally { Marshal.FinalReleaseComObject(shell); }
    }

    static bool AutoStartShortcutEnabled()
    {
        if (!File.Exists(AutoStartShortcutPath)) return false;
        object link = null;
        try
        {
            link = OpenAutoStartShortcut();
            string target = link.GetType().InvokeMember("TargetPath", BindingFlags.GetProperty,
                null, link, null) as string;
            string arguments = link.GetType().InvokeMember("Arguments", BindingFlags.GetProperty,
                null, link, null) as string;
            return string.Equals(target, Application.ExecutablePath, StringComparison.OrdinalIgnoreCase)
                && arguments != null && arguments.IndexOf("--autostart", StringComparison.OrdinalIgnoreCase) >= 0;
        }
        catch { return false; }
        finally { if (link != null) Marshal.FinalReleaseComObject(link); }
    }

    static bool CreateAutoStartShortcut()
    {
        object link = null;
        try
        {
            link = OpenAutoStartShortcut();
            link.GetType().InvokeMember("TargetPath", BindingFlags.SetProperty,
                null, link, new object[] { Application.ExecutablePath });
            link.GetType().InvokeMember("Arguments", BindingFlags.SetProperty,
                null, link, new object[] { "--autostart" });
            link.GetType().InvokeMember("WorkingDirectory", BindingFlags.SetProperty,
                null, link, new object[] { Path.GetDirectoryName(Application.ExecutablePath) });
            link.GetType().InvokeMember("IconLocation", BindingFlags.SetProperty,
                null, link, new object[] { Application.ExecutablePath + ",0" });
            link.GetType().InvokeMember("Description", BindingFlags.SetProperty,
                null, link, new object[] { "Desktop Cities" });
            link.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
            return File.Exists(AutoStartShortcutPath);
        }
        catch (Exception ex) { Log.Write("Could not create startup-folder shortcut: " + ex.Message); return false; }
        finally { if (link != null) Marshal.FinalReleaseComObject(link); }
    }

    static string AutoStartValue()
    {
        if (InstallProfile.Isolated) return "";
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey))
        {
            string v = k == null ? null : k.GetValue(RunName) as string;
            return v ?? "";
        }
    }

    static void DeleteRunAutoStart()
    {
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey, true))
            if (k != null) k.DeleteValue(RunName, false);
    }

    static bool IsAutoStart()
    {
        return AutoStartShortcutEnabled()
            || AutoStartValue().IndexOf(Application.ExecutablePath, StringComparison.OrdinalIgnoreCase) >= 0;
    }

    void SetAutoStart(bool on)
    {
        if (InstallProfile.Isolated) return;
        try
        {
            if (on)
            {
                bool shortcut = CreateAutoStartShortcut();
                if (shortcut) DeleteRunAutoStart();
                else
                    using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RunKey))
                        k.SetValue(RunName, "\"" + Application.ExecutablePath + "\" --autostart");
                AutoStartCheck.MarkEnabled();
                Log.Write(shortcut ? "Enabled launch at sign-in using the current user startup folder" : "Enabled launch at sign-in using the registry fallback");
            }
            else
            {
                DeleteRunAutoStart();
                if (File.Exists(AutoStartShortcutPath)) File.Delete(AutoStartShortcutPath);
                Log.Write(IsAutoStart() ? "Could not disable launch at sign-in; the startup entry remains" : "Disabled launch at sign-in");
            }
        }
        catch (Exception ex) { Log.Write("Could not configure launch at sign-in: " + ex.Message); }
        autoStartItem.Checked = IsAutoStart();
    }

    bool resetOnNextAttach;

    void RefreshDesktopAttachment()
    {
        if (exiting) return;
        resetOnNextAttach = true;
        var previous = form;
        if (previous != null)
        {
            previous.HandleDestroyed -= OnFormGone;
            form = null;
            previous.Shutdown();
            previous.Dispose();
        }
        restarts.Clear();
        nextStart = DateTime.Now;
    }

    void StartForm()
    {
        nextStart = DateTime.MaxValue;
        if (!ThemeAllowed(Settings.Theme)) Settings.Theme = "builders";
        string page = ThemeAllowed(Settings.Theme) ? Themes.PageFor(pageDir, Settings.Theme) : null;
        if (page == null)
        {
            Log.Write("No available theme could be loaded; retrying in 5 seconds");
            nextStart = DateTime.Now.AddSeconds(5);
            return;
        }
        form = new WallpaperForm(pageDir, page, manualPause);
        form.ResetTownWhenReady = resetOnNextAttach;
        resetOnNextAttach = false;
        form.SetDesktopPolling(!SettingsVisible);
        form.SettingsJson = SettingsMessage;

        form.HandleDestroyed += OnFormGone;
        form.Show();
    }

    void OnFormGone(object sender, EventArgs e)
    {
        var f = (WallpaperForm)sender;
        if (f != form) return;
        form = null;
        dead = f;
        if (exiting) return;
        if (f.Fatal) { Exit(); return; }

        restarts.Enqueue(DateTime.Now);
        while (restarts.Count > 0 && (DateTime.Now - restarts.Peek()).TotalSeconds > 60) restarts.Dequeue();
        if (restarts.Count > 5)
        {
            Log.Write("The wallpaper window was destroyed more than five times in one minute; stopping retries");
            MessageBox.Show(I18n.T("errRebuilt") + "\n\n" + I18n.T("errSeeLog", "path", Log.FilePath), "Desktop Cities");
            Exit();
            return;
        }
        Log.Write("Wallpaper window was destroyed when Explorer rebuilt the wallpaper layer; retrying in 1 second");
        nextStart = DateTime.Now.AddSeconds(1);
    }

    DateTime nextMemorySample=DateTime.MinValue;
    bool memoryLimited;
    void Watch()
    {
        if (dead != null) { try { dead.Dispose(); } catch { } dead = null; }
        if (exitEvent.WaitOne(0)) { Exit(); return; }
        if(form!=null && DateTime.UtcNow>=nextMemorySample){
            nextMemorySample=DateTime.UtcNow.AddSeconds(5);
            long bytes=form.WorkingSetBytes();
            if(bytes>0){
                long target = Settings.MemoryTarget * 1048576L;
                memoryLimited = bytes > target || (memoryLimited && bytes >= target * 9 / 10);
                if(settingsWin!=null&&settingsWin.Visible&&settingsWin.PageReady)settingsWin.Post(Json.Stringify(Json.Obj("t","usage","mb",Math.Round(bytes/1048576.0),"limited",memoryLimited)));
                tray.Text=string.Format("Desktop Cities | {0:F0} MB private{1}",bytes/1048576.0,memoryLimited?" | reduced graphics":"");
                form.Post(Json.Stringify(Json.Obj("t","memory","limited",memoryLimited,"overTarget",bytes > target,"dark",UsesDarkTheme())));
            }
        }
        if (menuEvent.WaitOne(0)) ShowMenu();
        if (settingsEvent.WaitOne(0)) OpenSettings();
        if (DateTime.Now >= saveDue) { saveDue = DateTime.MaxValue; Settings.Save(); }
        if (form == null && !exiting && DateTime.Now >= nextStart) StartForm();
    }

    void Exit()
    {
        if (exiting) return;
        exiting = true;
        playHook.Dispose();
        watch.Stop();
        if (contentWatcher != null) { contentWatcher.EnableRaisingEvents = false; contentWatcher.Dispose(); }
        lock (reloadLock) { if (contentReloadTimer != null) { contentReloadTimer.Dispose(); contentReloadTimer = null; } }
        if (saveDue != DateTime.MaxValue) Settings.Save();
        if (settingsWin != null) { try { settingsWin.CloseForExit(); } catch { } }
        hotkey.Dispose();
        tray.Visible = false;
        if (form != null) form.Shutdown();
        Log.Write("Exiting");
        ExitThread();
    }
}

class HotkeyWindow : NativeWindow, IDisposable
{
    public event EventHandler Pressed;
    bool registered;

    public HotkeyWindow()
    {
        var cp = new CreateParams();
        cp.Parent = new IntPtr(-3);
        CreateHandle(cp);
    }

    public bool Register(uint modifiers, Keys key)
    {
        registered = Native.RegisterHotKey(Handle, 1, modifiers, (uint)key);
        return registered;
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x0312 /* WM_HOTKEY */ && Pressed != null) Pressed(this, EventArgs.Empty);
        base.WndProc(ref m);
    }

    public void Dispose()
    {
        if (registered) Native.UnregisterHotKey(Handle, 1);
        registered = false;
        if (Handle != IntPtr.Zero) DestroyHandle();
    }
}

static class AppIcon
{
    public static Icon Create()
    {
        return new Icon(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "PetMePlease.ico"));
    }

    static GraphicsPath RoundRect(Rectangle r, int radius)
    {
        int d = radius * 2;
        var p = new GraphicsPath();
        p.AddArc(r.X, r.Y, d, d, 180, 90);
        p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
        p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
        p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
        p.CloseFigure();
        return p;
    }
}

class SettingsForm : Form
{
    readonly HostContext host;
    readonly string previewDirectory;
    WebView2 livePreview;
    readonly List<Themes.Preset> library = new List<Themes.Preset>();
    readonly List<Bitmap> thumbnails = new List<Bitmap>();
    readonly ListBox packs = new ListBox { Dock = DockStyle.Fill, IntegralHeight = false, DrawMode = DrawMode.OwnerDrawFixed, ItemHeight = 72 };
    readonly Panel previewPanel = new Panel { Dock = DockStyle.Fill, Margin = new Padding(0, 4, 0, 8), BackColor = SystemColors.ControlDark };
    readonly PictureBox thumbnail = new PictureBox { Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom };
    readonly Button preview = new Button { Text = "Live preview", AutoSize = true };
    readonly Button apply = new Button { Text = "Apply", MinimumSize = new Size(92, 32), Enabled = false };
    readonly ComboBox display = new ComboBox(), speed = new ComboBox(), memory = new ComboBox(), reset = new ComboBox();
    readonly CheckBox dayNight = new CheckBox { Text = "Use day–night cycle", AutoSize = true };
    readonly CheckBox auto = new CheckBox { Text = "Start with Windows", AutoSize = true };
    readonly Label usage = new Label { AutoSize = true };
    readonly Label status = new Label { AutoSize = true, Anchor = AnchorStyles.Left };
    readonly List<string> displayIds = new List<string>();
    bool updating, closingForExit, appliedAutostart;
    public bool PageReady { get; set; }

    Themes.Preset SelectedPack { get { return packs.SelectedIndex < 0 ? null : library[packs.SelectedIndex]; } }

    public SettingsForm(string pageDir, HostContext host)
    {
        this.host = host;
        previewDirectory = pageDir;
        Text = "Desktop Cities";
        Icon = AppIcon.Create();
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(1000, 690);
        MinimumSize = new Size(750, 520);
        AutoScaleMode = AutoScaleMode.Dpi;
        var layout = new TableLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(18), ColumnCount = 2, RowCount = 1 };
        layout.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 250));
        layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        Controls.Add(layout);

        var left = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 2, Margin = new Padding(0, 0, 18, 0) };
        left.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        left.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        left.Controls.Add(new Label { Text = "Installed packs", AutoSize = true, Margin = new Padding(0, 0, 0, 8) });
        left.Controls.Add(packs);
        layout.Controls.Add(left, 0, 0);

        var right = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 4, Margin = new Padding(0) };
        right.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        right.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        right.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        right.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        layout.Controls.Add(right, 1, 0);
        var previewHeader = new FlowLayoutPanel { AutoSize = true, Dock = DockStyle.Fill, WrapContents = false };
        previewHeader.Controls.Add(new Label { Text = "Preview", AutoSize = true, Margin = new Padding(0, 7, 12, 0) });
        previewHeader.Controls.Add(preview);
        right.Controls.Add(previewHeader);
        previewPanel.Controls.Add(thumbnail);
        right.Controls.Add(previewPanel);

        var fields = new TableLayoutPanel { AutoSize = true, Dock = DockStyle.Fill, ColumnCount = 2, Margin = new Padding(0) };
        fields.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        fields.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        fields.Controls.Add(new Label { Text = "Settings", AutoSize = true, Margin = new Padding(0, 4, 0, 6) });
        fields.SetColumnSpan(fields.Controls[0], 2);
        foreach (var control in new[] { display, speed, memory, reset })
        {
            control.DropDownStyle = ComboBoxStyle.DropDownList;
            control.Dock = DockStyle.Fill;
        }
        foreach (int value in new[] { 50, 75, 100, 125, 150, 200 }) speed.Items.Add(value + "%");
        foreach (int value in Settings.MemoryTargets) memory.Items.Add(value + " MB");
        foreach (int value in Settings.ResetIntervals) reset.Items.Add(value < 60 ? value + " minutes" : (value / 60) + " hour" + (value == 60 ? "" : "s"));
        AddRow(fields, "Display", display);
        AddRow(fields, "Simulation speed", speed);
        AddRow(fields, "Memory target", memory);
        AddRow(fields, "Full reset", reset);
        fields.Controls.Add(dayNight);
        fields.Controls.Add(auto);
        fields.Controls.Add(usage);
        fields.SetColumnSpan(usage, 2);
        right.Controls.Add(fields);

        var footer = new TableLayoutPanel { Dock = DockStyle.Fill, AutoSize = true, ColumnCount = 2, Margin = new Padding(0, 8, 0, 0) };
        footer.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        footer.Controls.Add(status);
        footer.Controls.Add(apply);
        right.Controls.Add(footer);

        packs.DrawItem += DrawPack;
        packs.SelectedIndexChanged += delegate { StopPreview(); UpdateThumbnail(); MarkEdited(); };
        preview.Click += delegate { if (livePreview == null) ShowPreview(); else StopPreview(); };
        display.SelectedIndexChanged += delegate { MarkEdited(); };
        speed.SelectedIndexChanged += delegate { MarkEdited(); };
        memory.SelectedIndexChanged += delegate { MarkEdited(); };
        reset.SelectedIndexChanged += delegate { MarkEdited(); };
        dayNight.CheckedChanged += delegate { StopPreview(); MarkEdited(); };
        auto.CheckedChanged += delegate { MarkEdited(); };
        apply.Click += delegate {
            status.Text = host.ApplySettings(SelectedPack.Id, displayIds[display.SelectedIndex],
                int.Parse(speed.Text.TrimEnd('%')), Settings.MemoryTargets[memory.SelectedIndex], Settings.ResetIntervals[reset.SelectedIndex], dayNight.Checked, auto.Checked)
                ?? "Applied";
            UpdateApply();
        };
    }

    void MarkEdited()
    {
        if (updating) return;
        status.Text = "";
        UpdateApply();
    }

    void UpdateApply()
    {
        apply.Enabled = SelectedPack != null && display.SelectedIndex >= 0 && speed.SelectedIndex >= 0 && memory.SelectedIndex >= 0 && reset.SelectedIndex >= 0 &&
            (SelectedPack.Id != Settings.Theme || displayIds[display.SelectedIndex] != Settings.SelectedDisplay().DeviceName ||
             speed.Text != Settings.Speed + "%" || Settings.MemoryTargets[memory.SelectedIndex] != Settings.MemoryTarget || Settings.ResetIntervals[reset.SelectedIndex] != Settings.ResetMinutes ||
             dayNight.Checked != Settings.DayNight || auto.Checked != appliedAutostart);
    }

    void UpdateThumbnail()
    {
        thumbnail.Image = packs.SelectedIndex < 0 ? null : thumbnails[packs.SelectedIndex];
        preview.Enabled = SelectedPack != null;
    }

    void DrawPack(object sender, DrawItemEventArgs e)
    {
        if (e.Index < 0) return;
        e.DrawBackground();
        var bounds = e.Bounds;
        e.Graphics.InterpolationMode = InterpolationMode.NearestNeighbor;
        e.Graphics.DrawImage(thumbnails[e.Index], new Rectangle(bounds.X + 8, bounds.Y + (bounds.Height - 42) / 2, 82, 42));
        TextRenderer.DrawText(e.Graphics, library[e.Index].Name, e.Font,
            new Rectangle(bounds.X + 99, bounds.Y, Math.Max(0, bounds.Width - 104), bounds.Height),
            e.ForeColor, TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
        e.DrawFocusRectangle();
    }

    public void RefreshLibrary()
    {
        var next = Themes.Library(previewDirectory).FindAll(item => item.Product == "free");
        if (next.Count == library.Count && next.TrueForAll(item => library.Exists(old => old.Id == item.Id && old.Name == item.Name && old.Page == item.Page))) return;
        string selected = SelectedPack == null ? Settings.Theme : SelectedPack.Id;
        updating = true;
        packs.BeginUpdate();
        try
        {
            StopPreview();
            thumbnail.Image = null;
            packs.Items.Clear();
            foreach (var image in thumbnails) image.Dispose();
            thumbnails.Clear();
            library.Clear();
            library.AddRange(next);
            foreach (var item in library)
            {
                int style = item.Id == "medieval" ? 1 : item.Id == "1990s" ? 2 :
                    item.Id.StartsWith("skyline", StringComparison.OrdinalIgnoreCase) ? 3 : 0;
                thumbnails.Add(LoadPackThumbnail(item.Page) ?? MakeThumbnail(style));
                packs.Items.Add(item.Name);
            }
            int index = library.FindIndex(item => item.Id == selected);
            packs.SelectedIndex = index >= 0 ? index : library.FindIndex(item => item.Id == Settings.Theme);
            UpdateThumbnail();
        }
        finally { packs.EndUpdate(); updating = false; }
        UpdateApply();
    }

    Bitmap LoadPackThumbnail(string page)
    {
        string path = Path.Combine(Path.GetDirectoryName(Path.Combine(previewDirectory, page)), "thumbnail.png");
        if (!File.Exists(path)) return null;
        try
        {
            if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0) return null;
            using (var stream = File.OpenRead(path))
            using (var image = Image.FromStream(stream))
            {
                if (image.Width > 1920 || image.Height > 1080) return null;
                return new Bitmap(image);
            }
        }
        catch (Exception ex)
        {
            Log.Write("Could not load pack thumbnail: " + ex.Message);
            return null;
        }
    }

    static Bitmap MakeThumbnail(int presetIndex)
    {
        bool medieval = presetIndex == 1, nineties = presetIndex == 2;
        var bitmap = new Bitmap(128, 66);
        using (var g = Graphics.FromImage(bitmap))
        {
            if (presetIndex == 3)
            {
                g.Clear(Color.FromArgb(229,232,235));
                using (var far = new SolidBrush(Color.FromArgb(158,172,194)))
                using (var near = new SolidBrush(Color.FromArgb(68,79,104)))
                {
                    for (int i=0;i<8;i++) g.FillRectangle(far,i*18,12+(i*9)%20,16,54);
                    for (int i=0;i<5;i++)
                    {
                        int x=i*27,y=27+(i*7)%14;
                        g.FillRectangle(near,x,y,22,66-y);
                        for(int row=y+5;row<62;row+=6)
                            for(int col=x+4;col<x+19;col+=6) g.FillRectangle(Brushes.LightSteelBlue,col,row,2,3);
                    }
                }
                return bitmap;
            }
            g.Clear(Color.FromArgb(146, 194, 214));
            using (var grass = new SolidBrush(Color.FromArgb(126, 157, 100)))
                g.FillRectangle(grass, 0, 33, 128, 33);
            using (var road = new SolidBrush(Color.FromArgb(202, 172, 123)))
                g.FillRectangle(road, 0, 56, 128, 5);
            using (var wall = new SolidBrush(medieval ? Color.Tan : Color.Wheat))
            using (var roof = new SolidBrush(medieval ? Color.IndianRed : Color.SteelBlue))
            {
                for (int i = 0; i < 3; i++)
                {
                    int x = 10 + 39 * i, top = medieval && i == 1 ? 17 : 31;
                    g.FillRectangle(wall, x, top, 26, 55 - top);
                    if (nineties)
                    {
                        g.FillRectangle(roof, x-2, top-3, 30, 6);
                        g.FillRectangle(Brushes.PaleVioletRed, x+3, top+4, 20, 4);
                    }
                    else g.FillPolygon(roof, new[] { new Point(x-3,top), new Point(x+13,top-12), new Point(x+29,top) });
                    g.FillRectangle(Brushes.SaddleBrown, x+10, 44, 6, 11);
                    g.FillRectangle(Brushes.LightSkyBlue, x+4, top+5, 5, 5);
                }
            }
        }
        return bitmap;
    }

    async void ShowPreview()
    {
        if (SelectedPack == null) return;
        string page = SelectedPack.Page;
        var view = new WebView2 { Dock = DockStyle.Fill };
        view.CreationProperties = new CoreWebView2CreationProperties {
            UserDataFolder = Path.Combine(Log.DataDir, "WebView2"),
            AdditionalBrowserArguments = "--disable-background-networking --disable-component-update --disable-sync --no-pings"
        };
        livePreview = view;
        previewPanel.Controls.Add(view);
        view.BringToFront();
        preview.Text = "Stop preview";
        try
        {
            await view.EnsureCoreWebView2Async(null);
            if (view != livePreview || view.IsDisposed) return;
            var core = view.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("app.local", previewDirectory, CoreWebView2HostResourceAccessKind.Allow);
            WebViewPolicy.Configure(core);
            core.Settings.AreDevToolsEnabled = false;
            core.Navigate("https://app.local/" + page + "?preview=1&dayNight=" + (dayNight.Checked ? "1" : "0"));
        }
        catch (Exception ex)
        {
            if (view != livePreview) return;
            Log.Write("Could not open preview: " + ex.Message);
            StopPreview();
            status.Text = "Live preview could not start.";
        }
    }

    void StopPreview()
    {
        if (livePreview == null) return;
        var view = livePreview;
        livePreview = null;
        previewPanel.Controls.Remove(view);
        view.Dispose();
        preview.Text = "Live preview";
    }

    protected override void OnVisibleChanged(EventArgs e)
    {
        base.OnVisibleChanged(e);
        host.SetSettingsVisible(Visible);
    }

    static void AddRow(TableLayoutPanel layout, string name, Control input)
    {
        layout.Controls.Add(new Label { Text = name, AutoSize = true, Anchor = AnchorStyles.Left });
        layout.Controls.Add(input);
    }

    void Send(params object[] fields)
    {
        if (!updating) host.OnSettingsMessage(Json.Stringify(Json.Obj(fields)));
    }

    protected override void OnShown(EventArgs e)
    {
        base.OnShown(e);
        Send("t", "hello");
        BeginInvoke(new Action(delegate { if (!IsDisposed) PageReady = true; }));
    }

    public void CloseForExit() { closingForExit = true; StopPreview(); thumbnail.Image = null; foreach (var image in thumbnails) image.Dispose(); Close(); }
    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        base.OnFormClosing(e);
        if (!closingForExit && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; StopPreview(); Hide(); }
    }

    public void Post(string json)
    {
        var message = Json.Parse(json) as Dictionary<string, object>;
        if (message == null) return;
        updating = true;
        try
        {
            object value;
            switch (message["t"] as string)
            {
                case "displays":
                    string selectedDisplay = display.SelectedIndex >= 0 ? displayIds[display.SelectedIndex] : null;
                    display.Items.Clear(); displayIds.Clear();
                    foreach (Dictionary<string, object> item in (System.Collections.IEnumerable)message["items"])
                    {
                        displayIds.Add((string)item["id"]);
                        display.Items.Add(item["label"]);
                    }
                    display.SelectedIndex = displayIds.IndexOf(selectedDisplay ?? "");
                    if (display.SelectedIndex < 0) display.SelectedIndex = displayIds.IndexOf((string)message["selected"]);
                    display.Enabled = displayIds.Count > 1;
                    break;
                case "init":
                    packs.SelectedIndex = library.FindIndex(item => item.Id == (string)message["theme"]);
                    speed.SelectedItem = message["speed"] + "%";
                    reset.SelectedIndex = Array.IndexOf(Settings.ResetIntervals, (int)message["resetMinutes"]);
                    auto.Checked = appliedAutostart = (bool)message["autostart"];
                    dayNight.Checked = (bool)message["dayNight"];
                    goto case "usagePreferences";
                case "usagePreferences":
                    if (message.TryGetValue("memoryTarget", out value)) memory.SelectedItem = value + " MB";
                    break;
                case "themeChanged":
                    packs.SelectedIndex = library.FindIndex(item => item.Id == (string)message["id"]);
                    break;
                case "usage":
                    usage.Text = message["mb"] + " MB private RAM" + ((bool)message["limited"] ? " · Reduced graphics" : "");
                    break;
                case "autostart": auto.Checked = appliedAutostart = (bool)message["v"]; break;
            }
        }
        finally { updating = false; }
    }
}

sealed class AirportOverlay : Form
{
    public struct Part { public Rectangle Bounds; public Color Color; }
    Part[] parts = new Part[0];
    public AirportOverlay(Rectangle bounds)
    {
        FormBorderStyle=FormBorderStyle.None;
        AutoScaleMode=AutoScaleMode.None;
        ShowInTaskbar=false;
        TopMost=true;
        BackColor=Color.Magenta;
        TransparencyKey=BackColor;
        Bounds=bounds;
        DoubleBuffered=true;
    }
    public void UpdateParts(Part[] next, Rectangle bounds)
    {
        Rectangle dirty=Rectangle.Empty;
        foreach(var part in parts)dirty=dirty.IsEmpty?part.Bounds:Rectangle.Union(dirty,part.Bounds);
        foreach(var part in next)dirty=dirty.IsEmpty?part.Bounds:Rectangle.Union(dirty,part.Bounds);
        parts=next;
        if(Bounds!=bounds)Bounds=bounds;
        if(parts.Length==0){Hide();return;}
        if(!Visible){
            Show();
            Native.SetWindowPos(Handle,new IntPtr(-1),0,0,0,0,Native.SWP_NOMOVE|Native.SWP_NOSIZE|Native.SWP_NOACTIVATE|Native.SWP_SHOWWINDOW);
        }
        if(!dirty.IsEmpty)Invalidate(dirty);
    }
    protected override void OnPaintBackground(PaintEventArgs e) { e.Graphics.Clear(BackColor); }
    protected override void OnPaint(PaintEventArgs e)
    {
        var brushes=new Dictionary<Color,SolidBrush>();
        try {
            foreach(var part in parts){
                SolidBrush brush;
                if(!brushes.TryGetValue(part.Color,out brush)){brush=new SolidBrush(part.Color);brushes.Add(part.Color,brush);}
                e.Graphics.FillRectangle(brush,part.Bounds);
            }
        } finally { foreach(var brush in brushes.Values)brush.Dispose(); }
    }
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams {
        get { var cp=base.CreateParams; cp.ExStyle |= 0x08000000 | 0x80000 | 0x20 | 0x80; return cp; }
    }
}

sealed class NightBoatOverlay : Form
{
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer { Interval=33 };
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Bitmap sprite;
    Rectangle roof, display;
    bool paused;
    double elapsed,last,speed=1;
    int boatWidth,boatHeight;
    float boatScale;
    double boatCenter;
    bool facingRight;
    sealed class Firework { public double X,Y,At,DX,Target;public Color Color; }
    readonly List<Firework> fireworks=new List<Firework>();
    readonly Random random=new Random();
    readonly Color[] effectColors={Color.FromArgb(255,213,133),Color.FromArgb(239,157,134),Color.FromArgb(168,215,220),Color.FromArgb(200,180,225),Color.FromArgb(239,193,122)};
    Rectangle[] obstacles=new Rectangle[0];
    double noteAt=-100;
    Color noteColor;
    public NightBoatOverlay(string asset)
    {
        using(var image=new Bitmap(asset))sprite=PrepareSprite(image);
        FormBorderStyle=FormBorderStyle.None;AutoScaleMode=AutoScaleMode.None;
        ShowInTaskbar=false;TopMost=true;BackColor=Color.Magenta;TransparencyKey=BackColor;
        DoubleBuffered=true;
        timer.Tick+=delegate { Animate(); };timer.Start();
    }
    public void SetRoof(Rectangle area,Rectangle screen,bool pause,int speedPercent,Rectangle[] covered)
    {
        Advance();roof=area;display=screen;paused=pause;speed=speedPercent/100.0;
        obstacles=covered??new Rectangle[0];
        if(paused||roof.IsEmpty)Hide();else Animate();
    }
    public bool PlayClick(Point point,out int fireworkColor)
    {
        fireworkColor=-1;
        if(paused||!Visible||roof.IsEmpty)return false;
        double x=point.X-display.X-roof.Left,y=point.Y-display.Y;
        foreach(var covered in obstacles)if(covered.Contains(point.X-display.X,point.Y-display.Y))return false;
        if(x<boatCenter-boatWidth/2.0||x>boatCenter+boatWidth/2.0||y<roof.Top-boatHeight||y>roof.Top)return false;
        Advance();noteAt=elapsed;int color=random.Next(effectColors.Length);noteColor=effectColors[color];
        if(random.Next(3)==0){fireworkColor=color;LaunchFireworks(color);}
        Animate();return true;
    }
    public void LaunchFireworks(int color)
    {
        if(paused||!Visible||roof.IsEmpty||color<0||color>=effectColors.Length)return;
        Advance();int count=(random.NextDouble()<.35?2:1)*3;
        for(int i=0;i<count;i++)fireworks.Add(new Firework{X=boatCenter,Y=roof.Top-boatHeight,At=elapsed+i*.18,Color=effectColors[color],DX=(random.NextDouble()-.5)*100*boatScale,Target=FireworkTarget(roof.Top-boatHeight,boatScale,display.Height,random.NextDouble())});
        if(fireworks.Count>48)fireworks.RemoveRange(0,fireworks.Count-48);
        Animate();
    }
    void Advance(){double now=clock.Elapsed.TotalSeconds;if(!paused)elapsed+=Math.Max(0,now-last)*speed;last=now;}
    // The color-keyed overlay needs fully opaque edges: partially transparent
    // source pixels otherwise blend with the magenta transparency key.
    internal static Bitmap PrepareSprite(Bitmap source)
    {
        var result=new Bitmap(419,257,System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        for(int y=0;y<result.Height;y++)for(int x=0;x<result.Width;x++){
            Color c=source.GetPixel(904+x,119+y);
            result.SetPixel(x,y,c.A<128?Color.Transparent:Color.FromArgb(255,c.R,c.G,c.B));
        }
        return result;
    }
    internal static double TripProgress(double seconds,double duration,out bool right)
    {
        const double stop=3;
        double t=seconds%(2*(duration+stop));
        if(t<stop){right=false;return 0;}
        if(t<stop+duration){right=true;return (t-stop)/duration;}
        if(t<2*stop+duration){right=true;return 1;}
        right=false;return 1-(t-2*stop-duration)/duration;
    }
    internal static double FireworkTarget(double launchY,double scale,double screenHeight,double variation)
    {return Math.Max(0,Math.Min(launchY-3*scale,screenHeight*(.05+variation*.22)));}
    static Color EffectShade(Color color,double strength)
    {
        strength=Math.Max(0,Math.Min(1,strength));
        return Color.FromArgb((int)(10+(color.R-10)*strength),(int)(12+(color.G-12)*strength),(int)(30+(color.B-30)*strength));
    }
    internal static void PaintBoat(Graphics graphics,Bitmap image,Rectangle bounds,bool right)
    {
        var state=graphics.Save();
        graphics.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.NearestNeighbor;
        graphics.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.Half;
        if(!right){graphics.TranslateTransform(bounds.Left+bounds.Right,0);graphics.ScaleTransform(-1,1);}
        graphics.DrawImage(image,bounds,0,0,image.Width,image.Height,GraphicsUnit.Pixel);
        graphics.Restore(state);
    }
    void Animate()
    {
        Advance();
        if(paused||roof.IsEmpty){if(Visible)Hide();return;}
        double scale=Math.Max(.5,display.Height/288.0);
        int w=Math.Max(1,(int)Math.Round(18*scale)),h=Math.Max(1,(int)Math.Round(11*scale));
        double start=roof.Left+10*scale,end=roof.Right-10*scale;
        if(end<=start){Hide();return;}
        double duration=Math.Max(1,(end-start)/(7*scale));
        double phase=TripProgress(elapsed,duration,out facingRight),progress=phase*phase*(3-2*phase);
        boatCenter=start+(end-start)*progress-roof.Left;boatWidth=w;boatHeight=h;boatScale=(float)scale;
        fireworks.RemoveAll(f=>elapsed-f.At>=3.1);
        bool effects=elapsed-noteAt<3||fireworks.Count>0;
        int top=effects?0:roof.Top-h;
        Bounds=new Rectangle(display.X+roof.Left,display.Y+top,roof.Width,roof.Top-top+2);
        if(!Visible){Show();Native.SetWindowPos(Handle,new IntPtr(-1),0,0,0,0,Native.SWP_NOMOVE|Native.SWP_NOSIZE|Native.SWP_NOACTIVATE|Native.SWP_SHOWWINDOW);}
        Invalidate();
    }
    protected override void OnPaintBackground(PaintEventArgs e){e.Graphics.Clear(BackColor);}
    protected override void OnPaint(PaintEventArgs e){
        int top=Top-display.Y;
        foreach(var covered in obstacles)e.Graphics.ExcludeClip(new Rectangle(covered.X-roof.Left,covered.Y-top,covered.Width,covered.Height));
        int dockWidth=Math.Max(4,(int)Math.Round(8*boatScale)),dockHeight=Math.Max(3,(int)Math.Round(3*boatScale));
        using(var dark=new SolidBrush(Color.FromArgb(75,48,38)))
        using(var wood=new SolidBrush(Color.FromArgb(147,98,66)))
        using(var light=new SolidBrush(Color.FromArgb(194,143,93))){
            foreach(int x in new[]{0,ClientSize.Width-dockWidth}){
                e.Graphics.FillRectangle(dark,x,ClientSize.Height-dockHeight,dockWidth,dockHeight);
                e.Graphics.FillRectangle(wood,x,ClientSize.Height-dockHeight,dockWidth,Math.Max(1,dockHeight/2));
                e.Graphics.FillRectangle(light,x,ClientSize.Height-dockHeight,dockWidth,1);
            }
        }
        int boatY=roof.Top-boatHeight-top;
        PaintBoat(e.Graphics,sprite,new Rectangle((int)Math.Round(boatCenter-boatWidth/2.0),boatY,boatWidth,boatHeight),facingRight);
        int pixel=Math.Max(1,(int)Math.Round(boatScale*.55));
        double age=elapsed-noteAt;
        if(age>=0&&age<3){
            for(int i=0;i<2;i++){double a=age-i*.55;if(a<0||a>2)continue;
                float x=(float)(boatCenter+(6+i*5+Math.Sin(a*3+i))*boatScale),y=(float)(boatY-(4+a*8+i*2)*boatScale);
                using(var brush=new SolidBrush(EffectShade(noteColor,.72*Math.Min(1,(2-a)*2)))){
                    e.Graphics.FillRectangle(brush,x,y-3*pixel,pixel,4*pixel);e.Graphics.FillRectangle(brush,x,y-3*pixel,2*pixel,pixel);e.Graphics.FillRectangle(brush,x-pixel,y,2*pixel,pixel);
                }
            }
        }
        foreach(var f in fireworks){
            double a=elapsed-f.At,target=f.Target;
            if(a<0)continue;
            if(a<1.6){float x=(float)(f.X+f.DX*a/1.6),y=(float)(f.Y+(target-f.Y)*a/1.6-top);
                using(var brush=new SolidBrush(EffectShade(f.Color,.8)))using(var trail=new SolidBrush(EffectShade(f.Color,.35))){e.Graphics.FillRectangle(brush,x,y,pixel,2*pixel);e.Graphics.FillRectangle(trail,x-(float)(f.DX*.015),y+3*pixel,pixel,2*pixel);}
            }else{double q=(a-1.6)/1.5,r=(2+q*19)*boatScale,fade=(1-q)*(1-q*.45);
                using(var brush=new SolidBrush(EffectShade(f.Color,fade*.7)))using(var bright=new SolidBrush(EffectShade(Color.FromArgb(244,213,163),fade*.8)))using(var trail=new SolidBrush(EffectShade(f.Color,fade*.32))){
                    for(int i=0;i<18;i++){
                        double raw=Math.Sin(i*12.9898+f.X*.01)*43758.5453,seed=raw-Math.Floor(raw),angle=i*Math.PI*2/18+(seed-.5)*.24,reach=r*(.62+seed*.5);
                        float x=(float)(f.X+f.DX+Math.Cos(angle)*reach),y=(float)(target+Math.Sin(angle)*reach*.78+q*q*5*boatScale-top);
                        e.Graphics.FillRectangle(i%4==0?bright:brush,x,y,pixel,pixel);
                        if(q<.82)e.Graphics.FillRectangle(trail,x-(float)(Math.Cos(angle)*(2+q*3)*boatScale),y-(float)(Math.Sin(angle)*(2+q*3)*.78*boatScale),pixel,pixel);
                    }
                }
            }
        }
    }
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams { get { var cp=base.CreateParams;cp.ExStyle|=0x08000000|0x80000|0x20|0x80;return cp; } }
    protected override void Dispose(bool disposing){if(disposing){timer.Dispose();sprite.Dispose();}base.Dispose(disposing);}
}

sealed class FallingSprite : Form
{
    readonly System.Windows.Forms.Timer motion = new System.Windows.Forms.Timer { Interval = 16 };
    readonly Stopwatch clock = Stopwatch.StartNew();
    Point origin;
    double bottom, scale, phase, frequency;
    long started;
    Size spriteSize;
    double finalMagnification, magnification=1;
    int padX, padY;
    Image openChute;
    int flightDuration, flightFrame, flightEndX;
    Action<int> landed;

    public void BeginFall(Point position, Size size, int bottom, double scale, Image body, Image chute, Action<int> landed, double finalMagnification)
    {
        this.finalMagnification = finalMagnification;
        spriteSize = size;
        padX = (int)Math.Ceiling(size.Width * (finalMagnification-1)/2);
        padY = (int)Math.Ceiling(size.Height * (finalMagnification-1));
        Bounds = new Rectangle(position.X-padX,position.Y-padY,size.Width+padX*2,size.Height+padY);
        origin = position;
        this.bottom = bottom;
        this.scale = scale;
        BackgroundImage = body;
        openChute = chute;
        this.landed = landed;
        phase = (position.X * .319) % (2 * Math.PI);
        frequency = 1.1 + Math.Abs(Math.Sin(position.Y)) * .5;
        StartMotion();
    }

    public void BeginFlight(Point position, Size size, Point destination, int duration, Image firstFrame, Image secondFrame, Action<int> finished)
    {
        origin = position;
        spriteSize = size;
        Bounds = new Rectangle(position, size);
        bottom = destination.Y;
        flightEndX = destination.X;
        flightDuration = duration;
        BackgroundImage = firstFrame;
        openChute = secondFrame;
        landed = finished;
        StartMotion();
    }

    void StartMotion()
    {
        started = clock.ElapsedMilliseconds;
        Show();
        Native.SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0,
            Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE | Native.SWP_SHOWWINDOW);
        motion.Start();
    }

    public FallingSprite()
    {
        FormBorderStyle = FormBorderStyle.None;
        AutoScaleMode = AutoScaleMode.None;
        ShowInTaskbar = false;
        TopMost = true;
        BackColor = Color.Magenta;
        TransparencyKey = BackColor;
        BackgroundImageLayout = ImageLayout.None;
        motion.Tick += delegate {
            long elapsed = clock.ElapsedMilliseconds - started;
            if (flightDuration > 0)
            {
                double progress = Math.Min(1, elapsed / (double)flightDuration);
                int flightY = origin.Y + (int)Math.Round((bottom - origin.Y) * progress);
                int flightX = origin.X + (int)Math.Round((flightEndX - origin.X) * progress);
                if (Left != flightX || Top != flightY) Location = new Point(flightX, flightY);
                int nextFrame = (int)(elapsed / 110 % 2);
                if (nextFrame != flightFrame)
                {
                    flightFrame = nextFrame;
                    var previousFrame = BackgroundImage;
                    BackgroundImage = openChute;
                    openChute = previousFrame;
                    Invalidate();
                }
                if (progress >= 1)
                {
                    motion.Stop();
                    landed(origin.X);
                }
                return;
            }
            double time = elapsed / 1000.0;
            double gliding = Math.Max(0, time - .20);
            double drift = 18 * scale / frequency * (Math.Cos(phase) - Math.Cos(phase + gliding * frequency));
            double y = Math.Min(bottom, origin.Y + scale * (95 * Math.Min(.20, time) + 48 * gliding));
            if (gliding > 0 && openChute != null)
            {
                var old = BackgroundImage;
                BackgroundImage = openChute;
                openChute = null;
                old.Dispose();
            }
            var position = new Point(origin.X + (int)Math.Round(drift), (int)Math.Round(y));
            double next = 1+(finalMagnification-1)*Math.Max(0,Math.Min(1,(y-origin.Y)/Math.Max(1,bottom-origin.Y)));
            if (Math.Abs(next-magnification)*spriteSize.Height>=1){magnification=next;Invalidate();}
            var padded = new Point(position.X-padX,position.Y-padY);
            if (Location != padded) Location = padded;
            if (y >= bottom)
            {
                motion.Stop();
                landed(position.X);
            }
        };
    }
    protected override void OnPaintBackground(PaintEventArgs e)
    {
        e.Graphics.Clear(BackColor);
        if (BackgroundImage == null) return;
        e.Graphics.InterpolationMode = InterpolationMode.NearestNeighbor;
        e.Graphics.PixelOffsetMode = PixelOffsetMode.Half;
        int w=(int)Math.Round(spriteSize.Width*magnification), h=(int)Math.Round(spriteSize.Height*magnification);
        int x=padX+(spriteSize.Width-w)/2;
        int y=padY+(int)Math.Round(spriteSize.Height*62/64.0*(1-magnification));
        e.Graphics.DrawImage(BackgroundImage,x,y,w,h);
    }
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams {
        get { var cp=base.CreateParams; cp.ExStyle |= 0x08000000 | 0x80000 | 0x20 | 0x80; return cp; }
    }
    protected override void Dispose(bool disposing){
        if(disposing){motion.Dispose();if(openChute!=null)openChute.Dispose();}
        if(disposing && BackgroundImage!=null){var old=BackgroundImage; BackgroundImage=null;old.Dispose();}
        base.Dispose(disposing);
    }
}

class WallpaperForm : Form
{
    readonly WebView2 web;
    readonly System.Windows.Forms.Timer iconTimer, fgTimer;
    readonly string pageDir;
    readonly IconReader reader = new IconReader();
    Rectangle screen;
    Screen selectedDisplay;
    IntPtr parentHwnd, insertAfter;
    string lastWindows = "";
    int lastIslandWorkBottom=-1;
    int lastPause = -1;
    bool manualPause, shuttingDown, sceneReady;

    public bool Fatal { get; private set; }

    string page;
    public Func<string> SettingsJson;
    protected override bool ShowWithoutActivation { get { return true; } }

    public WallpaperForm(string pageDir, string page, bool manualPause)
    {
        this.pageDir = pageDir;
        this.page = page;
        this.manualPause = manualPause;
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        StartPosition = FormStartPosition.Manual;
        BackColor = Color.FromArgb(26, 163, 196);
        Text = "PetMePleaseWindow";

        web = new WebView2();
        web.Dock = DockStyle.Fill;
        web.DefaultBackgroundColor = BackColor;
        web.CreationProperties = new CoreWebView2CreationProperties();
        if (Program.OfflineMode) web.CreationProperties.AdditionalBrowserArguments = "--disable-background-networking --disable-component-update --disable-sync --no-pings";
        web.CreationProperties.UserDataFolder = Path.Combine(Log.DataDir, "WebView2");
        Controls.Add(web);

        iconTimer = new System.Windows.Forms.Timer();
        iconTimer.Interval = 2000;
        iconTimer.Tick += delegate { PollIcons(); };
        fgTimer = new System.Windows.Forms.Timer();
        fgTimer.Interval = 1000;
        fgTimer.Tick += delegate { PollWindows(); };
    }

    public void SetManualPause(bool v) { manualPause = v; PollWindows(); }

    public void PostPlayClick(Point point,Func<bool> stillEnabled)
    {
        if(shuttingDown||manualPause||lastPause!=0||!desktopPolling||!sceneReady||web.CoreWebView2==null)return;
        if(!PlayModeHook.IsPlayPage(page,web.CoreWebView2.Source))return;
        double x,y;
        if(!PlayModeHook.TryNormalize(screen,point,out x,out y))return;
        if(page.Replace('\\','/').StartsWith("packs/night_city/",StringComparison.OrdinalIgnoreCase)&&airportDispatcher!=null){
            try {airportDispatcher.BeginInvoke(new Action(delegate {
                int fireworkColor=-1;bool hit=nightBoatOverlay!=null&&nightBoatOverlay.PlayClick(point,out fireworkColor);
                if(hit&&fireworkColor>=0)try {int color=fireworkColor;BeginInvoke(new Action(delegate {if(stillEnabled()&&!manualPause&&lastPause==0&&sceneReady&&web.CoreWebView2!=null&&PlayModeHook.IsPlayPage(page,web.CoreWebView2.Source))Post(Json.Stringify(Json.Obj("t","nightFireworkFleet","color",color)));}));}catch(InvalidOperationException){}
                if(!hit)try {BeginInvoke(new Action(delegate {if(stillEnabled())PostPlayClickToPage(point);}));}catch(InvalidOperationException){}
            }));}catch(InvalidOperationException){}
            return;
        }
        Post(Json.Stringify(Json.Obj("t","playClick","x",x,"y",y)));
    }
    void PostPlayClickToPage(Point point)
    {
        if(shuttingDown||manualPause||lastPause!=0||!desktopPolling||!sceneReady||web.CoreWebView2==null||!PlayModeHook.IsPlayPage(page,web.CoreWebView2.Source))return;
        double x,y;if(PlayModeHook.TryNormalize(screen,point,out x,out y))Post(Json.Stringify(Json.Obj("t","playClick","x",x,"y",y)));
    }

    [StructLayout(LayoutKind.Sequential)]
    struct ProcessMemoryCounters {
        public uint Size, Faults;
        public UIntPtr PeakWorking, Working, PeakPaged, Paged, PeakNonPaged, NonPaged;
        public UIntPtr Pagefile, PeakPagefile, PrivateCommit, PrivateWorking;
        public ulong SharedCommit;
    }
    [DllImport("psapi.dll")]
    static extern bool GetProcessMemoryInfo(IntPtr process, ref ProcessMemoryCounters counters, uint size);

    static long PrivateResidentBytes(int pid)
    {
        IntPtr handle=Native.OpenProcess(0x1000, false, (uint)pid);
        if(handle==IntPtr.Zero)return 0;
        try {
            var sample=new ProcessMemoryCounters();
            sample.Size=(uint)Marshal.SizeOf(typeof(ProcessMemoryCounters));
            return GetProcessMemoryInfo(handle,ref sample,sample.Size)?(long)sample.PrivateWorking.ToUInt64():0;
        } finally { Native.CloseHandle(handle); }
    }

    public long WorkingSetBytes()
    {
        if(web.CoreWebView2==null)return 0;
        try {
            long bytes;
            using(var host=Process.GetCurrentProcess())bytes=PrivateResidentBytes(host.Id);
            foreach(var info in web.CoreWebView2.Environment.GetProcessInfos()){
                try { using(var child=Process.GetProcessById(info.ProcessId))bytes+=PrivateResidentBytes(child.Id); }
                catch(ArgumentException){} catch(InvalidOperationException){}
            }
            return bytes;
        } catch(COMException){return 0;} catch(InvalidOperationException){return 0;}
    }
    public void Reload()
    {
        if (web.CoreWebView2 == null) return;
        try { web.CoreWebView2.Reload(); }
        catch (InvalidOperationException ex) { WebDead(ex); }
        catch (COMException ex) { WebDead(ex); }
    }
    public void Post(string json)
    {
        if (web.CoreWebView2 == null) return;
        try { web.CoreWebView2.PostWebMessageAsString(json); }
        catch (InvalidOperationException ex) { WebDead(ex); }
        catch (COMException ex) { WebDead(ex); }
    }

    readonly Dictionary<int,FallingSprite> fallingSprites = new Dictionary<int,FallingSprite>();
    AirportOverlay airportOverlay;
    NightBoatOverlay nightBoatOverlay;
    IslandWindowOverlay islandWindowOverlay;
    SkylineAirportOverlay skylineAirportOverlay;
    SlateWindowOverlay slateWindowOverlay;
    BarnWindowOverlay barnWindowOverlay;
    HighwayWindowOverlay highwayWindowOverlay;
    Control airportDispatcher;
    Thread airportThread;
    readonly object airportLock=new object();
    string pendingAirportFrame;
    Rectangle pendingAirportBounds;
    bool airportFrameQueued;
    Control spriteDispatcher;
    Thread spriteThread;
    int spriteGeneration;

    void DispatchSprite(Action action)
    {
        if (spriteDispatcher == null)
        {
            using (var ready = new ManualResetEventSlim())
            {
                var thread = new Thread(delegate() {
                    using (var dispatcher = new Control())
                    {
                        var handle = dispatcher.Handle;
                        spriteDispatcher = dispatcher;
                        ready.Set();
                        Application.Run();
                    }
                });
                thread.IsBackground = true;
                thread.Name = "Desktop Cities parachutes";
                thread.SetApartmentState(ApartmentState.STA);
                spriteThread = thread;
                thread.Start();
                ready.Wait();
            }
        }
        spriteDispatcher.BeginInvoke(action);
    }

    void ClearSprites(bool stopThread = false)
    {
        spriteGeneration++;
        ClearAirportOverlay(stopThread);
        if (spriteDispatcher == null) return;
        DispatchSprite(delegate {
            foreach (var sprite in fallingSprites.Values) sprite.Dispose();
            fallingSprites.Clear();
            if (stopThread) Application.ExitThread();
        });
        if (stopThread)
        {
            spriteThread.Join();
            spriteDispatcher = null;
            spriteThread = null;
        }
    }

    static Bitmap ReadSprite(string encoded)
    {
        if (encoded.Length > 8192) return null;
        using (var stream = new MemoryStream(Convert.FromBase64String(encoded)))
        using (var pixels = new Bitmap(stream))
            return (pixels.Width == 40 && pixels.Height == 64 || pixels.Width == 80 && pixels.Height == 128) ? new Bitmap(pixels) : null;
    }

    void ClearAirportOverlay(bool stopThread)
    {
        if(airportDispatcher==null)return;
        if(!stopThread){
            airportDispatcher.BeginInvoke(new Action(delegate {if(nightBoatOverlay!=null){nightBoatOverlay.Dispose();nightBoatOverlay=null;}}));
            airportDispatcher.BeginInvoke(new Action(delegate {if(islandWindowOverlay!=null){islandWindowOverlay.Dispose();islandWindowOverlay=null;}}));
            airportDispatcher.BeginInvoke(new Action(delegate {if(skylineAirportOverlay!=null){skylineAirportOverlay.Dispose();skylineAirportOverlay=null;}}));
            airportDispatcher.BeginInvoke(new Action(delegate {if(slateWindowOverlay!=null){slateWindowOverlay.Dispose();slateWindowOverlay=null;}}));
            airportDispatcher.BeginInvoke(new Action(delegate {if(barnWindowOverlay!=null){barnWindowOverlay.Dispose();barnWindowOverlay=null;}}));
            airportDispatcher.BeginInvoke(new Action(delegate {if(highwayWindowOverlay!=null){highwayWindowOverlay.Dispose();highwayWindowOverlay=null;}}));
            UpdateAirportOverlay("");return;
        }
        lock(airportLock){pendingAirportFrame=null;}
        airportDispatcher.BeginInvoke(new Action(delegate {
            if(airportOverlay!=null){airportOverlay.Dispose();airportOverlay=null;}
            if(nightBoatOverlay!=null){nightBoatOverlay.Dispose();nightBoatOverlay=null;}
            if(islandWindowOverlay!=null){islandWindowOverlay.Dispose();islandWindowOverlay=null;}
            if(skylineAirportOverlay!=null){skylineAirportOverlay.Dispose();skylineAirportOverlay=null;}
            if(slateWindowOverlay!=null){slateWindowOverlay.Dispose();slateWindowOverlay=null;}
            if(barnWindowOverlay!=null){barnWindowOverlay.Dispose();barnWindowOverlay=null;}
            if(highwayWindowOverlay!=null){highwayWindowOverlay.Dispose();highwayWindowOverlay=null;}
            Application.ExitThread();
        }));
        airportThread.Join();
        airportThread=null;airportDispatcher=null;
        lock(airportLock){airportFrameQueued=false;pendingAirportFrame=null;}
    }

    void EnsureAirportDispatcher()
    {
        if(airportDispatcher==null){
            using(var ready=new ManualResetEventSlim()){
                var thread=new Thread(delegate(){
                    using(var dispatcher=new Control()){
                        var handle=dispatcher.Handle;airportDispatcher=dispatcher;ready.Set();Application.Run();
                    }
                });
                thread.IsBackground=true;thread.Name="Desktop Cities airport overlay";
                thread.SetApartmentState(ApartmentState.STA);airportThread=thread;thread.Start();ready.Wait();
            }
        }
    }

    void UpdateNightBoat(Rectangle roof,bool pause,Rectangle[] obstacles=null)
    {
        if(airportDispatcher==null&&(roof.IsEmpty||pause))return;
        EnsureAirportDispatcher();
        var bounds=screen;
        var asset=Path.Combine(pageDir,"packs","night_city","waterfront-sprites.png");
        var speed=Settings.Speed;
        airportDispatcher.BeginInvoke(new Action(delegate {
            try {
                if(nightBoatOverlay==null){if(roof.IsEmpty||pause)return;nightBoatOverlay=new NightBoatOverlay(asset);}
                nightBoatOverlay.SetRoof(roof,bounds,pause,speed,obstacles);
            } catch(Exception ex) {Log.Write("Night City window overlay: "+ex.Message);}
        }));
    }

    void UpdateIslandWindows(Rectangle[] roofs,bool pause,float scale,bool dark)
    {
        if(airportDispatcher==null&&(roofs.Length==0||pause))return;
        EnsureAirportDispatcher();
        var bounds=screen;
        var art=Path.Combine(pageDir,"packs","green_island","window-art.json");
        airportDispatcher.BeginInvoke(new Action(delegate {
            try {
                if(islandWindowOverlay==null){if(roofs.Length==0||pause)return;islandWindowOverlay=new IslandWindowOverlay(art);}
                islandWindowOverlay.SetState(roofs,bounds,scale,dark,pause);
            } catch(Exception ex) {Log.Write("Green Island window overlay: "+ex.Message);}
        }));
    }

    void UpdateSkylineAirports(List<SkylineAirportOverlay.WindowInfo> windows,bool pause,float scale,int bottom)
    {
        if(airportDispatcher==null&&pause)return;
        EnsureAirportDispatcher();
        var bounds=screen;var reset=Settings.ResetMinutes;
        airportDispatcher.BeginInvoke(new Action(delegate {
            try {
                if(skylineAirportOverlay==null){if(pause)return;skylineAirportOverlay=new SkylineAirportOverlay();}
                skylineAirportOverlay.SetWindows(windows,bounds,scale,bottom,pause,reset);
            } catch(Exception ex) {Log.Write("Skyline airport overlay: "+ex.Message);}
        }));
    }

    void UpdateSlateWindows(List<SkylineAirportOverlay.WindowInfo> windows,bool pause,float scale,int bottom,bool dark)
    {
        if(airportDispatcher==null&&pause)return;
        EnsureAirportDispatcher();
        var bounds=screen;var reset=Settings.ResetMinutes;var speed=Settings.Speed;
        var art=Path.Combine(pageDir,"packs","skyline","window-art.json");
        airportDispatcher.BeginInvoke(new Action(delegate {
            try {
                if(slateWindowOverlay==null){if(pause)return;slateWindowOverlay=new SlateWindowOverlay(art);}
                slateWindowOverlay.SetWindows(windows,bounds,scale,bottom,pause,speed,reset,dark);
            } catch(Exception ex) {Log.Write("Slate window overlay: "+ex.Message);}
        }));
    }

    void UpdateBarnWindows(List<SkylineAirportOverlay.WindowInfo> windows,bool pause,float scale)
    {
        if(airportDispatcher==null&&pause)return;
        EnsureAirportDispatcher();var bounds=screen;var reset=Settings.ResetMinutes;var speed=Settings.Speed;
        airportDispatcher.BeginInvoke(new Action(delegate {
            try {
                if(barnWindowOverlay==null){if(pause)return;barnWindowOverlay=new BarnWindowOverlay();}
                barnWindowOverlay.SetWindows(windows,bounds,scale,pause,speed,reset);
            } catch(Exception ex) {Log.Write("Barn window overlay: "+ex.Message);}
        }));
    }

    void UpdateHighwayWindows(List<SkylineAirportOverlay.WindowInfo> windows,bool pause,float scale)
    {
        if(airportDispatcher==null&&pause)return;
        EnsureAirportDispatcher();var bounds=screen;var reset=Settings.ResetMinutes;var speed=Settings.Speed;
        airportDispatcher.BeginInvoke(new Action(delegate {
            try {
                if(highwayWindowOverlay==null){if(pause)return;highwayWindowOverlay=new HighwayWindowOverlay();}
                highwayWindowOverlay.SetWindows(windows,bounds,scale,pause,speed,reset);
            } catch(Exception ex) {Log.Write("Highway window overlay: "+ex.Message);}
        }));
    }

    void UpdateAirportOverlay(string data)
    {
        if(data.Length>200000)return;
        EnsureAirportDispatcher();
        lock(airportLock){
            pendingAirportFrame=data;pendingAirportBounds=screen;
            if(airportFrameQueued)return;
            airportFrameQueued=true;
        }
        airportDispatcher.BeginInvoke(new Action(ProcessAirportFrame));
    }

    void ProcessAirportFrame()
    {
        string data;Rectangle bounds;
        lock(airportLock){data=pendingAirportFrame;bounds=pendingAirportBounds;pendingAirportFrame=null;}
        if(data==null){lock(airportLock){airportFrameQueued=false;}return;}
        var parts=new List<AirportOverlay.Part>();
        foreach(string row in data.Split(';'))
        {
            if(row.Length==0)continue;
            string[] fields=row.Split(','); int x,y,w,h,rgb;
            if(fields.Length!=5||!int.TryParse(fields[0],out x)||!int.TryParse(fields[1],out y)||
               !int.TryParse(fields[2],out w)||!int.TryParse(fields[3],out h)||fields[4].Length!=7||fields[4][0]!='#'||
               !int.TryParse(fields[4].Substring(1),System.Globalization.NumberStyles.HexNumber,System.Globalization.CultureInfo.InvariantCulture,out rgb)||
               w<=0||h<=0||x < -bounds.Width||y < -bounds.Height||x > bounds.Width||y > bounds.Height||w>bounds.Width*2||h>bounds.Height*2)continue;
            parts.Add(new AirportOverlay.Part { Bounds=new Rectangle(x,y,w,h),Color=Color.FromArgb((rgb>>16)&255,(rgb>>8)&255,rgb&255) });
            if(parts.Count>=5000)break;
        }
        var snapshot=parts.ToArray();
        if(airportOverlay==null&&snapshot.Length>0)airportOverlay=new AirportOverlay(bounds);
        if(airportOverlay!=null)airportOverlay.UpdateParts(snapshot,bounds);
        lock(airportLock){
            if(pendingAirportFrame==null){airportFrameQueued=false;return;}
        }
        airportDispatcher.BeginInvoke(new Action(ProcessAirportFrame));
    }

    void UpdateSprite(string message)
    {
        var fields = message.Split('|');
        int id, left, top, width, height, bottom, speed;
        if (fields.Length < 2 || !int.TryParse(fields[1], out id) || id < 0 || id >= 4) return;
        if (fields.Length == 2)
        {
            if (spriteDispatcher != null) DispatchSprite(delegate { RemoveSprite(id); });
            return;
        }
        int growth = 100;
        if ((fields.Length != 10 && fields.Length != 11) ||
            (fields.Length == 11 && (!int.TryParse(fields[10],out growth) || growth < 100 || growth > 330)) ||
            !int.TryParse(fields[2], out left) || !int.TryParse(fields[3], out top) ||
            !int.TryParse(fields[4], out width) || !int.TryParse(fields[5], out height) ||
            !int.TryParse(fields[6], out bottom) || !int.TryParse(fields[7], out speed) ||
            width < 1 || width > 256 || height < 1 || height > 384 ||
            left < -256 || left > screen.Width || top < -384 || bottom > screen.Height ||
            top >= bottom || speed < 50 || speed > 200) return;

        Point position = PointToScreen(new Point(left, top));
        int generation = spriteGeneration;
        DispatchSprite(delegate {
            RemoveSprite(id);
            try
            {
                Bitmap body = ReadSprite(fields[8]), chute = null;
                if (body == null) return;
                try { chute = ReadSprite(fields[9]); }
                finally { if (chute == null) body.Dispose(); }
                if (chute == null) return;
                var sprite = new FallingSprite();
                fallingSprites[id] = sprite;
                sprite.BeginFall(position, new Size(width, height), position.Y + bottom - top,
                    width / 40.0 * speed / 100.0, body, chute, delegate(int x) {
                        RemoveSprite(id);
                        try {
                            BeginInvoke(new Action(delegate {
                                if (!shuttingDown && spriteGeneration == generation)
                                    Post(Json.Stringify(Json.Obj("t", "spriteLanded", "id", id, "left", left + x - position.X)));
                            }));
                        } catch (InvalidOperationException) {}
                    }, growth / 100.0);
            }
            catch (Exception ex) { RemoveSprite(id);Log.Write("Falling sprite: " + ex.Message); }
        });
    }

    void UpdateFlight(string message)
    {
        const int flightId = 4;
        if (message == "flight")
        {
            if (spriteDispatcher != null) DispatchSprite(delegate { RemoveSprite(flightId); });
            return;
        }
        string[] fields = message.Split('|');
        int left, top, width, height, endX, endY, duration;
        if (fields.Length != 10 ||
            !int.TryParse(fields[1], out left) || !int.TryParse(fields[2], out top) ||
            !int.TryParse(fields[3], out width) || !int.TryParse(fields[4], out height) ||
            !int.TryParse(fields[5], out endX) || !int.TryParse(fields[6], out endY) ||
            !int.TryParse(fields[7], out duration) ||
            width < 1 || width > 256 || height < 1 || height > 384 ||
            left < -width || left > screen.Width || endX < -width || endX > screen.Width ||
            top < -height || endY < -height ||
            top > screen.Height || endY > screen.Height || duration < 100 || duration > 180000) return;

        Point position = PointToScreen(new Point(left, top));
        DispatchSprite(delegate {
            RemoveSprite(flightId);
            Bitmap first = null, second = null;
            try
            {
                first = ReadSprite(fields[8]);
                second = ReadSprite(fields[9]);
                if (first == null || second == null) return;
                var sprite = new FallingSprite();
                fallingSprites[flightId] = sprite;
                sprite.BeginFlight(position, new Size(width, height), new Point(position.X + endX - left, position.Y + endY - top),
                    duration, first, second, delegate { RemoveSprite(flightId); });
                first = second = null;
            }
            catch (Exception ex) { RemoveSprite(flightId); Log.Write("Foreground flight: " + ex.Message); }
            finally
            {
                if (first != null) first.Dispose();
                if (second != null) second.Dispose();
            }
        });
    }

    void RemoveSprite(int id)
    {
        FallingSprite prior;
        if (!fallingSprites.TryGetValue(id, out prior)) return;
        fallingSprites.Remove(id);
        prior.Dispose();
    }

    public bool ResetTownWhenReady { get; set; }

    void WebDead(Exception ex)
    {
        if (shuttingDown) return;
        Log.Write("WebView2 became unavailable (runtime update or process exit); reattaching wallpaper window: " + ex.Message);
        Shutdown();
    }
    string PageUrl { get { return "https://app.local/" + page + "?wallpaper=1"; } }

    public void LoadPage(string newPage)
    {
        page = newPage;
        if (web.CoreWebView2 == null) return;
        try { web.CoreWebView2.Navigate(PageUrl); }
        catch (InvalidOperationException ex) { WebDead(ex); }
        catch (COMException ex) { WebDead(ex); }
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            if (!File.Exists(Path.Combine(pageDir, page)))
            {
                Fail(I18n.T("errNoPage", "path", Path.Combine(pageDir, page)));
                return;
            }
            if (!AttachToDesktop())
            {
                Fail(I18n.T("errNoDesktop"));
                return;
            }
            await web.EnsureCoreWebView2Async(null);
            if (shuttingDown || IsDisposed) return;
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("app.local", pageDir, CoreWebView2HostResourceAccessKind.Allow);
            WebViewPolicy.Configure(core);
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.NavigationStarting += delegate { sceneReady = false; };
            core.WebMessageReceived += delegate(object s, CoreWebView2WebMessageReceivedEventArgs a)
            {
                if (!WebViewPolicy.IsTrustedPage(a.Source)) return;
                string msg = null;
                try { msg = a.TryGetWebMessageAsString(); } catch { }
                string normalizedPage=page.Replace('\\','/');
                bool nativeSkyline=normalizedPage.StartsWith("packs/skyline_v2/",StringComparison.OrdinalIgnoreCase)||normalizedPage.StartsWith("packs/skyline/",StringComparison.OrdinalIgnoreCase)||normalizedPage.StartsWith("packs/barn/",StringComparison.OrdinalIgnoreCase)||normalizedPage.StartsWith("packs/highway/",StringComparison.OrdinalIgnoreCase);

                if(msg!=null&&msg.StartsWith("nightFirework|",StringComparison.Ordinal)&&string.Equals(normalizedPage,"packs/night_city/night_city.html",StringComparison.OrdinalIgnoreCase)&&PlayModeHook.IsPlayPage(page,a.Source)&&!manualPause&&lastPause==0&&desktopPolling&&sceneReady){
                    int color;
                    if(int.TryParse(msg.Substring("nightFirework|".Length),out color)&&color>=0&&color<5&&airportDispatcher!=null){
                        try{airportDispatcher.BeginInvoke(new Action(delegate {if(nightBoatOverlay!=null)nightBoatOverlay.LaunchFireworks(color);}));}catch(InvalidOperationException){}
                    }
                    return;
                }

                if(msg!=null && msg.StartsWith("sprite|")){
                    if(!nativeSkyline)try { UpdateSprite(msg); } catch(Exception ex){Log.Write("Falling sprite: "+ex.Message);}
                    return;
                }
                if (msg != "ready") return;
                sceneReady = true;
                ClearSprites();
                Post(Json.Stringify(Json.Obj("t","spriteSupport","nativeFall",!nativeSkyline,"nativeFlight",false)));
                if (ResetTownWhenReady)
                {
                    ResetTownWhenReady = false;
                    Post(Json.Stringify(Json.Obj("t", "restartTown")));
                }
                if (SettingsJson != null) core.PostWebMessageAsString(SettingsJson());
                lastWindows = ""; lastIslandWorkBottom=-1; lastPause = -1;
                PollIcons();
                PollWindows();
            };
            core.Navigate(PageUrl);
            iconTimer.Start();
            fgTimer.Start();
            Log.Write("WebView2 ready: " + core.Environment.BrowserVersionString);
        }
        catch (Exception ex)
        {
            if (shuttingDown || IsDisposed) return;
            Log.Write("Startup failed: " + ex);
            Fail(I18n.T("errStart", "msg", ex.Message));
        }
    }

    void Fail(string msg)
    {
        Log.Write(msg);
        MessageBox.Show(msg + "\n\n" + I18n.T("errSeeLog", "path", Log.FilePath), "Desktop Cities");
        Fatal = true;
        Shutdown();
    }

    public static string AttachMode = "progman";
    bool raised;
    IntPtr zAnchor;
    IntPtr winEventHook;
    Native.WinEventDelegate winEventProc;
    IntPtr foregroundEventHook;
    Native.WinEventDelegate foregroundEventProc;

    static IntPtr FindClassicWorker()
    {
        IntPtr host = IntPtr.Zero;
        Native.EnumWindows(delegate(IntPtr h, IntPtr l)
        {
            if (Native.FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero) { host = h; return false; }
            return true;
        }, IntPtr.Zero);
        return host != IntPtr.Zero ? Native.FindWindowEx(IntPtr.Zero, host, "WorkerW", null) : IntPtr.Zero;
    }

    static void RequestWorkerW(IntPtr progman, Func<bool> ready)
    {
        IntPtr res;
        Native.SendMessageTimeout(progman, 0x052C, new IntPtr(0xD), new IntPtr(1), 0, 1000, out res);
        for (int i = 0; i < 20 && !ready(); i++) Thread.Sleep(100);
    }

    bool AttachToDesktop()
    {
        selectedDisplay = Settings.SelectedDisplay();
        screen = selectedDisplay.Bounds;
        IntPtr progman = Native.FindWindow("Progman", null);
        if (progman == IntPtr.Zero) { Log.Write("Progman was not found"); return false; }
        IntPtr defView = Native.FindWindowEx(progman, IntPtr.Zero, "SHELLDLL_DefView", null);
        string mode;
        raised = defView != IntPtr.Zero;

        if (raised)
        {
            if (Native.FindWindowEx(progman, IntPtr.Zero, "WorkerW", null) == IntPtr.Zero)
                RequestWorkerW(progman, delegate { return Native.FindWindowEx(progman, IntPtr.Zero, "WorkerW", null) != IntPtr.Zero; });
            IntPtr listView = Native.FindWindowEx(defView, IntPtr.Zero, "SysListView32", null);
            if (AttachMode == "legacy")
            {
                parentHwnd = Native.FindWindowEx(progman, IntPtr.Zero, "WorkerW", null);
                if (parentHwnd == IntPtr.Zero) { Log.Write("WorkerW was not found"); return false; }
                insertAfter = IntPtr.Zero; raised = false; mode = "24H2+ legacy WorkerW child window";
            }
            else if (AttachMode == "defview" && listView != IntPtr.Zero)
            {
                parentHwnd = defView; insertAfter = listView; zAnchor = listView;
                mode = "24H2+: layered child of the icon view (DefView), below the icon list";
            }
            else
            {
                parentHwnd = progman; insertAfter = defView; zAnchor = defView;
                mode = "24H2+: layered child of Progman, below the icon layer";
            }
            if (raised)
            {
                int ex = Native.GetWindowLong(Handle, Native.GWL_EXSTYLE);
                Native.SetWindowLong(Handle, Native.GWL_EXSTYLE, ex | Native.WS_EX_LAYERED);
                Native.SetLayeredWindowAttributes(Handle, 0, 255, Native.LWA_ALPHA);
            }
        }
        else
        {
            IntPtr worker = FindClassicWorker();
            if (worker == IntPtr.Zero)
            {
                RequestWorkerW(progman, delegate { return FindClassicWorker() != IntPtr.Zero; });
                worker = FindClassicWorker();
            }
            if (worker == IntPtr.Zero) { Log.Write("WorkerW was not found / SHELLDLL_DefView"); return false; }
            parentHwnd = worker; insertAfter = IntPtr.Zero; mode = "Legacy top-level WorkerW child window";
        }

        int style = Native.GetWindowLong(Handle, Native.GWL_STYLE);
        style = (style & ~(Native.WS_POPUP | Native.WS_CAPTION | Native.WS_THICKFRAME)) | Native.WS_CHILD | Native.WS_VISIBLE;
        Native.SetWindowLong(Handle, Native.GWL_STYLE, style);
        Native.SetParent(Handle, parentHwnd);

        PositionOnDisplay();
        EnsureZOrder();

        if (raised)
        {
            uint pid;
            Native.GetWindowThreadProcessId(progman, out pid);
            winEventProc = delegate(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time)
            {
                if (desktopPolling && idObject == 0 && !shuttingDown && IsHandleCreated) EnsureZOrder();
            };
            winEventHook = Native.SetWinEventHook(0x8000 /* OBJECT_CREATE */, 0x8004 /* OBJECT_REORDER */, IntPtr.Zero,
                winEventProc, pid, 0, 0 /* WINEVENT_OUTOFCONTEXT */);
        }
        foregroundEventProc = delegate(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time)
        {
            if (!desktopPolling || shuttingDown || !IsHandleCreated) return;
            try { BeginInvoke(new Action(delegate { if (!shuttingDown && !IsDisposed) PollWindows(); })); }
            catch (InvalidOperationException) { }
        };
        foregroundEventHook = Native.SetWinEventHook(3 /* EVENT_SYSTEM_FOREGROUND */, 3, IntPtr.Zero,
            foregroundEventProc, 0, 0, 0 /* WINEVENT_OUTOFCONTEXT */);
        Log.Write(string.Format("Attached ({0}); screen {1}", mode, screen));
        return true;
    }

    int zFixes;
    void EnsureZOrder()
    {
        if (!raised || zAnchor == IntPtr.Zero || !Native.IsWindow(zAnchor)) return;
        bool fixedAny = false;
        if (Native.GetWindow(zAnchor, 2 /* GW_HWNDNEXT */) != Handle)
        {
            Native.SetWindowPos(Handle, zAnchor, 0, 0, 0, 0, Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE);
            fixedAny = true;
        }
        if (AttachMode == "progman")
        {
            for (IntPtr w = Native.FindWindowEx(parentHwnd, IntPtr.Zero, "WorkerW", null); w != IntPtr.Zero;
                 w = Native.FindWindowEx(parentHwnd, w, "WorkerW", null))
            {
                if (Native.GetWindow(w, 2) != IntPtr.Zero)
                {
                    Native.SetWindowPos(w, new IntPtr(1) /* HWND_BOTTOM */, 0, 0, 0, 0, Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE);
                    fixedAny = true;
                }
            }
        }
        if (fixedAny && ++zFixes <= 20) Log.Write("Restored the wallpaper window order after Explorer rearranged windows");
    }

    void PositionOnDisplay()
    {
        var pt = new Native.POINT { X = screen.X, Y = screen.Y };
        Native.ScreenToClient(parentHwnd, ref pt);
        Native.SetWindowPos(Handle, insertAfter, pt.X, pt.Y, screen.Width, screen.Height,
            Native.SWP_NOACTIVATE | Native.SWP_SHOWWINDOW | Native.SWP_FRAMECHANGED);
    }

    public void RefreshDisplay()
    {
        var display = Settings.SelectedDisplay();
        if (display == null || !IsHandleCreated || !Native.IsWindow(parentHwnd)) return;
        selectedDisplay = display;
        if (screen == display.Bounds) return;
        screen = display.Bounds;
        ClearSprites();
        PositionOnDisplay();
        lastWindows = "";
        lastPause = -1;
        PollWindows();
    }

    bool desktopPolling = true;

    public void SetDesktopPolling(bool enabled)
    {
        desktopPolling = enabled;
        if(!enabled) {
            var normalized=page.Replace('\\','/');
            if(normalized.StartsWith("packs/night_city/",StringComparison.OrdinalIgnoreCase))UpdateNightBoat(Rectangle.Empty,true);
            if(normalized.StartsWith("packs/green_island/",StringComparison.OrdinalIgnoreCase))UpdateIslandWindows(new Rectangle[0],true,1,false);
            if(normalized.StartsWith("packs/skyline_v2/",StringComparison.OrdinalIgnoreCase)&&airportDispatcher!=null)
                airportDispatcher.BeginInvoke(new Action(delegate {if(skylineAirportOverlay!=null)skylineAirportOverlay.SetPaused(true);}));
            if(normalized.StartsWith("packs/skyline/",StringComparison.OrdinalIgnoreCase)&&airportDispatcher!=null)
                airportDispatcher.BeginInvoke(new Action(delegate {if(slateWindowOverlay!=null)slateWindowOverlay.SetPaused(true);}));
            if(normalized.StartsWith("packs/barn/",StringComparison.OrdinalIgnoreCase)&&airportDispatcher!=null)
                airportDispatcher.BeginInvoke(new Action(delegate {if(barnWindowOverlay!=null)barnWindowOverlay.SetPaused(true);}));
            if(normalized.StartsWith("packs/highway/",StringComparison.OrdinalIgnoreCase)&&airportDispatcher!=null)
                airportDispatcher.BeginInvoke(new Action(delegate {if(highwayWindowOverlay!=null)highwayWindowOverlay.SetPaused(true);}));
            return;
        }
        PollIcons();
        PollWindows();
    }

    internal static Rectangle NightBoatRoof(List<KeyValuePair<long,Native.RECT>> windows,HashSet<long> maximized,Rectangle screen)
    {
        double scale=Math.Max(.5,screen.Height/288.0);
        Rectangle best=Rectangle.Empty;
        for(int i=0;i<windows.Count;i++){
            var item=windows[i];var r=item.Value;
            int y=r.Top-screen.Top;
            if(maximized.Contains(item.Key)||y<13*scale||y>=screen.Height-5*scale)continue;
            var spans=new List<Point> {new Point(Math.Max(4,r.Left-screen.Left),Math.Min(screen.Width-4,r.Right-screen.Left))};
            for(int j=0;j<i;j++){
                var f=windows[j].Value;
                int left=f.Left-screen.Left,right=f.Right-screen.Left,top=f.Top-screen.Top,bottom=f.Bottom-screen.Top;
                if(top>=y||bottom<=y-22*scale)continue;
                var next=new List<Point>();
                foreach(var span in spans){
                    if(right<=span.X||left>=span.Y){next.Add(span);continue;}
                    if(left-2>span.X)next.Add(new Point(span.X,left-2));
                    if(right+2<span.Y)next.Add(new Point(right+2,span.Y));
                }
                spans=next;
            }
            foreach(var span in spans){
                int width=span.Y-span.X;
                if(width>=26*scale&&width>best.Width)best=new Rectangle(span.X,y,width,1);
            }
        }
        return best;
    }

    internal static Rectangle[] IslandWindowRoofs(List<KeyValuePair<long,Native.RECT>> windows,HashSet<long> maximized,Rectangle screen,float scale)
    {
        var result=new List<Rectangle>();
        for(int i=0;i<windows.Count&&result.Count<2;i++){
            var item=windows[i];var r=item.Value;int y=r.Top-screen.Top;
            if(maximized.Contains(item.Key)||y<34*scale||y>screen.Height-12*scale)continue;
            var spans=new List<Point> {new Point(Math.Max((int)(4*scale),r.Left-screen.Left+(int)(4*scale)),Math.Min(screen.Width-(int)(4*scale),r.Right-screen.Left-(int)(4*scale)))};
            for(int j=0;j<i;j++){
                var f=windows[j].Value;int left=f.Left-screen.Left,right=f.Right-screen.Left,top=f.Top-screen.Top,bottom=f.Bottom-screen.Top;
                if(top>=y||bottom<=y-45*scale)continue;
                var next=new List<Point>();
                foreach(var span in spans){
                    if(right<=span.X||left>=span.Y){next.Add(span);continue;}
                    if(left-2>span.X)next.Add(new Point(span.X,left-2));
                    if(right+2<span.Y)next.Add(new Point(right+2,span.Y));
                }
                spans=next;
            }
            Point best=Point.Empty;
            foreach(var span in spans)if(span.Y-span.X>best.Y-best.X)best=span;
            if(best.Y-best.X>=120*scale)result.Add(new Rectangle(best.X,y,best.Y-best.X,1));
        }
        return result.ToArray();
    }

    void PollIcons()
    {
        if(!desktopPolling) return;
        RefreshDisplay();
        EnsureZOrder();
    }

    void PollWindows()
    {
        if (!desktopPolling || !sceneReady) return;
        if (web.CoreWebView2 == null) return;
        var windows = new List<KeyValuePair<long, Native.RECT>>();
        var maximizedWindows = new HashSet<long>();
        bool fullscreen = false;
        uint ownPid = (uint)Process.GetCurrentProcess().Id;
        uint shellPid = 0;
        var taskbar = Native.FindWindow("Shell_TrayWnd", null);
        if (taskbar != IntPtr.Zero) Native.GetWindowThreadProcessId(taskbar, out shellPid);
        Native.EnumWindows(delegate(IntPtr hwnd, IntPtr unused)
        {
            if (hwnd == IntPtr.Zero || hwnd == Handle || !Native.IsWindowVisible(hwnd) || Native.IsIconic(hwnd)) return true;
            uint pid;
            Native.GetWindowThreadProcessId(hwnd, out pid);
            if (pid == ownPid) return true;
            int cloaked = 0;
            if (Native.DwmGetWindowAttribute(hwnd, 14 /* DWMWA_CLOAKED */, out cloaked, 4) == 0 && cloaked != 0) return true;

            var cls = new StringBuilder(64);
            Native.GetClassName(hwnd, cls, 64);
            string className = cls.ToString();
            if (className == "Progman" || className == "WorkerW" || className == "Shell_TrayWnd" || className == "Shell_SecondaryTrayWnd" ||
                className == "#32768" || className == "tooltips_class32" ||
                className == "Xaml_WindowedPopupClass" || className == "Microsoft.UI.Content.PopupWindowSiteBridge") return true;

            int style = Native.GetWindowLong(hwnd, Native.GWL_STYLE);
            int exStyle = Native.GetWindowLong(hwnd, Native.GWL_EXSTYLE);
            bool captionless = (style & Native.WS_CAPTION) != Native.WS_CAPTION;
            bool popup = (style & Native.WS_POPUP) != 0;
            if (captionless && ((exStyle & Native.WS_EX_NOACTIVATE) != 0 ||
                (popup && pid == shellPid && shellPid != 0))) return true;

            Native.RECT rect;
            if (!Native.GetWindowRect(hwnd, out rect)) return true;
            if (rect.Right - rect.Left < 120 || rect.Bottom - rect.Top < 80) return true;
            if (rect.Right <= screen.Left || rect.Left >= screen.Right || rect.Bottom <= screen.Top || rect.Top >= screen.Bottom) return true;
            if (rect.Left <= screen.Left + 1 && rect.Top <= screen.Top + 1 && rect.Right >= screen.Right - 1 && rect.Bottom >= screen.Bottom - 1)
                fullscreen = true;
            Native.RECT visibleFrame;
            if (Native.DwmGetWindowAttribute(hwnd, 9 /* DWMWA_EXTENDED_FRAME_BOUNDS */, out visibleFrame, Marshal.SizeOf(typeof(Native.RECT))) == 0
                && visibleFrame.Right > visibleFrame.Left && visibleFrame.Bottom > visibleFrame.Top)
                rect = visibleFrame;
            windows.Add(new KeyValuePair<long, Native.RECT>(hwnd.ToInt64(), rect));
            if (Native.IsZoomed(hwnd)) maximizedWindows.Add(hwnd.ToInt64());
            return true;
        }, IntPtr.Zero);

        var sb = new StringBuilder("{\"t\":\"windows\",\"r\":[");
        for (int i = 0; i < windows.Count; i++)
        {
            var item = windows[i];
            Native.RECT r = item.Value;
            if (i > 0) sb.Append(',');
            sb.Append("{\"id\":\"").Append(item.Key.ToString(System.Globalization.CultureInfo.InvariantCulture)).Append("\",\"max\":")
              .Append(maximizedWindows.Contains(item.Key) ? "true" : "false").Append(",\"b\":[")
              .Append(r.Left - screen.X).Append(',').Append(r.Top - screen.Y).Append(',')
              .Append(r.Right - screen.X).Append(',').Append(r.Bottom - screen.Y).Append("]}");
        }
        sb.Append("],\"workBottom\":").Append(selectedDisplay.WorkingArea.Bottom - screen.Top).Append("}");
        string json = sb.ToString();
        bool nightCity=page.Replace('\\','/').StartsWith("packs/night_city/",StringComparison.OrdinalIgnoreCase);
        bool island=page.Replace('\\','/').StartsWith("packs/green_island/",StringComparison.OrdinalIgnoreCase);
        bool skylineV2=page.Replace('\\','/').StartsWith("packs/skyline_v2/",StringComparison.OrdinalIgnoreCase);
        bool slate=page.Replace('\\','/').StartsWith("packs/skyline/",StringComparison.OrdinalIgnoreCase);
        bool barn=page.Replace('\\','/').StartsWith("packs/barn/",StringComparison.OrdinalIgnoreCase);
        bool highway=page.Replace('\\','/').StartsWith("packs/highway/",StringComparison.OrdinalIgnoreCase);
        if (json != lastWindows)
        {
            lastWindows = json;
            if(!nightCity&&!island&&!skylineV2&&!slate&&!barn&&!highway)Post(json);
        }

        bool pause = manualPause || fullscreen;
        if(nightCity){
            var covered=new Rectangle[windows.Count];
            for(int i=0;i<windows.Count;i++){var r=windows[i].Value;covered[i]=Rectangle.FromLTRB(r.Left-screen.X,r.Top-screen.Y,r.Right-screen.X,r.Bottom-screen.Y);}
            UpdateNightBoat(NightBoatRoof(windows,maximizedWindows,screen),pause,covered);
        }
        if(island||skylineV2||slate||barn||highway){
            float scale;using(var g=CreateGraphics())scale=Math.Max(.5f,g.DpiX/96f);
            if(island){
                bool dark=false;
                try {dark=Convert.ToInt32(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize","AppsUseLightTheme",1))==0;}catch { }
                UpdateIslandWindows(IslandWindowRoofs(windows,maximizedWindows,screen,scale),pause,scale,dark);
            }else{
                var nativeWindows=new List<SkylineAirportOverlay.WindowInfo>();
                foreach(var item in windows){var r=item.Value;nativeWindows.Add(new SkylineAirportOverlay.WindowInfo{Id=item.Key,Bounds=Rectangle.FromLTRB(r.Left-screen.X,r.Top-screen.Y,r.Right-screen.X,r.Bottom-screen.Y),Maximized=maximizedWindows.Contains(item.Key)});}
                if(skylineV2)UpdateSkylineAirports(nativeWindows,pause,scale,selectedDisplay.WorkingArea.Bottom-screen.Top);
                else if(barn)UpdateBarnWindows(nativeWindows,pause,scale);
                else if(highway)UpdateHighwayWindows(nativeWindows,pause,scale);
                else{
                    bool dark=false;
                    try {dark=Convert.ToInt32(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize","AppsUseLightTheme",1))==0;}catch { }
                    UpdateSlateWindows(nativeWindows,pause,scale,selectedDisplay.WorkingArea.Bottom-screen.Top,dark);
                }
            }
            if(!barn&&!highway){int bottom=selectedDisplay.WorkingArea.Bottom-screen.Top;
                if(bottom!=lastIslandWorkBottom){lastIslandWorkBottom=bottom;Post(Json.Stringify(Json.Obj("t","workArea","workBottom",bottom)));}}
        }
        int p = pause ? 1 : 0;
        if (p == lastPause) return;
        lastPause = p;
        Post("{\"t\":\"pause\",\"v\":" + (pause ? "true" : "false") + "}");
        Log.Write(pause ? (fullscreen ? "Paused (full-screen window or manual pause)" : "Paused manually") : "Resumed animation");
    }

    public void Shutdown()
    {
        if (shuttingDown) return;
        shuttingDown = true;
        ClearSprites(true);
        iconTimer.Stop(); fgTimer.Stop();
        reader.Dispose();
        IntPtr parent = parentHwnd;
        try { web.Dispose(); } catch { }
        if (IsHandleCreated) { Native.SetParent(Handle, IntPtr.Zero); Hide(); }
        if (parent != IntPtr.Zero && Native.IsWindow(parent))
            Native.RedrawWindow(parent, IntPtr.Zero, IntPtr.Zero, 0x1 | 0x4 | 0x80 | 0x100);
        Close();
    }

    protected override void OnHandleDestroyed(EventArgs e)
    {
        ClearSprites(true);
        if (winEventHook != IntPtr.Zero) { Native.UnhookWinEvent(winEventHook); winEventHook = IntPtr.Zero; }
        if (foregroundEventHook != IntPtr.Zero) { Native.UnhookWinEvent(foregroundEventHook); foregroundEventHook = IntPtr.Zero; }
        iconTimer.Stop(); fgTimer.Stop();
        reader.Dispose();
        base.OnHandleDestroyed(e);
    }
}

class IconReader : IDisposable
{
    IntPtr listView, proc, mem;

    static List<Native.RECT> ReadITopBoxes(Rectangle monitor, out bool visible)
    {
        visible = false;
        var result = new List<Native.RECT>();

        if (monitor.IsEmpty) return result;
        Native.EnumWindowsProc collect = delegate(IntPtr hwnd, IntPtr unused)
        {
            uint pid;
            Native.GetWindowThreadProcessId(hwnd, out pid);
            if (!IsITopProcess(pid)) return true;
            AddITopWindow(hwnd, monitor, result);
            Native.EnumChildWindows(hwnd, delegate(IntPtr child, IntPtr ignored)
            {
                AddITopWindow(child, monitor, result);
                return true;
            }, IntPtr.Zero);
            return true;
        };
        Native.EnumWindows(collect, IntPtr.Zero);
        visible = result.Count > 0;
        return result;
    }

    static bool IsITopProcess(uint pid)
    {
        if (pid == 0) return false;
        try
        {
            string name = Process.GetProcessById((int)pid).ProcessName;
            return string.Equals(name, "iEasyDesk", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(name, "IEDDW", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(name, "IEDHook", StringComparison.OrdinalIgnoreCase);
        }
        catch { return false; }
    }

    static void AddITopWindow(IntPtr hwnd, Rectangle monitor, List<Native.RECT> result)
    {
        if (hwnd == IntPtr.Zero || !Native.IsWindowVisible(hwnd) || Native.IsIconic(hwnd)) return;
        uint pid;
        Native.GetWindowThreadProcessId(hwnd, out pid);
        if (pid == 0) return;
        if (!IsITopProcess(pid)) return;
        var r = new Native.RECT();
        if (!Native.GetWindowRect(hwnd, out r)) return;
        int width = r.Right - r.Left, height = r.Bottom - r.Top;
        if (width < 60 || height < 40 || width > monitor.Width * .8 || height > monitor.Height * .8) return;
        if (r.Right <= monitor.Left || r.Left >= monitor.Right || r.Bottom <= monitor.Top || r.Top >= monitor.Bottom) return;
        // iTop's desktop boxes group icons in their own windows. Their window bounds
        // are the best safe approximation when Explorer's SysListView32 is hidden.
        result.Add(r);
    }

    static IntPtr FindListView()
    {
        IntPtr defView = IntPtr.Zero;
        IntPtr progman = Native.FindWindow("Progman", null);
        if (progman != IntPtr.Zero) defView = Native.FindWindowEx(progman, IntPtr.Zero, "SHELLDLL_DefView", null);
        if (defView == IntPtr.Zero)
        {
            Native.EnumWindows(delegate(IntPtr h, IntPtr l)
            {
                IntPtr d = Native.FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null);
                if (d != IntPtr.Zero) { defView = d; return false; }
                return true;
            }, IntPtr.Zero);
        }
        return defView == IntPtr.Zero ? IntPtr.Zero : Native.FindWindowEx(defView, IntPtr.Zero, "SysListView32", null);
    }

    bool Open()
    {
        Close();
        listView = FindListView();
        if (listView == IntPtr.Zero) return false;
        uint pid;
        Native.GetWindowThreadProcessId(listView, out pid);
        proc = Native.OpenProcess(0x0008 | 0x0010 | 0x0020, false, pid);   // VM_OPERATION | VM_READ | VM_WRITE
        if (proc == IntPtr.Zero) return false;
        mem = Native.VirtualAllocEx(proc, IntPtr.Zero, new IntPtr(64), 0x1000 | 0x2000, 0x04);
        return mem != IntPtr.Zero;
    }

    public List<Native.RECT> Read(Rectangle monitor, out bool visible)
    {
        List<Native.RECT> iTop = ReadITopBoxes(monitor, out visible);
        if (visible) return iTop;
        visible = false;
        if (listView == IntPtr.Zero || mem == IntPtr.Zero || !Native.IsWindow(listView)) { if (!Open()) return ReadITopBoxes(monitor, out visible); }
        visible = Native.IsWindowVisible(listView);
        var result = new List<Native.RECT>();
        if (!visible) return ReadITopBoxes(monitor, out visible);
        int count = (int)Native.SendMessage(listView, 0x1004 /* LVM_GETITEMCOUNT */, IntPtr.Zero, IntPtr.Zero);
        if (count <= 0) return ReadITopBoxes(monitor, out visible);
        var origin = new Native.POINT();
        Native.ClientToScreen(listView, ref origin);
        for (int i = 0; i < count; i++)
        {
            var r = new Native.RECT();
            IntPtr n;
            if (!Native.WriteProcessMemory(proc, mem, ref r, 16, out n)) { Close(); return null; }
            Native.SendMessage(listView, 0x100E /* LVM_GETITEMRECT */, new IntPtr(i), mem);
            if (!Native.ReadProcessMemory(proc, mem, out r, 16, out n)) { Close(); return null; }
            r.Left += origin.X; r.Right += origin.X; r.Top += origin.Y; r.Bottom += origin.Y;
            result.Add(r);
        }
        return result;
    }

    void Close()
    {
        if (mem != IntPtr.Zero && proc != IntPtr.Zero) Native.VirtualFreeEx(proc, mem, IntPtr.Zero, 0x8000);
        if (proc != IntPtr.Zero) Native.CloseHandle(proc);
        mem = proc = IntPtr.Zero;
    }

    public void Dispose() { Close(); }
}

static class Native
{
    public const int GWL_STYLE = -16, GWL_EXSTYLE = -20, WS_EX_LAYERED = 0x00080000, WS_EX_NOACTIVATE = 0x08000000;
    public const uint LWA_ALPHA = 0x2, SWP_NOSIZE = 0x0001, SWP_NOMOVE = 0x0002;
    public const uint MOD_ALT = 0x1, MOD_CONTROL = 0x2, MOD_NOREPEAT = 0x4000;
    public const int SW_SHOW = 5, SW_RESTORE = 9;
    [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr h, int id, uint modifiers, uint vk);
    [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int val, int size);
    [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr h, int id);
    [DllImport("user32.dll")] public static extern bool AllowSetForegroundWindow(int pid);
    [DllImport("user32.dll")] public static extern uint GetDpiForSystem();
    [DllImport("wtsapi32.dll", CharSet = CharSet.Unicode)] public static extern bool WTSQuerySessionInformation(IntPtr server, int session, int infoClass, out IntPtr buffer, out int bytes);
    [DllImport("wtsapi32.dll")] public static extern void WTSFreeMemory(IntPtr p);
    public delegate void WinEventDelegate(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time);
    [DllImport("user32.dll")] public static extern bool SetLayeredWindowAttributes(IntPtr h, uint key, byte alpha, uint flags);
    [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint cmd);
    [DllImport("user32.dll")] public static extern IntPtr SetWinEventHook(uint min, uint max, IntPtr mod, WinEventDelegate proc, uint pid, uint tid, uint flags);
    [DllImport("user32.dll")] public static extern bool UnhookWinEvent(IntPtr hook);
    public const int WS_CHILD = 0x40000000, WS_VISIBLE = 0x10000000, WS_POPUP = unchecked((int)0x80000000);
    public const int WS_CAPTION = 0x00C00000, WS_THICKFRAME = 0x00040000;
    public const uint SWP_NOACTIVATE = 0x0010, SWP_SHOWWINDOW = 0x0040, SWP_FRAMECHANGED = 0x0020;

    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] public struct LowLevelMouseData { public POINT Point; public uint MouseData,Flags,Time; public UIntPtr ExtraInfo; }
    public delegate IntPtr LowLevelMouseProc(int code,IntPtr message,IntPtr data);
    [DllImport("user32.dll",SetLastError=true)] public static extern IntPtr SetWindowsHookEx(int id,LowLevelMouseProc callback,IntPtr module,uint threadId);
    [DllImport("user32.dll",SetLastError=true)] public static extern bool UnhookWindowsHookEx(IntPtr hook);
    [DllImport("user32.dll")] public static extern IntPtr CallNextHookEx(IntPtr hook,int code,IntPtr message,IntPtr data);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] public static extern IntPtr GetModuleHandle(string name);
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string cls, string title);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string title);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr parent, EnumWindowsProc cb, IntPtr lParam);
    [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint msg, IntPtr w, IntPtr l, uint flags, uint timeout, out IntPtr result);
    [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] public static extern IntPtr SetParent(IntPtr child, IntPtr parent);
    [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int index);
    [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int index, int value);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
    [DllImport("user32.dll")] public static extern bool ScreenToClient(IntPtr h, ref POINT p);
    [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
    [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
    [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder sb, int max);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] public static extern bool RedrawWindow(IntPtr h, IntPtr rect, IntPtr rgn, uint flags);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attribute, out int value, int size);
    [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attribute, out RECT value, int size);
    [DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
    [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll")] public static extern IntPtr VirtualAllocEx(IntPtr proc, IntPtr addr, IntPtr size, uint type, uint protect);
    [DllImport("kernel32.dll")] public static extern bool VirtualFreeEx(IntPtr proc, IntPtr addr, IntPtr size, uint type);
    [DllImport("kernel32.dll")] public static extern bool WriteProcessMemory(IntPtr proc, IntPtr addr, ref RECT buf, int size, out IntPtr written);
    [DllImport("kernel32.dll")] public static extern bool ReadProcessMemory(IntPtr proc, IntPtr addr, out RECT buf, int size, out IntPtr read);
}

// Desktop Cities has its own data and instance identity; isolated profiles support installation QA.
static class InstallProfile
{
    public static readonly string Override = Environment.GetEnvironmentVariable("DESKLAND_PROFILE_DIR");
    public static readonly bool Isolated = !string.IsNullOrEmpty(Override);
    public static readonly string DataDir = Isolated ? Path.GetFullPath(Override) : Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PetMePlease");
    public static readonly string Suffix = MakeSuffix();
    static string MakeSuffix()
    {
        if (!Isolated) return "_Preview";
        using (var hash = System.Security.Cryptography.SHA256.Create())
            return "_Preview_" + BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(DataDir.ToUpperInvariant()))).Replace("-", "").Substring(0, 24);
    }

    // An installer may only close the instance using this exact executable path.
    public static int StopInstalled()
    {
        foreach (Process process in Process.GetProcessesByName("DesktopCities"))
        {
            using (process)
            {
                if (process.Id == Process.GetCurrentProcess().Id) continue;
                try
                {
                    if (!string.Equals(process.MainModule.FileName, Application.ExecutablePath, StringComparison.OrdinalIgnoreCase)) continue;
                    EventWaitHandle ev;
                    if (!EventWaitHandle.TryOpenExisting(Program.ExitEventName, out ev)) return 1;
                    using (ev) ev.Set();
                    if (!process.WaitForExit(10000)) return 1;
                }
                catch (InvalidOperationException) { }
                catch { return 1; }
            }
        }
        return 0;
    }
}
