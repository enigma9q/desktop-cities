using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

// Skyline v2's complete window-top simulation, owned by the native overlay thread.
sealed class SkylineAirportOverlay : IDisposable
{
    internal sealed class WindowInfo { public long Id; public Rectangle Bounds; public bool Maximized; }
    sealed class Person { public double X,Arrives,Exit; public bool Exited,Building,Boarded,EnteredLift; public Flight Flight; public Color Color; }
    sealed class Building { public double X,Progress; public int Index; }
    sealed class Roof {
        public long Id; public Rectangle Bounds; public int Order; public double Left,Right,Y,Mid,Strip,Pad,LiftX,LiftPos=1,LiftHold=24*.16;
        public bool Runway,HasLift,BottomPrepared; public string LiftStage="bottom";
        public readonly List<Person> People=new List<Person>(),LiftGroup=new List<Person>(),GroundGroup=new List<Person>();
        public readonly List<Building> Buildings=new List<Building>();
    }
    sealed class Flight {
        public Roof Roof; public bool Plane,Front,Assigned,Departed; public int Direction;
        public double Started,Approach,Departure,Takeoff; public PointF From,To,Hover;
        public readonly List<Person> Boarding=new List<Person>();
    }
    readonly AirportOverlay canvas;
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer {Interval=33};
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Random random;
    readonly Dictionary<long,Roof> states=new Dictionary<long,Roof>();
    readonly List<Flight> flights=new List<Flight>();
    readonly List<AirportOverlay.Part> parts=new List<AirportOverlay.Part>();
    List<WindowInfo> windows=new List<WindowInfo>();
    Rectangle screen; float scale=1; double workBottom,elapsed,last,nextVisit; int visits,helicopters,resetMinutes=20;
    bool paused;
    DateTime resetBorn=DateTime.UtcNow;
    internal int ArrivalsForTest,TaskbarPeopleForTest,LiftBoardingsForTest,MaximumPlaneBoardingForTest,MaximumHelicopterBoardingForTest,PlaneWaitsForTest;
    static readonly Color Ink=ColorTranslator.FromHtml("#414b60"), Pale=ColorTranslator.FromHtml("#b9c3d0"), Light=ColorTranslator.FromHtml("#eee1bd"), Dark=ColorTranslator.FromHtml("#263448");
    static readonly Color[] Clothes={ColorTranslator.FromHtml("#c98c6b"),ColorTranslator.FromHtml("#718ca8"),ColorTranslator.FromHtml("#d1b879"),ColorTranslator.FromHtml("#8da77e")};

