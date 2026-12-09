using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;

// Original Slate Skyline window projects run independently of the wallpaper.
sealed class SlateWindowOverlay : IDisposable
{
    sealed class Artwork { public IList Steps; public Dictionary<string,object> Palette; public double Foot; }
    sealed class Building { public int Art; public double X; }
    sealed class Roof {
        public long Id; public Rectangle Bounds; public int Order; public double Left,Right,Y,Ladder,Bottom,WorkerX,WorkerY,Next,Clock,CurrentX,PickupTravel;
        public string Phase="waiting"; public int Step,BuildingIndex; public bool LeftSide,Helicopter,HasLadder;
        public readonly List<Building> Buildings=new List<Building>();
    }
    readonly AirportOverlay canvas;
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer {Interval=33};
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Random random;
    readonly List<Artwork> artwork=new List<Artwork>();
    readonly Dictionary<string,IList> helicopters=new Dictionary<string,IList>();
    readonly Dictionary<long,Roof> states=new Dictionary<long,Roof>();
    readonly List<AirportOverlay.Part> parts=new List<AirportOverlay.Part>();
    List<SkylineAirportOverlay.WindowInfo> windows=new List<SkylineAirportOverlay.WindowInfo>();
    Rectangle screen;float scale=1;double ground,elapsed,last;int speed=100,resetMinutes=20;
    bool paused,dark;DateTime resetBorn=DateTime.UtcNow;
    internal int CompletedForTest,PickupsForTest;
    static readonly Dictionary<string,Color> Colors=new Dictionary<string,Color>();
    static Color C(string value){Color c;if(!Colors.TryGetValue(value,out c)){c=ColorTranslator.FromHtml(value);Colors[value]=c;}return c;}

