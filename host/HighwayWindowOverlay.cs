using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

// Small bridges, traffic and aircraft run entirely on the native overlay thread.
sealed class HighwayWindowOverlay : IDisposable
{
    sealed class Vehicle { public int Index,Direction;public double X,Speed; }
    sealed class Roof { public long Id;public Rectangle Bounds;public int Order,NextVehicle;public double Left,Right,Y,NextSpawn;public readonly List<Vehicle> Vehicles=new List<Vehicle>(); }
    readonly AirportOverlay canvas;
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer {Interval=33};
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Dictionary<long,Roof> roofs=new Dictionary<long,Roof>();
    readonly List<AirportOverlay.Part> parts=new List<AirportOverlay.Part>();
    List<SkylineAirportOverlay.WindowInfo> windows=new List<SkylineAirportOverlay.WindowInfo>();
    Rectangle screen;float scale=1;bool paused;int speed=100,resetMinutes=20;
    double elapsed,last;DateTime resetBorn=DateTime.UtcNow;
    static readonly Dictionary<string,Color> Colors=new Dictionary<string,Color>();

    public HighwayWindowOverlay():this(false){}
    internal HighwayWindowOverlay(bool headless){
        if(!headless){canvas=new AirportOverlay(Rectangle.Empty);timer.Tick+=delegate {try{Tick();}catch(Exception ex){timer.Stop();canvas.UpdateParts(new AirportOverlay.Part[0],screen);Log.Write("Highway window animation: "+ex.Message);}};timer.Start();}
    }
    public void SetWindows(List<SkylineAirportOverlay.WindowInfo> next,Rectangle bounds,float dpi,bool pause,int speedPercent,int reset)
    {
        AdvanceClock();windows=next;screen=bounds;scale=dpi;paused=pause;speed=speedPercent;resetMinutes=reset;SyncRoofs();
        if(canvas!=null){if(paused||roofs.Count==0)canvas.UpdateParts(new AirportOverlay.Part[0],screen);else Render();}
    }
    public void SetPaused(bool value){AdvanceClock();paused=value;if(value&&canvas!=null)canvas.UpdateParts(new AirportOverlay.Part[0],screen);}
    void AdvanceClock(){double now=clock.Elapsed.TotalSeconds;if(!paused)elapsed+=Math.Max(0,now-last)*speed/100.0;last=now;}
    void Tick(){double before=elapsed;AdvanceClock();if(paused)return;Update(Math.Min(.25,elapsed-before));Render();}
    void Update(double dt){
        if((DateTime.UtcNow-resetBorn).TotalMinutes>=resetMinutes){resetBorn=DateTime.UtcNow;elapsed=0;last=clock.Elapsed.TotalSeconds;roofs.Clear();SyncRoofs();}
        foreach(var roof in roofs.Values){
            foreach(var vehicle in roof.Vehicles)vehicle.X+=vehicle.Direction*vehicle.Speed*dt;
            roof.Vehicles.RemoveAll(v=>v.X<roof.Left-28||v.X>roof.Right+28);
            if(elapsed>=roof.NextSpawn){
                roof.NextSpawn=elapsed+2.6;
                if(roof.Vehicles.Count<12)Spawn(roof,false);
            }
        }
    }
    void Spawn(Roof roof,bool initial)
    {
        int index=roof.NextVehicle++,dir=index%2==0?1:-1;
        double x=initial?roof.Left+(roof.Right-roof.Left)*(index+1)/5.0:dir>0?roof.Left-14:roof.Right+14;
        roof.Vehicles.Add(new Vehicle{Index=index,Direction=dir,X=x,Speed=VehicleSpeedForTest(index)});
    }
    void SyncRoofs()
    {
        var keep=new HashSet<long>();int count=0;
        for(int i=0;i<windows.Count&&count<2;i++){
            var window=windows[i];var r=window.Bounds;
            double left=Math.Max(0,r.Left/scale),right=Math.Min(screen.Width/scale,r.Right/scale),y=r.Top/scale;
            if(window.Maximized||y<38||y>screen.Height/scale-12||right-left<120)continue;
            Roof roof;
            if(!roofs.TryGetValue(window.Id,out roof)||roof.Bounds!=r){
                roof=new Roof{Id=window.Id,Bounds=r,Left=left,Right=right,Y=y,NextSpawn=elapsed+2.6};
                for(int j=0;j<4;j++)Spawn(roof,true);
                roofs[window.Id]=roof;
            }
            roof.Order=i;keep.Add(window.Id);count++;
        }
        var stale=new List<long>();foreach(var id in roofs.Keys)if(!keep.Contains(id))stale.Add(id);foreach(var id in stale)roofs.Remove(id);
    }
    static Color C(string value){Color c;if(!Colors.TryGetValue(value,out c)){c=ColorTranslator.FromHtml(value);Colors[value]=c;}return c;}
    internal static string VehicleKindForTest(int index){
        if(index%10==9)return (index/10)%2==0?"police":"fire";
        string[] kinds={"car","car","truck","car","bus","car","truck","car","bus"};return kinds[index%10];
    }
    internal static double VehicleSpeedForTest(int index){string kind=VehicleKindForTest(index);return ((kind=="police"||kind=="fire"?35:kind=="truck"?15:kind=="bus"?17:20)+(index*7%5))*.5;}
    static int Pixel(double value){return (int)Math.Floor(value+.50000001);}
    internal static double SnapVehicleXForTest(double x,double dpiScale){return Pixel(x*dpiScale)/dpiScale;}
    void Box(Roof roof,double x,double y,double w,double h,string color,bool roadOnly=false)
    {
        // Traffic disappears gradually into the side of the tunnel.
        if(roadOnly){double end=Math.Min(x+w,roof.Right-9);x=Math.Max(x,roof.Left);w=end-x;}
        if(w<=0||h<=0)return;
        var shape=new Rectangle(Pixel(x*scale),Pixel(y*scale),Math.Max(1,Pixel(w*scale)),Math.Max(1,Pixel(h*scale)));
        if(roof.Order==0){parts.Add(new AirportOverlay.Part{Bounds=shape,Color=C(color)});return;}
        var covers=new List<Rectangle>();for(int i=0;i<roof.Order;i++)covers.Add(windows[i].Bounds);
        foreach(var piece in SkylineAirportOverlay.ClipForTest(shape,covers))parts.Add(new AirportOverlay.Part{Bounds=piece,Color=C(color)});
    }
    void DrawVehicle(Roof r,double x,double y,int index,int dir)
    {
        // Snap the shared anchor before drawing any part of the sprite.
        x=SnapVehicleXForTest(x,scale);
        string kind=VehicleKindForTest(index);bool emergency=kind=="police"||kind=="fire",longVehicle=kind=="truck"||kind=="bus"||kind=="fire";
        double length=longVehicle?20:13;
        Action<double,double,double,double,string> p=(dx,dy,w,h,c)=>Box(r,x+(dir>0?dx:-dx-w),y+dy,w,h,c,true);
        string[] colors={"#d55748","#e0b151","#4f83a0","#759464","#d8ddd8"};
        string body=kind=="fire"?"#d6443a":kind=="police"?"#e2e8e4":colors[(index*7)%colors.Length];
        p(-length/2,-5,length,4,"#293844");
        if(kind=="truck"){p(-10,-9,12,5,"#e2d5b9");p(2,-7,7,5,"#62879c");p(4,-6,3,2,"#b9d1d4");}
        else if(kind=="bus"){p(-10,-9,19,7,"#d7ad59");for(int i=-8;i<7;i+=4)p(i,-8,3,2,"#86a7b0");}
        else if(kind=="fire"){p(-10,-9,19,6,body);p(-8,-8,9,2,"#f1e0ca");p(3,-8,5,2,"#8eb3bd");}
        else{p(-6,-6,12,4,body);p(-4,-8,8,3,body);p(-3,-8,5,2,"#96bbc5");if(kind=="police")p(-5,-4,9,1,"#345577");}
        p(-6,-2,3,2,"#202930");p(4,-2,3,2,"#202930");
        p(-length/2,-4,2,1,"#e77b67");p(length/2-2,-4,2,1,"#fff0b0");
        if(emergency){bool lit=((int)Math.Floor(elapsed*5)%2)==0;p(-1,longVehicle?-11:-10,2,2,lit?"#ff574d":"#712d30");p(1,longVehicle?-11:-10,2,2,lit?"#80c9f1":"#274760");}
    }
    void Aircraft(Roof r,double x,double y,bool plane,int dir)
    {
        Action<double,double,double,double,string> p=(dx,dy,w,h,c)=>Box(r,x+(dir>0?dx:-dx-w),y+dy,w,h,c);
        if(plane){p(-10,-6,3,4,"#6b8796");p(-8,-4,17,3,"#eff0e6");p(7,-3,4,2,"#f9f8ed");p(-2,-6,5,3,"#b7c8cb");p(-3,-3,8,1,"#658494");}
        else{p(-12,-11,24,1,"#536b75");p(-1,-10,2,3,"#526776");p(-10,-6,7,1,"#627e8a");p(-10,-8,2,4,"#627e8a");p(-4,-8,11,5,"#d5e0dc");p(-2,-7,7,2,"#7197a6");p(-4,-2,11,1,"#465f6a");}
    }
    void Render()
    {
        parts.Clear();var ordered=new List<Roof>(roofs.Values);ordered.Sort((a,b)=>b.Order.CompareTo(a.Order));
        foreach(var r in ordered){
            double l=r.Left,z=r.Right,y=r.Y;
            // The road reaches both visible window edges: a bridge on the left,
            // and a tunnel portal on the right.
            Box(r,l,y-8,z-l,8,"#485560");Box(r,l,y-7,z-l,1,"#bcc9c3");
            for(double x=l+14;x<z-28;x+=16)Box(r,x,y-4,Math.Min(8,z-28-x),1,"#f1e8c5");
            Box(r,l+2,y-28,5,27,"#5d6d73");Box(r,l+3,y-27,2,26,"#c4ceca");Box(r,l,y-29,10,2,"#6e8083");
            for(int j=0;j<12;j++){
                double f=j/11.0, cableY=y-27+13*Math.Sin(Math.PI*f);
                Box(r,l+7+(z-l-35)*f,cableY,3,2,"#c1cdc8");
            }
            // A side-facing opening is cut into a low grass-topped earth bank.
            Box(r,z-38,y-10,38,10,"#79543a");Box(r,z-34,y-16,34,6,"#896043");
            Box(r,z-28,y-22,28,6,"#79543a");Box(r,z-20,y-25,20,3,"#896043");
            Box(r,z-37,y-11,6,2,"#728f58");Box(r,z-34,y-17,7,2,"#829f64");
            Box(r,z-28,y-23,9,2,"#728f58");Box(r,z-20,y-26,20,2,"#829f64");
            Box(r,z-25,y-12,25,12,"#29362f");Box(r,z-21,y-15,21,3,"#29362f");
            foreach(var vehicle in r.Vehicles)DrawVehicle(r,vehicle.X,y-1,vehicle.Index,vehicle.Direction);
            double air=Math.Max(1,z-l+30);
            Aircraft(r,l-15+(elapsed*12+31)%air,y-44,true,1);
            Aircraft(r,z+15-(elapsed*9+83)%air,y-33,false,-1);
        }
        if(canvas!=null)canvas.UpdateParts(parts.ToArray(),screen);
    }
    internal int RoofCountForTest {get{return roofs.Count;}}
    internal void AdvanceForTest(double seconds){elapsed+=seconds;Update(seconds);}
    internal int RenderForTest(){Render();return parts.Count;}
    internal double[] RoadEdgesForTest(long id){var r=roofs[id];return new[]{r.Left,r.Right};}
    internal bool HasPartForTest(string color,Rectangle bounds){Render();foreach(var p in parts)if(p.Color==C(color)&&p.Bounds==bounds)return true;return false;}
    internal int[] LightOffsetsForTest(long id,int index,double x,int direction){
        parts.Clear();DrawVehicle(roofs[id],x,roofs[id].Y-1,index,direction);
        int body=int.MinValue,front=int.MinValue,rear=int.MinValue;
        foreach(var part in parts){if(part.Color==C("#293844")&&body==int.MinValue)body=part.Bounds.Left;if(part.Color==C("#fff0b0"))front=part.Bounds.Left;if(part.Color==C("#e77b67"))rear=part.Bounds.Left;}
        if(body==int.MinValue||front==int.MinValue||rear==int.MinValue)throw new InvalidOperationException("Vehicle lights are missing.");
        return new[]{front-body,rear-body};
    }
    internal double FirstVehicleXForTest(long id){return roofs[id].Vehicles[0].X;}
    internal int SpawnedForTest(long id){return roofs[id].NextVehicle;}
    public void Dispose(){timer.Stop();timer.Dispose();if(canvas!=null)canvas.Dispose();}
}