    public SkylineAirportOverlay():this(false){}
    internal SkylineAirportOverlay(bool headless){random=headless?new Random(17):new Random();if(!headless){canvas=new AirportOverlay(Rectangle.Empty);timer.Tick+=delegate {try{Tick();}catch(Exception ex){timer.Stop();canvas.UpdateParts(new AirportOverlay.Part[0],screen);Log.Write("Skyline airport animation: "+ex.Message);}};timer.Start();}}
    public void SetWindows(List<WindowInfo> next,Rectangle bounds,float dpiScale,int workBottomPixels,bool pause,int reset)
    {
        AdvanceClock();windows=next;screen=bounds;scale=dpiScale;workBottom=workBottomPixels/scale;paused=pause;resetMinutes=reset;
        SyncRoofs();if(canvas!=null){if(paused||states.Count==0)canvas.UpdateParts(new AirportOverlay.Part[0],screen);else Render();}
    }
    public void SetPaused(bool value){AdvanceClock();paused=value;if(value&&canvas!=null)canvas.UpdateParts(new AirportOverlay.Part[0],screen);}
    void AdvanceClock(){double now=clock.Elapsed.TotalSeconds;if(!paused)elapsed+=Math.Max(0,now-last);last=now;}
    void Tick(){double before=elapsed;AdvanceClock();if(paused)return;double dt=Math.Min(.25,elapsed-before);Update(dt);Render();}
    void SyncRoofs()
    {
        var keep=new HashSet<long>();int count=0;
        for(int i=0;i<windows.Count&&count<2;i++){
            var win=windows[i];var r=win.Bounds;
            double l=Math.Max(4,r.Left/scale+4),z=Math.Min(screen.Width/scale-4,r.Right/scale-4),y=r.Top/scale;
            if(win.Maximized||y<24||y>screen.Height/scale-12||z-l<54)continue;
            Roof roof;
            if(!states.TryGetValue(win.Id,out roof)||roof.Bounds!=r){
                roof=new Roof {Id=win.Id,Bounds=r,Left=l,Right=z,Y=y};
                roof.Runway=z-l>=176;roof.Strip=Math.Min(192,Math.Floor((z-l)/2));
                double min=roof.Runway?l+39+roof.Strip/2:l+16,max=roof.Runway?z-38-roof.Strip/2:z-16;
                roof.Mid=max>min?min+random.NextDouble()*(max-min):(l+z)/2;
                roof.Pad=roof.Runway?roof.Mid-10+roof.Strip/2+36:roof.Mid;
                double rx=r.Right/scale+1,lx=r.Left/scale-14;
                roof.HasLift=rx>=4&&rx+17<=screen.Width/scale||lx>=4&&lx+17<=screen.Width/scale;
                roof.LiftX=rx>=4&&rx+17<=screen.Width/scale?rx:lx;
                AddSites(roof);states[win.Id]=roof;
            }
            roof.Order=i;keep.Add(win.Id);count++;
        }
        var remove=new List<long>();foreach(var key in states.Keys)if(!keep.Contains(key))remove.Add(key);
        foreach(var key in remove)states.Remove(key);
        flights.RemoveAll(f=>!keep.Contains(f.Roof.Id)||states[f.Roof.Id]!=f.Roof);
    }
    static void AddSites(Roof r)
    {
        if(r.Runway){double left=r.Mid-10-r.Strip/2;for(double x=left-43;x-13>=r.Left+2&&r.Buildings.Count<10;x-=15)r.Buildings.Add(new Building{X=x-13,Index=r.Buildings.Count});}
        else for(double x=r.Left+3;x+13<r.Pad-16&&r.Buildings.Count<10;x+=15)r.Buildings.Add(new Building{X=x,Index=r.Buildings.Count});
        for(double x=r.Pad+17;x+13<=r.Right-2&&r.Buildings.Count<10;x+=15)r.Buildings.Add(new Building{X=x,Index=r.Buildings.Count});
    }
    void Update(double dt)
    {
        if((DateTime.UtcNow-resetBorn).TotalMinutes>=resetMinutes){resetBorn=DateTime.UtcNow;elapsed=0;last=clock.Elapsed.TotalSeconds;nextVisit=0;visits=helicopters=0;states.Clear();flights.Clear();SyncRoofs();}
        if(elapsed>=nextVisit&&states.Count>0){nextVisit=elapsed+40;StartFlight();}
        foreach(var roof in states.Values)UpdateRoof(roof,dt);
        foreach(var f in flights){
            double age=elapsed-f.Started;
            if(!f.Assigned&&age>=f.Takeoff-4){
                f.Assigned=true;int cap=f.Plane?60:10;
                foreach(var p in f.Roof.People)if(p.Exited&&!p.Building&&p.Flight==null&&f.Boarding.Count<cap){p.Flight=f;f.Boarding.Add(p);}
                if(f.Plane)MaximumPlaneBoardingForTest=Math.Max(MaximumPlaneBoardingForTest,f.Boarding.Count);
                else MaximumHelicopterBoardingForTest=Math.Max(MaximumHelicopterBoardingForTest,f.Boarding.Count);
            }
            if(!f.Departed&&age>=f.Takeoff){
                bool waiting=false;foreach(var p in f.Boarding)if(!p.Boarded)waiting=true;
                if(f.Plane&&waiting){f.Takeoff=age+.5;PlaneWaitsForTest++;}
                else {foreach(var p in f.Boarding)if(!p.Boarded)p.Flight=null;f.Departed=true;}
            }
        }
        flights.RemoveAll(f=>elapsed-f.Started>=f.Takeoff+f.Departure);
    }
    void StartFlight()
    {
        var choices=new List<Roof>(states.Values);if(choices.Count==0)return;
        bool plane=visits++%2==0;var runways=choices.FindAll(roof=>roof.Runway);if(plane&&runways.Count>0)choices=runways;else plane=false;
        var r=choices[random.Next(choices.Count)];var f=new Flight{Roof=r,Plane=plane,Started=elapsed,Direction=random.Next(2)==0?1:-1};
        double width=screen.Width/scale,height=screen.Height/scale,speed=Math.Max(1,height/22)*.5;
        if(plane){
            double edge=f.Direction>0?24:width-24,other=width-edge,cruise=Math.Max(22,r.Y-72),mid=r.Mid-10,approach=mid-r.Strip*.24*f.Direction;
            f.From=new PointF((float)edge,(float)cruise);f.Hover=new PointF((float)approach,(float)(r.Y-4));f.To=new PointF((float)other,(float)cruise);
            f.Approach=Math.Max(.2,Distance(f.From,f.Hover)/speed);f.Departure=Math.Max(.2,Distance(new PointF((float)mid,(float)(r.Y-4)),f.To)/speed);
        }else{
            f.Front=++helicopters%2==0;double high=Math.Max(28,r.Y-112);
            var paths=new[]{new PointF(-32,(float)high),new PointF((float)width+32,(float)high),new PointF((float)Math.Max(20,Math.Min(width-20,r.Pad-75)),-2),new PointF((float)Math.Max(20,Math.Min(width-20,r.Pad+75)),(float)height+62)};
            int a=random.Next(paths.Length),b=random.Next(paths.Length-1);if(b>=a)b++;
            f.From=paths[a];f.To=paths[b];f.Hover=new PointF((float)r.Pad,(float)Math.Max(22,r.Y-28));
            f.Approach=Math.Max(.2,Distance(f.From,f.Hover)/speed);f.Departure=Math.Max(.2,Distance(new PointF((float)r.Pad,(float)r.Y),f.To)/speed);
        }
        f.Takeoff=f.Approach+(plane?0:8+random.NextDouble()*2)+8;flights.Add(f);
    }
    static double Distance(PointF a,PointF b){double x=a.X-b.X,y=a.Y-b.Y;return Math.Sqrt(x*x+y*y);}
    void UpdateRoof(Roof r,double dt)
    {
        if(r.HasLift&&workBottom>r.Y+20){
            double ld=dt*.125;
            if(r.LiftStage=="up"){
                r.LiftPos=Math.Max(0,r.LiftPos-ld/(24*.36));
                if(r.LiftPos==0){r.LiftStage="top";r.LiftHold=24*.18;r.LiftGroup.Clear();
                    for(int i=0;i<r.GroundGroup.Count;i++){
                        var p=r.GroundGroup[i];p.X=r.LiftX+6;p.Arrives=elapsed+i*.30;p.Exit=r.LiftX>r.Bounds.Right/scale?r.Right-5:r.Left+5;
                        r.People.Add(p);r.LiftGroup.Add(p);
                        ArrivalsForTest++;
                    }
                    r.GroundGroup.Clear();
                }
            }else if(r.LiftStage=="top"){
                r.LiftHold=Math.Max(0,r.LiftHold-ld);bool outAll=true;foreach(var p in r.LiftGroup)if(!p.Exited)outAll=false;
                if(r.LiftHold==0&&outAll)r.LiftStage="down";
            }else if(r.LiftStage=="down"){
                r.LiftPos=Math.Min(1,r.LiftPos+ld/(24*.30));if(r.LiftPos==1){r.LiftStage="bottom";r.LiftHold=24*.16;r.BottomPrepared=false;}
            }else{
                if(!r.BottomPrepared){
                    r.BottomPrepared=true;r.GroundGroup.Clear();int room=120-r.People.Count;
                    if(room>=2){int count=Math.Min(room,(int)Math.Ceiling((4+random.Next(42))/2.0));
                        for(int i=0;i<count;i++){
                            double side=random.Next(2)==0?-1:1,origin=Math.Max(6,Math.Min(screen.Width/scale-6,r.LiftX+6+side*(30+random.NextDouble()*120)));
                            r.GroundGroup.Add(new Person{X=origin,Arrives=elapsed+i*.45,Color=Clothes[random.Next(Clothes.Length)]});TaskbarPeopleForTest++;
                        }
                    }
                }
                bool boarded=true;
                foreach(var p in r.GroundGroup){
                    if(p.EnteredLift)continue;
                    if(elapsed>=p.Arrives){double target=r.LiftX+6;p.X+=Math.Sign(target-p.X)*Math.Min(Math.Abs(target-p.X),dt*16);
                        if(Math.Abs(target-p.X)<.5){p.EnteredLift=true;LiftBoardingsForTest++;continue;}}
                    boarded=false;
                }
                r.LiftHold=Math.Max(0,r.LiftHold-ld);if(r.LiftHold==0&&boarded)r.LiftStage="up";
            }
        }
        var building=r.Buildings.Find(b=>b.Progress<1);int assigned=0,working=0,index=0;
        foreach(var p in r.People){
            if(elapsed<p.Arrives){p.Building=false;continue;}
            p.Building=building!=null&&p.Exited&&p.Flight==null&&assigned<3;
            int builder=p.Building?assigned++:0;
            double wait=Math.Max(r.Left+5,Math.Min(r.Right-5,r.Pad-18-(index++%8)*5));
            double target=!p.Exited?p.Exit:p.Flight!=null?(p.Flight.Plane?r.Mid-10:r.Pad):p.Building?building.X+2+builder*4:wait;
            p.X+=Math.Sign(target-p.X)*Math.Min(Math.Abs(target-p.X),dt*16);
            if(!p.Exited&&Math.Abs(target-p.X)<.5)p.Exited=true;
            if(p.Building&&Math.Abs(target-p.X)<.5)working++;
            if(p.Flight!=null&&Math.Abs(target-p.X)<.5)p.Boarded=true;
        }
        r.People.RemoveAll(p=>p.Boarded);
        if(building!=null&&working>0)building.Progress=Math.Min(1,building.Progress+dt*working/35);
    }
    static readonly Dictionary<string,Color> Colors=new Dictionary<string,Color>();
    static Color C(string value){Color c;if(!Colors.TryGetValue(value,out c)){c=ColorTranslator.FromHtml(value);Colors[value]=c;}return c;}
    internal static List<Rectangle> ClipForTest(Rectangle rectangle,List<Rectangle> covers)
    {
        var pieces=new List<Rectangle>{rectangle};
        foreach(var cover in covers){
            var next=new List<Rectangle>();
            foreach(var p in pieces){
                var cut=Rectangle.Intersect(p,cover);if(cut.IsEmpty){next.Add(p);continue;}
                if(p.Top<cut.Top)next.Add(Rectangle.FromLTRB(p.Left,p.Top,p.Right,cut.Top));
                if(cut.Bottom<p.Bottom)next.Add(Rectangle.FromLTRB(p.Left,cut.Bottom,p.Right,p.Bottom));
                if(p.Left<cut.Left)next.Add(Rectangle.FromLTRB(p.Left,cut.Top,cut.Left,cut.Bottom));
                if(cut.Right<p.Right)next.Add(Rectangle.FromLTRB(cut.Right,cut.Top,p.Right,cut.Bottom));
            }
            pieces=next;if(pieces.Count==0)break;
        }
        return pieces;
    }
    void Add(Roof roof,double x,double y,double w,double h,Color color,bool foreground=false)
    {
        if(w<=0||h<=0)return;
        var shape=new Rectangle((int)Math.Round(x*scale),(int)Math.Round(y*scale),Math.Max(1,(int)Math.Round(w*scale)),Math.Max(1,(int)Math.Round(h*scale)));
        if(foreground||roof.Order==0){parts.Add(new AirportOverlay.Part{Bounds=shape,Color=color});return;}
        var covers=new List<Rectangle>();if(!foreground)for(int i=0;i<roof.Order;i++)covers.Add(windows[i].Bounds);
        var pieces=ClipForTest(shape,covers);
        foreach(var p in pieces)parts.Add(new AirportOverlay.Part{Bounds=p,Color=color});
    }
    void Box(Roof r,double x,double y,double w,double h,string c){Add(r,x,y,w,h,C(c));}
    void DrawPerson(Roof r,Person p,double y)
    {
        int step=((int)Math.Floor(elapsed*5+p.X))&1;Box(r,p.X-1,y-9,3,3,"#e1b992");Add(r,p.X-2,y-6,5,4,p.Color);
        Add(r,p.X-2,y-2,2,2+step,Dark);Add(r,p.X+1,y-2,2,3-step,Dark);
    }
    void Render()
    {
        parts.Clear();
        var ordered=new List<Roof>(states.Values);ordered.Sort((a,b)=>b.Order.CompareTo(a.Order));
        foreach(var r in ordered){
            double y=r.Y,mid=r.Mid-10,left=mid-r.Strip/2,right=mid+r.Strip/2;
            if(r.Runway){
                Add(r,left,y-8,r.Strip,8,Ink);Add(r,left+2,y-7,r.Strip-4,1,Pale);
                for(double x=left+8;x<right-8;x+=10)Add(r,x,y-4,5,1,Light);
                for(int i=0;i<3;i++)Box(r,left+i*3,y-2,2,1,"#bad9d1");
                double terminal=left-27;Box(r,terminal,y-16,22,16,"#52627a");Box(r,terminal-2,y-18,26,2,"#78879c");
                for(int i=0;i<3;i++)Box(r,terminal+3+i*6,y-12,4,4,"#d7d3b4");
                Box(r,right+8,y-18,9,18,"#4b5b72");Box(r,right+6,y-21,13,5,"#abb7c3");Box(r,right+11,y-24,2,3,"#d88472");
            }
            Box(r,r.Pad-12,y-5,24,5,"#414e65");Box(r,r.Pad-5,y-4,1,3,"#dfd5b8");Box(r,r.Pad+4,y-4,1,3,"#dfd5b8");Box(r,r.Pad-5,y-3,10,1,"#dfd5b8");
            if(r.HasLift&&workBottom>y+20){
                double lx=r.LiftX,station=workBottom-2,floor=y+(station-y)*r.LiftPos;
                Box(r,lx-3,y-4,17,4,"#abb7c3");Box(r,lx-4,station,19,2,"#b7aa92");
                Box(r,lx,y,2,station-y,"#65748a");Box(r,lx+10,y,2,station-y,"#8390a0");
                if(floor<=y+2){double edge=lx>r.Bounds.Right/scale?r.Bounds.Right/scale:r.Bounds.Left/scale,ce=lx>r.Bounds.Right/scale?lx-2:lx+14;Box(r,Math.Min(edge,ce)-1,y-2,Math.Max(3,Math.Abs(ce-edge)+2),2,"#d3c7a6");}
                Box(r,lx-2,floor-14,16,14,"#495c72");Box(r,lx,floor-12,12,7,"#a9becc");Box(r,lx-2,floor-2,16,2,"#b6a584");Box(r,lx+10,floor-11,2,2,"#e4cb91");
            }
            foreach(var b in r.Buildings){
                if(b.Progress<=0)continue;double h=12+(b.Index%3)*3,visible=Math.Max(1,Math.Floor(h*b.Progress));
                string[] facades={"#65758b","#59687d","#586a80","#758398"};Box(r,b.X,y-visible,13,visible,facades[b.Index%4]);
                if(b.Progress>=1){Box(r,b.X-1,y-h-2,15,2,"#8998ac");for(double wy=y-h+4;wy<y-4;wy+=5)for(double wx=b.X+2;wx<b.X+11;wx+=4)Box(r,wx,wy,2,2,"#dfd7af");Box(r,b.X+5,y-4,3,4,"#3d4d64");}
                else{Box(r,b.X-2,y-h-2,1,h+2,"#b1a582");Box(r,b.X+14,y-h-2,1,h+2,"#b1a582");Box(r,b.X-2,y-h-2,17,1,"#b1a582");}
            }
            foreach(var p in r.GroundGroup)if(elapsed>=p.Arrives&&!p.EnteredLift)DrawPerson(r,p,workBottom-2);
            foreach(var p in r.People)if(elapsed>=p.Arrives)DrawPerson(r,p,y);
        }
        foreach(var f in flights)DrawFlight(f);
        if(canvas!=null)canvas.UpdateParts(parts.ToArray(),screen);
    }
    static double Lerp(double a,double b,double q){return a+(b-a)*Math.Max(0,Math.Min(1,q));}
    void DrawFlight(Flight f)
    {
        var r=f.Roof;double age=elapsed-f.Started,x,y,mid=r.Mid-10,cruise=Math.Max(22,r.Y-72);
        bool airborne=age<f.Approach||age>=f.Takeoff;
        if(f.Plane){
            if(age<f.Approach){x=Lerp(f.From.X,f.Hover.X,age/f.Approach);y=Lerp(f.From.Y,f.Hover.Y,age/f.Approach);}
            else if(age<f.Takeoff-4){x=Lerp(f.Hover.X,mid,(age-f.Approach)/4);y=r.Y-4;}
            else if(age<f.Takeoff){x=mid;y=r.Y-4;}
            else{double q=(age-f.Takeoff)/f.Departure;x=Lerp(mid,f.To.X,q);y=Lerp(r.Y-4,cruise,q);}
            Action<double,double,double,double,string> p=(dx,dy,w,h,c)=>Add(r,x+(f.Direction>0?dx:-dx-w),y+dy,w,h,C(c));
            p(-21,-14,6,9,"#818da5");p(-18,-10,37,7,"#aab7c8");p(16,-8,7,4,"#d7dfeb");p(-8,-7,17,3,"#47546d");p(-3,-13,10,4,"#72829c");
            for(int i=-12;i<12;i+=5)p(i,-9,2,2,"#4c5a71");p(-10,-3,3,2,"#343d50");p(10,-3,3,2,"#343d50");
        }else{
            if(age<f.Approach){x=Lerp(f.From.X,f.Hover.X,age/f.Approach);y=Lerp(f.From.Y,f.Hover.Y,age/f.Approach);}
            else if(age>=f.Takeoff){double q=(age-f.Takeoff)/f.Departure;x=Lerp(r.Pad,f.To.X,q);y=Lerp(r.Y,f.To.Y,q);}
            else{x=r.Pad;y=Lerp(f.Hover.Y,r.Y,(age-(f.Takeoff-8))/4);}
            int direction=age>=f.Takeoff?(f.To.X>=r.Pad?1:-1):(f.Hover.X>=f.From.X?1:-1);bool front=f.Front&&airborne;
            Action<double,double,double,double,string> p=(dx,dy,w,h,c)=>Add(r,x+(direction>0?dx:-dx-w),y+dy,w,h,C(c),front);
            p(-24,-29,48,1,"#495468");p(-2,-29,3,10,"#576378");p(-21,-18,20,3,"#626e80");p(-22,-23,4,13,"#627287");
            p(-10,-20,29,13,"#4a596e");p(-7,-19,25,6,"#8c9ead");p(4,-18,13,5,"#c2d0d3");p(-8,-12,24,3,"#c69d65");p(-6,-7,2,4,"#424b61");p(10,-7,2,4,"#424b61");p(-10,-3,27,2,"#424b61");
        }
    }
    internal int RoofCountForTest {get{return states.Count;}}
    internal double AirportMidForTest(long id){return states[id].Mid;}
    internal bool ConstructionForTest {get{foreach(var r in states.Values)foreach(var b in r.Buildings)if(b.Progress>0)return true;return false;}}
    internal void AdvanceForTest(double seconds){elapsed+=seconds;Update(seconds);}
    internal int RenderForTest(){Render();return parts.Count;}
    internal bool ValidForTest(){
        foreach(var r in states.Values){
            if(r.Buildings.Count>10)return false;
            if(r.Runway&&(r.Mid-10-r.Strip/2-29<r.Left-1||r.Pad+12>r.Right+1))return false;
            if(!r.Runway&&(r.Pad-12<r.Left||r.Pad+12>r.Right))return false;
            if(r.LiftStage=="up")foreach(var p in r.GroundGroup)if(!p.EnteredLift)return false;
            if(r.LiftStage=="down")foreach(var p in r.LiftGroup)if(!p.Exited)return false;
        }
        foreach(var f in flights){
            if(f.Boarding.Count>(f.Plane?60:10))return false;
            if(f.Plane&&f.Departed)foreach(var p in f.Boarding)if(!p.Boarded)return false;
        }
        return true;
    }
    public void Dispose(){timer.Stop();timer.Dispose();if(canvas!=null)canvas.Dispose();}
}
