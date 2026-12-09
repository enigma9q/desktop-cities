using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

// The chickens and nests live entirely on the native overlay thread.
sealed class BarnWindowOverlay : IDisposable
{
    sealed class Chicken { public double Nest,Start,Started,Duration,Edge,WalkDuration,LeaveDuration; public int Color; public bool Duck,FromScreen; }
    sealed class Roof { public long Id;public Rectangle Bounds;public int Order;public double Left,Right,Y;public readonly List<Chicken> Chickens=new List<Chicken>(); }
    readonly AirportOverlay canvas;
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer {Interval=33};
    readonly Stopwatch clock=Stopwatch.StartNew();
    readonly Random random;
    readonly Dictionary<long,Roof> roofs=new Dictionary<long,Roof>();
    readonly List<AirportOverlay.Part> parts=new List<AirportOverlay.Part>();
    List<SkylineAirportOverlay.WindowInfo> windows=new List<SkylineAirportOverlay.WindowInfo>();
    Rectangle screen;float scale=1;bool paused;int speed=100,resetMinutes=20;
    double elapsed,last;DateTime resetBorn=DateTime.UtcNow;
    static readonly Dictionary<string,Color> Colors=new Dictionary<string,Color>();

    public BarnWindowOverlay():this(false){}
    internal BarnWindowOverlay(bool headless){
        random=headless?new Random(39):new Random();
        if(!headless){canvas=new AirportOverlay(Rectangle.Empty);timer.Tick+=delegate {try{Tick();}catch(Exception ex){timer.Stop();canvas.UpdateParts(new AirportOverlay.Part[0],screen);Log.Write("Barn window animation: "+ex.Message);}};timer.Start();}
    }
    public void SetWindows(List<SkylineAirportOverlay.WindowInfo> next,Rectangle bounds,float dpi,bool pause,int speedPercent,int reset)
    {
        AdvanceClock();windows=next;screen=bounds;scale=dpi;paused=pause;speed=speedPercent;resetMinutes=reset;SyncRoofs();
        if(canvas!=null){if(paused||roofs.Count==0)canvas.UpdateParts(new AirportOverlay.Part[0],screen);else Render();}
    }
    public void SetPaused(bool value){AdvanceClock();paused=value;if(value&&canvas!=null)canvas.UpdateParts(new AirportOverlay.Part[0],screen);}
    void AdvanceClock(){double now=clock.Elapsed.TotalSeconds;if(!paused)elapsed+=Math.Max(0,now-last);last=now;}
    void Tick(){AdvanceClock();if(paused)return;Update();Render();}
    void Update(){
        if((DateTime.UtcNow-resetBorn).TotalMinutes>=resetMinutes){resetBorn=DateTime.UtcNow;elapsed=0;last=clock.Elapsed.TotalSeconds;roofs.Clear();SyncRoofs();}
        foreach(var roof in roofs.Values)foreach(var chicken in roof.Chickens){
            double cycle=chicken.Started+chicken.Duration+20+chicken.WalkDuration+chicken.LeaveDuration;
            if(elapsed>=cycle+6)PlanTrip(roof,chicken,elapsed+1+random.NextDouble()*4);
        }
    }
    void PlanTrip(Roof roof,Chicken chicken,double startTime)
    {
        bool fromLeft=random.Next(2)==0,leaveLeft=random.Next(2)==0;
        chicken.FromScreen=random.Next(2)==0;
        double motionSpeed=Math.Max(.5,Math.Min(2,speed/100.0));
        chicken.Start=chicken.FromScreen?(fromLeft?-24:screen.Width/scale+24):(fromLeft?roof.Left-75:roof.Right+75);
        chicken.Started=startTime;chicken.Duration=Math.Max(4,Math.Abs(chicken.Nest-chicken.Start)/(chicken.FromScreen?32:18))/motionSpeed;
        chicken.Edge=leaveLeft?roof.Left+8:roof.Right-8;
        chicken.WalkDuration=Math.Max(.1,Math.Abs(chicken.Edge-chicken.Nest)/12)/motionSpeed;
        chicken.LeaveDuration=8/motionSpeed;
    }
    void SyncRoofs()
    {
        var keep=new HashSet<long>();int count=0;
        for(int i=0;i<windows.Count&&count<2;i++){
            var window=windows[i];var r=window.Bounds;
            double left=Math.Max(4,r.Left/scale+4),right=Math.Min(screen.Width/scale-4,r.Right/scale-4),y=r.Top/scale;
            if(window.Maximized||y<30||y>screen.Height/scale-12||right-left<54)continue;
            Roof roof;
            if(!roofs.TryGetValue(window.Id,out roof)||roof.Bounds!=r){
                roof=new Roof{Id=window.Id,Bounds=r,Left=left,Right=right,Y=y};
                int chickens=Math.Min(3,Math.Max(1,(int)((right-left)/30)));
                for(int j=0;j<chickens;j++){
                    double cell=(right-left-24)/chickens;
                    double nest=left+12+cell*(j+.22+random.NextDouble()*.56);
                    var chicken=new Chicken{Nest=nest,Color=j%2,Duck=j==1};
                    PlanTrip(roof,chicken,elapsed+1+j*3+random.NextDouble()*2);
                    roof.Chickens.Add(chicken);
                }
                roofs[window.Id]=roof;
            }
            roof.Order=i;keep.Add(window.Id);count++;
        }
        var stale=new List<long>();foreach(var id in roofs.Keys)if(!keep.Contains(id))stale.Add(id);foreach(var id in stale)roofs.Remove(id);
    }
    static Color C(string value){Color c;if(!Colors.TryGetValue(value,out c)){c=ColorTranslator.FromHtml(value);Colors[value]=c;}return c;}
    string ChickenPhase(Chicken c){
        double age=elapsed-c.Started;
        if(age<0)return "waiting";
        if(age<c.Duration)return "arriving";
        if(age<c.Duration+20)return "nesting";
        if(age<c.Duration+20+c.WalkDuration)return "walking";
        if(age<c.Duration+20+c.WalkDuration+c.LeaveDuration)return "leaving";
        return "away";
    }
    double ChickenX(Chicken c){
        double age=elapsed-c.Started;string phase=ChickenPhase(c);
        if(phase=="waiting"||phase=="arriving"){double q=Math.Max(0,Math.Min(1,age/c.Duration));return c.Start+(c.Nest-c.Start)*q;}
        if(phase=="nesting")return c.Nest;
        if(phase=="walking"){double q=(age-c.Duration-20)/c.WalkDuration;return c.Nest+(c.Edge-c.Nest)*q;}
        double progress=Math.Max(0,Math.Min(1,(age-c.Duration-20-c.WalkDuration)/c.LeaveDuration));
        return c.Edge+Math.Sign(c.Edge-c.Nest)*95*progress;
    }
    void Box(Roof roof,double x,double y,double w,double h,string color)
    {
        if(w<=0||h<=0)return;
        var shape=new Rectangle((int)Math.Round(x*scale),(int)Math.Round(y*scale),Math.Max(1,(int)Math.Round(w*scale)),Math.Max(1,(int)Math.Round(h*scale)));
        var covers=new List<Rectangle>();for(int i=0;i<roof.Order;i++)covers.Add(windows[i].Bounds);
        foreach(var piece in SkylineAirportOverlay.ClipForTest(shape,covers))parts.Add(new AirportOverlay.Part{Bounds=piece,Color=C(color)});
    }
    void Render()
    {
        parts.Clear();var ordered=new List<Roof>(roofs.Values);ordered.Sort((a,b)=>b.Order.CompareTo(a.Order));
        foreach(var roof in ordered){
            foreach(var chicken in roof.Chickens){
                double x=chicken.Nest,y=roof.Y;
                // Straw nests and eggs remain in place while the birds approach.
                Box(roof,x-10,y-4,20,3,"#8b5a2c");Box(roof,x-8,y-6,16,3,"#c89a50");
                Box(roof,x-9,y-4,3,2,"#e3bf73");Box(roof,x+5,y-4,4,2,"#e3bf73");
                Box(roof,x-2,y-7,3,3,"#fff1c8");Box(roof,x+2,y-6,3,2,"#f6dfb0");
                double age=elapsed-chicken.Started;string phase=ChickenPhase(chicken);
                if(phase=="waiting"||phase=="away")continue;
                double q=Math.Max(0,Math.Min(1,age/chicken.Duration));
                double bx=ChickenX(chicken);
                double departure=Math.Max(0,age-chicken.Duration-20-chicken.WalkDuration);
                double by=phase=="arriving"?y-13-15*Math.Sin(Math.PI*q)+Math.Sin(age*3)*2:
                    phase=="leaving"?y-5-Math.Min(22,departure*8)+Math.Sin(departure*3)*2:y-5;
                bool east=phase=="arriving"?chicken.Nest>=chicken.Start:chicken.Edge>=chicken.Nest;double sign=east?1:-1;
                string body=chicken.Color==0?"#fff4dc":"#dbe9f0";
                string shade=chicken.Color==0?"#c2af9c":"#9ab4c3";
                // Scale the bird around its feet without moving the nest.
                Action<double,double,double,double,string> bird=(px,py,w,h,color)=>Box(roof,bx+(px-bx)*1.5,by+(py-by)*1.5,w*1.5,h*1.5,color);
                bird(bx-8,by-8,16,8,"#302c32");bird(bx-7,by-7,14,7,body);bird(bx-5,by-2,10,2,shade);
                bird(bx+sign*4-4,by-11,8,7,"#302c32");
                bird(bx+sign*4-3,by-10,6,6,chicken.Duck?"#37816e":body);
                if(!chicken.Duck)bird(bx+sign*4-2,by-12,4,2,"#bc4939");
                bird(bx+sign*7-(east?0:3),by-8,chicken.Duck?4:3,2,"#e39628");
                bird(bx+sign*5-(east?0:1),by-8,1,1,"#17202a");
                if(phase=="arriving"||phase=="leaving"){int flap=((int)Math.Floor(age*4))&1;bird(bx-3,by-(flap==0?11:6),7,3,shade);}
                else if(phase=="walking"){int step=((int)Math.Floor(age*5))&1;bird(bx-3,by,2,2+step,"#d89837");bird(bx+2,by,2,3-step,"#d89837");}
            }
        }
        if(canvas!=null)canvas.UpdateParts(parts.ToArray(),screen);
    }
    internal int RoofCountForTest {get{return roofs.Count;}}
    internal int ChickenCountForTest(long id){return roofs[id].Chickens.Count;}
    internal double NestForTest(long id,int index){return roofs[id].Chickens[index].Nest;}
    internal double ChickenXForTest(long id,int index){return ChickenX(roofs[id].Chickens[index]);}
    internal string ChickenPhaseForTest(long id,int index){return ChickenPhase(roofs[id].Chickens[index]);}
    internal double LandingAtForTest(long id,int index){var c=roofs[id].Chickens[index];return c.Started+c.Duration;}
    internal double StartsAtForTest(long id,int index){return roofs[id].Chickens[index].Started;}
    internal double WalkDurationForTest(long id,int index){return roofs[id].Chickens[index].WalkDuration;}
    internal bool IsDuckForTest(long id,int index){return roofs[id].Chickens[index].Duck;}
    internal bool IsScreenArrivalForTest(long id,int index){return roofs[id].Chickens[index].FromScreen;}
    internal double ChickenStartForTest(long id,int index){return roofs[id].Chickens[index].Start;}
    internal void AdvanceForTest(double seconds){elapsed+=seconds;Update();}
    internal int RenderForTest(){Render();return parts.Count;}
    internal bool HasPartForTest(string color,int width){Render();foreach(var p in parts)if(p.Color==C(color)&&p.Bounds.Width==width)return true;return false;}
    internal bool ValidForTest(){foreach(var r in roofs.Values){if(r.Chickens.Count>3)return false;foreach(var c in r.Chickens)if(c.Nest-10<r.Left||c.Nest+10>r.Right)return false;}return true;}
    public void Dispose(){timer.Stop();timer.Dispose();if(canvas!=null)canvas.Dispose();}
}
