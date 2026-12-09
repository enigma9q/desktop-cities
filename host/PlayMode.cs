using System;
using System.Drawing;
using System.Runtime.InteropServices;

// An opt-in observer: it never changes or consumes the input event.
sealed class PlayModeHook : IDisposable
{
    readonly Action<Point> clicked;
    readonly Native.LowLevelMouseProc callback;
    IntPtr hook;
    public bool Enabled { get { return hook!=IntPtr.Zero; } }
    public PlayModeHook(Action<Point> onClick){clicked=onClick;callback=OnMouse;}
    public bool SetEnabled(bool enabled,out int error)
    {
        error=0;
        if(enabled==Enabled)return true;
        if(enabled){
            hook=Native.SetWindowsHookEx(14 /* WH_MOUSE_LL */,callback,Native.GetModuleHandle(null),0);
            if(hook==IntPtr.Zero){error=Marshal.GetLastWin32Error();return false;}
            return true;
        }
        if(!Native.UnhookWindowsHookEx(hook)){error=Marshal.GetLastWin32Error();return false;}
        hook=IntPtr.Zero;return true;
    }
    IntPtr OnMouse(int code,IntPtr message,IntPtr data)
    {
        try {
            if(code>=0&&message.ToInt64()==0x0201 /* WM_LBUTTONDOWN */&&data!=IntPtr.Zero){
                var input=(Native.LowLevelMouseData)Marshal.PtrToStructure(data,typeof(Native.LowLevelMouseData));
                clicked(new Point(input.Point.X,input.Point.Y));
            }
        } catch { /* Never interfere with the system's input chain. */ }
        return Native.CallNextHookEx(hook,code,message,data);
    }
    public void Dispose(){int error;SetEnabled(false,out error);}

    internal static bool TryNormalize(Rectangle display,Point click,out double x,out double y)
    {
        x=y=0;
        if(display.Width<=0||display.Height<=0||!display.Contains(click))return false;
        x=(click.X-(double)display.Left)/display.Width;
        y=(click.Y-(double)display.Top)/display.Height;
        return true;
    }
    internal static bool IsPlayPage(string page,string source)
    {
        Uri uri;
        string normalized=(page??"").Replace('\\','/');
        string[] supported={"packs/highway/highway.html","packs/barn/barn.html","packs/night_city/night_city.html",
            "packs/builders/builders.html","packs/medieval/medieval.html","packs/1990s/1990s.html",
            "packs/green_island/green_island.html","packs/skyline/skyline.html","packs/skyline_v2/skyline.html"};
        return Array.Exists(supported,p=>string.Equals(p,normalized,StringComparison.OrdinalIgnoreCase))&&
            Uri.TryCreate(source,UriKind.Absolute,out uri)&&uri.Scheme==Uri.UriSchemeHttps&&uri.IsDefaultPort&&uri.UserInfo.Length==0&&
            string.Equals(uri.Host,"app.local",StringComparison.OrdinalIgnoreCase)&&
            string.Equals(uri.AbsolutePath,"/"+normalized,StringComparison.OrdinalIgnoreCase);
    }
}
