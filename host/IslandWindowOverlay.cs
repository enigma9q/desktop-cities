using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Windows.Forms;

// Green Island's window-top animation runs on the native overlay thread.
sealed class IslandWindowOverlay : Form
{
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer { Interval=33 };
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Dictionary<string,Bitmap> sprites=new Dictionary<string,Bitmap>();
    readonly Dictionary<string,Dictionary<string,Color>> palettes=new Dictionary<string,Dictionary<string,Color>>();
    Rectangle[] roofs=new Rectangle[0];
    Rectangle display;
    float scale=1;
    bool paused,dark;
    double elapsed,last;

    public IslandWindowOverlay(string artPath)
    {
        var root=(Dictionary<string,object>)Json.Parse(File.ReadAllText(artPath));
        foreach(string theme in new[] {"day","night"}){
            var data=(Dictionary<string,object>)root[theme];
            var palette=(Dictionary<string,object>)data["palette"];
            var colors=new Dictionary<string,Color>();
            foreach(var pair in palette)colors[pair.Key]=ColorTranslator.FromHtml((string)pair.Value);
            palettes[theme]=colors;
            foreach(var pair in (Dictionary<string,object>)data["sprites"]){
                var bitmap=new Bitmap(32,24,PixelFormat.Format32bppArgb);
                using(var pen=Graphics.FromImage(bitmap)){
                    pen.Clear(Color.Transparent);
                    foreach(object entry in (IEnumerable)pair.Value){
                        var p=(IList)entry;
                        using(var brush=new SolidBrush(ColorTranslator.FromHtml((string)p[4])))
                            pen.FillRectangle(brush,Convert.ToSingle(p[0]),Convert.ToSingle(p[1]),Convert.ToSingle(p[2]),Convert.ToSingle(p[3]));
                    }
                }
                sprites[theme+"/"+pair.Key]=bitmap;
            }
        }
        FormBorderStyle=FormBorderStyle.None;AutoScaleMode=AutoScaleMode.None;
        ShowInTaskbar=false;TopMost=true;BackColor=Color.Magenta;TransparencyKey=BackColor;DoubleBuffered=true;
        timer.Tick+=delegate {Tick();};timer.Start();
    }
    public void SetState(Rectangle[] next,Rectangle screen,float dpiScale,bool isDark,bool pause)
    {
        Advance();var previous=roofs;roofs=next;display=screen;scale=dpiScale;dark=isDark;paused=pause;
        if(Bounds!=screen)Bounds=screen;
        if(paused||roofs.Length==0){Hide();return;}
        if(!Visible){Show();Native.SetWindowPos(Handle,new IntPtr(-1),0,0,0,0,Native.SWP_NOMOVE|Native.SWP_NOSIZE|Native.SWP_NOACTIVATE|Native.SWP_SHOWWINDOW);}
        foreach(var roof in previous)InvalidateStrip(roof);
        foreach(var roof in roofs)InvalidateStrip(roof);
    }
    void Advance(){double now=clock.Elapsed.TotalSeconds;if(!paused)elapsed+=Math.Max(0,now-last);last=now;}
    void InvalidateStrip(Rectangle r){Invalidate(new Rectangle(r.Left-(int)(3*scale),r.Top-(int)(48*scale),r.Width+(int)(6*scale),(int)(50*scale)));}
    void Tick(){Advance();if(!paused&&Visible)foreach(var roof in roofs)InvalidateStrip(roof);}
    protected override void OnPaintBackground(PaintEventArgs e){e.Graphics.Clear(BackColor);}
    protected override void OnPaint(PaintEventArgs e)
    {
        string theme=dark?"night":"day";var P=palettes[theme];
        var pen=e.Graphics;pen.InterpolationMode=InterpolationMode.NearestNeighbor;pen.PixelOffsetMode=PixelOffsetMode.Half;
        pen.ScaleTransform(scale,scale);
        Action<float,float,float,float,string> box=(x,y,w,h,key)=>{using(var b=new SolidBrush(P[key]))pen.FillRectangle(b,x,y,w,h);};
        Action<string,float,float> sprite=(name,x,y)=>pen.DrawImage(sprites[theme+"/"+name],new RectangleF(x,y,32,24));
        for(int i=0;i<roofs.Length;i++){
            var r=roofs[i];float a=r.Left/scale,z=r.Right/scale,y=r.Top/scale,span=z-a;
            float lh=a+4,tx=lh+16;
            box(lh,y-5,50,5,"cliff");box(lh+4,y-7,42,3,"cliffHi");box(lh+8,y-8,34,2,"grass");
            box(lh-3,y-2,4,2,"foam");box(lh+49,y-2,4,2,"foam");
            box(tx,y-15,18,7,"ink");box(tx+1,y-14,16,6,"stone");box(tx+13,y-14,4,6,"stoneDark");box(tx+7,y-12,4,4,"door");
            box(tx+1,y-20,16,5,"ink");box(tx+2,y-20,14,5,"white");box(tx+12,y-20,4,5,"wallShade");
            box(tx+1,y-25,16,5,"ink");box(tx+2,y-25,14,5,"roofRed");box(tx+12,y-25,4,5,"roofRedDark");
            box(tx+2,y-30,14,5,"ink");box(tx+3,y-30,12,5,"white");box(tx+11,y-30,4,5,"wallShade");
            box(tx+2,y-35,14,5,"ink");box(tx+3,y-35,12,5,"roofRed");box(tx+11,y-35,4,5,"roofRedDark");
            box(tx,y-37,20,2,"ink");box(tx+3,y-41,14,4,"lantern");box(tx+2,y-43,16,2,"roofRed");box(tx+8,y-45,2,2,"ink");
            float shore=span>=240?Math.Min(185,(float)Math.Floor(span*.48)):Math.Min(108,(float)Math.Floor(span*.44));
            float sx=z-shore-2;box(sx,y-4,shore,4,"grass");box(sx,y-4,shore,1,"grassLight");
            sprite("tree0",sx+2,y-24);sprite("houseRed",sx+22,y-26);
            float sh=sx+52;box(sh,y-10,14,6,"treeEdge");box(sh+1,y-9,12,4,"pineMid");box(sh+3,y-9,8,2,"pineLight");box(sh+4,y-8,1,1,"flRed");box(sh+9,y-7,1,1,"flYel");
            if(span>=240){sprite("houseBlue",sx+68,y-26);sprite("tree1",sx+98,y-24);sprite("tree0",sx+114,y-25);if(shore>=165)sprite("palm",sx+136,y-25);}
            else{sprite("tree1",sx+68,y-24);if(shore>=96)sprite("tree0",sx+84,y-25);}
            float waterStart=lh+52,waterEnd=sx-2;
            if(waterEnd>waterStart+34){
                box(waterStart,y-4,waterEnd-waterStart,4,"seaMid");box(waterStart,y-4,waterEnd-waterStart,1,"seaLight");
                for(float x=waterStart+6;x<waterEnd-10;x+=22)box(x,y-2,8,1,"foam");
                double cycle=(elapsed*.045+i*.7)%2,q=cycle<1?cycle:2-cycle;
                sprite(cycle<1?"boatEast":"boatWest",waterStart+1+(float)((waterEnd-waterStart-31)*q),y-19);
            }
        }
    }
    protected override bool ShowWithoutActivation { get {return true;} }
    protected override CreateParams CreateParams {get {var cp=base.CreateParams;cp.ExStyle|=0x08000000|0x80000|0x20|0x80;return cp;}}
    protected override void Dispose(bool disposing){if(disposing){timer.Dispose();foreach(var bitmap in sprites.Values)bitmap.Dispose();}base.Dispose(disposing);}
}