    public SlateWindowOverlay(string art):this(art,false){}
    internal SlateWindowOverlay(string art,bool headless)
    {
        random=headless?new Random(27):new Random();
        var root=(Dictionary<string,object>)Json.Parse(File.ReadAllText(art));
        foreach(object item in (IEnumerable)root["buildings"]){
            var row=(Dictionary<string,object>)item;var steps=(IList)row["steps"];double foot=0;
            foreach(object itemRect in (IEnumerable)steps[0]){var p=(IList)itemRect;foot=Math.Max(foot,Convert.ToDouble(p[1])+Convert.ToDouble(p[3]));}
            artwork.Add(new Artwork{Steps=steps,Palette=(Dictionary<string,object>)row["palette"],Foot=foot});
        }
        foreach(var item in (Dictionary<string,object>)root["helicopters"])helicopters[item.Key]=(IList)item.Value;
        if(!headless){canvas=new AirportOverlay(Rectangle.Empty);timer.Tick+=delegate {try{Tick();}catch(Exception ex){timer.Stop();canvas.UpdateParts(new AirportOverlay.Part[0],screen);Log.Write("Slate window animation: "+ex.Message);}};timer.Start();}
    }
    public void SetWindows(List<SkylineAirportOverlay.WindowInfo> next,Rectangle bounds,float dpi,int workBottom,bool pause,int speedPercent,int reset,bool isDark)
    {
        AdvanceClock();windows=next;screen=bounds;scale=dpi;ground=workBottom/dpi-2;paused=pause;speed=speedPercent;resetMinutes=reset;dark=isDark;
        SyncRoofs();if(canvas!=null){if(paused||states.Count==0)canvas.UpdateParts(new AirportOverlay.Part[0],screen);else Render();}
    }
    public void SetPaused(bool value){AdvanceClock();paused=value;if(value&&canvas!=null)canvas.UpdateParts(new AirportOverlay.Part[0],screen);}
    void AdvanceClock(){double now=clock.Elapsed.TotalSeconds;if(!paused)elapsed+=Math.Max(0,now-last)*speed/100.0;last=now;}
    void Tick(){double before=elapsed;AdvanceClock();if(paused)return;Update(Math.Min(.25,elapsed-before));Render();}
    void SyncRoofs()
    {
        var keep=new HashSet<long>();int count=0;
        for(int i=0;i<windows.Count&&count<2;i++){
            var win=windows[i];var r=win.Bounds;double left=r.Left/scale,right=r.Right/scale,y=r.Top/scale;
            if(win.Maximized||y<48||y>=ground-40||right-left<120||r.Height/scale<80)continue;
            bool leftOk=left>=18,rightOk=right<=screen.Width/scale-20;if(!leftOk&&!rightOk)continue;
            Roof roof;
            if(!states.TryGetValue(win.Id,out roof)||roof.Bounds!=r){
                bool side=leftOk;roof=new Roof {Id=win.Id,Bounds=r,Order=i,Left=left,Right=right,Y=y,Bottom=ground,LeftSide=side,Ladder=side?left-9:right+5,Next=elapsed+5+random.NextDouble()*8};
                states[win.Id]=roof;
            }
            if(roof.Bottom!=ground&&(roof.Phase=="waiting"||roof.Phase=="arrive"||roof.Phase=="ladder"))roof.WorkerY=ground;
            roof.Order=i;roof.Bottom=ground;keep.Add(win.Id);count++;
        }
        var stale=new List<long>();foreach(var id in states.Keys)if(!keep.Contains(id))stale.Add(id);foreach(var id in stale)states.Remove(id);
    }
    void Update(double dt)
    {
        if((DateTime.UtcNow-resetBorn).TotalMinutes>=resetMinutes){resetBorn=DateTime.UtcNow;elapsed=0;last=clock.Elapsed.TotalSeconds;states.Clear();SyncRoofs();}
        foreach(var r in states.Values){
            if(r.Phase=="waiting"){
                if(elapsed<r.Next||r.Buildings.Count>=Math.Min(10,Math.Max(1,(int)((r.Right-r.Left-40)/44))))continue;
                double position;if(!ChooseBuildingX(r,out position)){r.Next=double.PositiveInfinity;continue;}
                r.CurrentX=position;r.Phase="arrive";r.Clock=0;r.Step=0;r.WorkerX=r.LeftSide?-12:screen.Width/scale+12;r.WorkerY=r.Bottom;
                r.BuildingIndex=random.Next(artwork.Count);
            }else if(r.Phase=="arrive"){
                double target=r.Ladder+5;
                r.WorkerX+=Math.Sign(target-r.WorkerX)*Math.Min(Math.Abs(target-r.WorkerX),dt*35);
                if(Math.Abs(target-r.WorkerX)<.5){r.Phase=r.HasLadder?"climb":"ladder";r.Clock=0;}
            }else if(r.Phase=="ladder"){
                r.Clock+=dt;if(r.Clock>=8){r.HasLadder=true;r.Phase="climb";r.Clock=0;}
            }else if(r.Phase=="climb"){
                r.WorkerY=Math.Max(r.Y,r.WorkerY-40*dt);if(r.WorkerY<=r.Y){r.Phase="build";r.Clock=0;}
            }else if(r.Phase=="build"){
                double target=r.CurrentX+20;
                r.WorkerX+=Math.Sign(target-r.WorkerX)*Math.Min(Math.Abs(target-r.WorkerX),dt*35);
                if(Math.Abs(target-r.WorkerX)<.5){r.Clock+=dt;if(r.Clock>=1.75){r.Clock-=1.75;r.Step++;}}
                if(r.Step>=6){r.Buildings.Add(new Building{Art=r.BuildingIndex,X=r.CurrentX});CompletedForTest++;r.Phase="leave";r.Clock=0;r.Helicopter=random.Next(2)==0;if(r.Helicopter){double edge=r.LeftSide?-30:screen.Width/scale+30,airY=Math.Max(20,r.Y-88);r.PickupTravel=FlightTravel(screen.Height/scale,Math.Abs(r.WorkerX-edge),Math.Abs(r.Y-airY));PickupsForTest++;}}
            }else if(r.Phase=="leave"){
                // Aircraft share a real-time screen-crossing speed, independent
                // of the separate simulation-speed setting for workers.
                r.Clock+=r.Helicopter?dt*100.0/Math.Max(1,speed):dt;
                if(r.Helicopter){if(r.Clock>=r.PickupTravel*2){r.Phase="waiting";r.Next=elapsed+12+random.NextDouble()*20;}}
                else {r.WorkerY=Math.Min(ground,r.WorkerY+dt*48);if(r.WorkerY>=ground){r.Phase="waiting";r.Next=elapsed+12+random.NextDouble()*20;}}
            }
        }
    }
    bool ChooseBuildingX(Roof r,out double chosen)
    {
        chosen=0;int candidates=0;
        for(int x=(int)Math.Ceiling(r.Left+4);x<=Math.Floor(r.Right-44);x++){
            bool free=true;foreach(var b in r.Buildings)if(Math.Abs(b.X-x)<44){free=false;break;}
            if(free&&random.Next(++candidates)==0)chosen=x;
        }
        return candidates>0;
    }
    internal static double FlightTravel(double screenHeight,double horizontal,double vertical){return (horizontal+vertical)/Math.Max(1,screenHeight/44);}
    internal static bool FacesEast(double from,double to){return to>=from;}
    static double Clamp(double x,double low,double high){return Math.Max(low,Math.Min(high,x));}
    void Add(Roof roof,double x,double y,double w,double h,Color color,bool front=false)
    {
        if(w<=0||h<=0)return;
        var shape=new Rectangle((int)Math.Round(x*scale),(int)Math.Round(y*scale),Math.Max(1,(int)Math.Round(w*scale)),Math.Max(1,(int)Math.Round(h*scale)));
        if(front||roof.Order==0){parts.Add(new AirportOverlay.Part{Bounds=shape,Color=color});return;}
        var covers=new List<Rectangle>();for(int i=0;i<roof.Order;i++)covers.Add(windows[i].Bounds);
        foreach(var piece in SkylineAirportOverlay.ClipForTest(shape,covers))parts.Add(new AirportOverlay.Part{Bounds=piece,Color=color});
    }
    void Box(Roof r,double x,double y,double w,double h,string color,bool front=false){Add(r,x,y,w,h,C(color),front);}
    void DrawBuilding(Roof r,int artIndex,double x,int stages)
    {
        var art=artwork[artIndex];double tile=.625,baseY=r.Y-art.Foot*tile;
        for(int i=0;i<Math.Min(stages,art.Steps.Count);i++)foreach(object entry in (IEnumerable)art.Steps[i]){
            var p=(IList)entry;object color;if(!art.Palette.TryGetValue((string)p[4],out color))continue;
            Add(r,x+Convert.ToDouble(p[0])*tile,baseY+Convert.ToDouble(p[1])*tile,Convert.ToDouble(p[2])*tile,Convert.ToDouble(p[3])*tile,C((string)color));
        }
    }
    void DrawHelicopter(Roof r,double x,double y,bool east)
    {
        string key=(dark?"night":"day")+"/"+(east?"east":"west");
        foreach(object entry in (IEnumerable)helicopters[key]){var p=(IList)entry;Add(r,x+Convert.ToDouble(p[0])-24,y+Convert.ToDouble(p[1])-22,Convert.ToDouble(p[2]),Convert.ToDouble(p[3]),C((string)p[4]),true);}
    }
    void Render()
    {
        parts.Clear();var roofs=new List<Roof>(states.Values);roofs.Sort((a,b)=>b.Order.CompareTo(a.Order));
        foreach(var r in roofs){
            foreach(var building in r.Buildings)DrawBuilding(r,building.Art,building.X,6);
            if(r.Phase=="build")DrawBuilding(r,r.BuildingIndex,r.CurrentX,r.Step);
            if(r.HasLadder||r.Phase=="ladder"){
                double built=r.Phase=="ladder"?Clamp(r.Clock/8,0,1):1,top=r.Bottom-(r.Bottom-r.Y)*built;
                Box(r,r.Ladder,top,3,r.Bottom-top,"#68412f");Box(r,r.Ladder+8,top,3,r.Bottom-top,"#68412f");
                for(double y=r.Bottom;y>=top;y-=15)Box(r,r.Ladder+3,y,5,2,"#c58750");
            }
            if(r.Phase!="waiting"&&(r.Phase!="leave"||!r.Helicopter||r.Clock<r.PickupTravel)){
                Box(r,r.WorkerX-2,r.WorkerY-15,4,4,"#c3ae96");Box(r,r.WorkerX-3,r.WorkerY-11,6,6,"#61728b");
                Box(r,r.WorkerX-3,r.WorkerY-5,2,5,"#394963");Box(r,r.WorkerX+1,r.WorkerY-5,2,5,"#394963");Box(r,r.WorkerX-3,r.WorkerY-16,6,2,"#aab9c9");
            }
            if(r.Phase=="leave"&&r.Helicopter){
                bool arrive=r.Clock<r.PickupTravel;
                double edge=r.LeftSide?-30:screen.Width/scale+30,airY=Math.Max(20,r.Y-88);
                double horizontal=Math.Abs(r.WorkerX-edge),vertical=Math.Abs(r.Y-airY),velocity=(horizontal+vertical)/r.PickupTravel;
                double distance=(arrive?r.Clock:r.Clock-r.PickupTravel)*velocity,x,y;
                if(arrive){x=edge+Math.Sign(r.WorkerX-edge)*Math.Min(horizontal,distance);y=airY+Math.Min(vertical,Math.Max(0,distance-horizontal));}
                else{x=r.WorkerX+Math.Sign(edge-r.WorkerX)*Math.Min(horizontal,Math.Max(0,distance-vertical));y=r.Y-Math.Min(vertical,distance);}
                DrawHelicopter(r,x,y,arrive?FacesEast(edge,r.WorkerX):FacesEast(r.WorkerX,edge));
            }
        }
        if(canvas!=null)canvas.UpdateParts(parts.ToArray(),screen);
    }
    internal int RoofCountForTest {get{return states.Count;}}
    internal double LadderBottomForTest(long id){return states[id].Bottom;}
    internal double[] BuildingPositionsForTest(long id){var result=new List<double>();foreach(var b in states[id].Buildings)result.Add(b.X);return result.ToArray();}
    internal bool WorkerEnteringForTest {get{foreach(var r in states.Values)if(r.Phase=="arrive")return true;return false;}}
    internal bool WorkerAtScreenEdgeForTest {get{foreach(var r in states.Values)if(r.Phase=="arrive"&&(r.WorkerX<=0||r.WorkerX>=screen.Width/scale))return true;return false;}}
    internal bool HelicopterArrivingForTest {get{foreach(var r in states.Values)if(r.Phase=="leave"&&r.Helicopter&&r.Clock<r.PickupTravel)return true;return false;}}
    internal bool HelicopterDepartingForTest {get{foreach(var r in states.Values)if(r.Phase=="leave"&&r.Helicopter&&r.Clock>=r.PickupTravel)return true;return false;}}
    internal double HelicopterClockForTest {get{foreach(var r in states.Values)if(r.Phase=="leave"&&r.Helicopter)return r.Clock;return -1;}}
    internal void AdvanceForTest(double seconds){elapsed+=seconds;Update(seconds);}
    internal int RenderForTest(){Render();return parts.Count;}
    public void Dispose(){timer.Stop();timer.Dispose();if(canvas!=null)canvas.Dispose();}
}
