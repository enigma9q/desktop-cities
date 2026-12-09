$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$temp = Join-Path ([IO.Path]::GetTempPath()) ('desktopcities-boat-test-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null
try {
    $test = Join-Path $temp 'NightBoatTests.cs'
    @'
using System;
using System.Collections.Generic;
using System.Drawing;
static class NightBoatTests {
    static KeyValuePair<long,Native.RECT> Win(long id,int l,int t,int r,int b) {
        return new KeyValuePair<long,Native.RECT>(id,new Native.RECT { Left=l,Top=t,Right=r,Bottom=b });
    }
    static void Check(bool value,string name) { if(!value)throw new Exception(name); }
    [STAThread] public static void Main(string[] args) {
        bool sailingRight;
        Check(NightBoatOverlay.TripProgress(1,10,out sailingRight)==0&&!sailingRight,"boat waits at the left dock");
        Check(NightBoatOverlay.TripProgress(8,10,out sailingRight)==.5&&sailingRight,"boat heads right after leaving dock");
        Check(NightBoatOverlay.TripProgress(14,10,out sailingRight)==1&&sailingRight,"boat waits at the right dock");
        Check(NightBoatOverlay.TripProgress(21,10,out sailingRight)==.5&&!sailingRight,"boat turns to head left");
        Check(NightBoatOverlay.FireworkTarget(200,2,1080,.5)<200&&NightBoatOverlay.FireworkTarget(4,2,1080,.5)<4,"fireworks rise even from high windows");
        Check(NightBoatOverlay.FireworkTarget(500,2,1080,0)<NightBoatOverlay.FireworkTarget(500,2,1080,1),"fireworks reach different heights");
        using(var original=new Bitmap(args[2]))using(var sprite=NightBoatOverlay.PrepareSprite(original)){
            for(int y=0;y<sprite.Height;y++)for(int x=0;x<sprite.Width;x++){
                var c=sprite.GetPixel(x,y);Check(c.A==0||c.A==255,"boat sprite has no color-key fringes");
            }
            using(var right=new Bitmap(90,60))using(var left=new Bitmap(90,60)){
                using(var g=Graphics.FromImage(right)){g.Clear(Color.Magenta);NightBoatOverlay.PaintBoat(g,sprite,new Rectangle(5,5,80,49),true);}
                using(var g=Graphics.FromImage(left)){g.Clear(Color.Magenta);NightBoatOverlay.PaintBoat(g,sprite,new Rectangle(5,5,80,49),false);}
                bool different=false;
                for(int y=0;y<60;y++)for(int x=0;x<90;x++){
                    var c=right.GetPixel(x,y);if(c.R>200&&c.B>150&&c.G<70)Check(c.ToArgb()==Color.Magenta.ToArgb(),"render has no pink edge pixels");
                    if(c.ToArgb()!=left.GetPixel(x,y).ToArgb())different=true;
                }
                Check(different,"boat changes its facing direction");
            }
        }
        double nx,ny;
        var leftDisplay=new Rectangle(-2560,-1440,2560,1440);
        Check(PlayModeHook.TryNormalize(leftDisplay,new Point(-1280,-720),out nx,out ny)&&Math.Abs(nx-.5)<.00001&&Math.Abs(ny-.5)<.00001,"physical display coordinates normalize across negative origins");
        Check(!PlayModeHook.TryNormalize(leftDisplay,new Point(0,-720),out nx,out ny),"clicks outside selected display are excluded");
        Check(PlayModeHook.IsPlayPage("packs/highway/highway.html","https://app.local/packs/highway/highway.html?wallpaper=1"),"live Highway page accepted");
        Check(!PlayModeHook.IsPlayPage("packs/highway/highway.html","https://app.local:8443/packs/highway/highway.html"),"other origin rejected");
        Check(!PlayModeHook.IsPlayPage("packs/barn/barn.html","https://app.local/packs/highway/highway.html"),"different live page rejected");
        foreach(var page in new[]{"packs/barn/barn.html","packs/night_city/night_city.html","packs/builders/builders.html","packs/medieval/medieval.html","packs/1990s/1990s.html","packs/green_island/green_island.html","packs/skyline/skyline.html","packs/skyline_v2/skyline.html"})
            Check(PlayModeHook.IsPlayPage(page,"https://app.local/"+page+"?wallpaper=1"),"supported pack accepts its own live page");
        var screen=new Rectangle(0,0,1920,1080);
        var front=Win(1,0,100,400,900);var back=Win(2,100,300,900,900);
        var roofs=new List<KeyValuePair<long,Native.RECT>> {front,back};
        var result=WallpaperForm.NightBoatRoof(roofs,new HashSet<long>(),screen);
        Check(result.Left==402&&result.Right==900&&result.Top==300,"covered window is clipped");
        roofs.Reverse();result=WallpaperForm.NightBoatRoof(roofs,new HashSet<long>(),screen);
        Check(result.Left==100&&result.Right==900&&result.Top==300,"focus change exposes roof");
        result=WallpaperForm.NightBoatRoof(roofs,new HashSet<long> {1,2},screen);
        Check(result.IsEmpty,"maximized windows are skipped");
        roofs.Reverse();
        var island=WallpaperForm.IslandWindowRoofs(roofs,new HashSet<long>(),screen,1);
        Check(island.Length==2&&island[1].Left>=402,"island back roof is clipped");
        roofs.Add(Win(3,1100,300,1500,900));
        Check(WallpaperForm.IslandWindowRoofs(roofs,new HashSet<long>(),screen,1).Length==2,"island window limit");
        using(var overlay=new IslandWindowOverlay(args[0])) { }
        using(var airport=new SkylineAirportOverlay(true)) {
            var clipped=SkylineAirportOverlay.ClipForTest(new Rectangle(10,10,100,100),new List<Rectangle>{new Rectangle(40,30,40,60)});
            int area=0;foreach(var piece in clipped){area+=piece.Width*piece.Height;Check(!piece.IntersectsWith(new Rectangle(40,30,40,60)),"focused window clipping");}
            Check(area==7600,"clipped overlay area");
            var windows=new List<SkylineAirportOverlay.WindowInfo> {
                new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)},
                new SkylineAirportOverlay.WindowInfo {Id=2,Bounds=new Rectangle(180,300,900,650)},
                new SkylineAirportOverlay.WindowInfo {Id=3,Bounds=new Rectangle(400,200,900,650)}
            };
            airport.SetWindows(windows,screen,1,1040,false,20);
            Check(airport.RoofCountForTest==2,"airport window limit");
            var airportPosition=airport.AirportMidForTest(2);
            Check(Math.Abs(airportPosition-(180+900/2.0))>0.01,"airport location varies from the center");
            for(int i=0;i<4000;i++){airport.AdvanceForTest(.25);Check(airport.ValidForTest(),"airport safety invariant");}
            Check(airport.TaskbarPeopleForTest>0&&airport.LiftBoardingsForTest>0,"taskbar pedestrians board the lift");
            Check(airport.LiftBoardingsForTest>=airport.ArrivalsForTest,"elevator arrivals boarded from the taskbar");
            Check(airport.ArrivalsForTest>0,"elevator arrivals");
            Check(airport.ConstructionForTest,"people build at rooftops");
            Check(airport.MaximumPlaneBoardingForTest>0&&airport.MaximumPlaneBoardingForTest<=60,"plane capacity");
            Check(airport.PlaneWaitsForTest>0,"plane waits for passengers");
            Check(airport.MaximumHelicopterBoardingForTest>0&&airport.MaximumHelicopterBoardingForTest<=10,"helicopter capacity");
            Check(airport.RenderForTest()>0,"native airport drawing");
            windows.Reverse();airport.SetWindows(windows,screen,1,1040,false,20);
            Check(airport.RoofCountForTest==2,"airport focus change");
            Check(airport.AirportMidForTest(2)==airportPosition,"airport position remains stable across focus changes");
        }
        using(var slate=new SlateWindowOverlay(args[1],true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {
                new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)},
                new SkylineAirportOverlay.WindowInfo {Id=2,Bounds=new Rectangle(180,300,900,650)},
                new SkylineAirportOverlay.WindowInfo {Id=3,Bounds=new Rectangle(400,200,900,650)}
            };
            slate.SetWindows(windows,screen,1,1040,false,100,20,false);
            Check(slate.RoofCountForTest==2,"Slate window limit");
            Check(slate.LadderBottomForTest(1)==1038,"Slate ladders reach the taskbar");
            Check(SlateWindowOverlay.FacesEast(-30,500)&&!SlateWindowOverlay.FacesEast(500,-30),"helicopters face their direction of travel");
            Check(Math.Abs(SlateWindowOverlay.FlightTravel(1080,0,1080)-44)<.001,"helicopters use half the standard screen-crossing speed");
            bool sawEntry=false,sawArrival=false,sawDeparture=false;
            for(int i=0;i<8000;i++){
                slate.AdvanceForTest(.25);sawEntry|=slate.WorkerAtScreenEdgeForTest;
                if(!sawArrival&&slate.HelicopterArrivingForTest){Check(slate.RenderForTest()>0,"approaching helicopter renders");sawArrival=true;}
                if(!sawDeparture&&slate.HelicopterDepartingForTest){Check(slate.RenderForTest()>0,"departing helicopter renders");sawDeparture=true;}
            }
            Check(sawEntry,"Slate workers enter from screen edges");
            Check(sawArrival&&sawDeparture,"both helicopter flight legs occur");
            Check(slate.CompletedForTest>0,"Slate window buildings are constructed");
            Check(slate.PickupsForTest>0,"Slate helicopter pickups occur");
            var positions=slate.BuildingPositionsForTest(1);Array.Sort(positions);
            Check(positions.Length>=3,"several Slate buildings are built");
            for(int i=1;i<positions.Length;i++)Check(positions[i]-positions[i-1]>=44,"Slate buildings do not overlap");
            bool varied=false;for(int i=2;i<positions.Length;i++)if(Math.Abs((positions[i]-positions[i-1])-(positions[1]-positions[0]))>1)varied=true;
            Check(varied,"Slate building positions are varied");
            Check(slate.RenderForTest()>0,"native Slate drawing");
            windows.Reverse();slate.SetWindows(windows,screen,1,1040,false,100,20,true);
            Check(slate.RoofCountForTest==2,"Slate focus change");
            Check(slate.RenderForTest()>0,"night Slate drawing");
        }
        using(var fastSlate=new SlateWindowOverlay(args[1],true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)}};
            fastSlate.SetWindows(windows,screen,1,1040,false,200,20,false);
            for(int i=0;i<8000&&fastSlate.HelicopterClockForTest<0;i++)fastSlate.AdvanceForTest(.5);
            double before=fastSlate.HelicopterClockForTest;
            Check(before>=0,"fast Slate helicopter is scheduled");
            fastSlate.AdvanceForTest(2);
            Check(Math.Abs(fastSlate.HelicopterClockForTest-before-1)<.001,"helicopter speed stays fixed at faster simulation speed");
        }
        using(var barn=new BarnWindowOverlay(true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {
                new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)},
                new SkylineAirportOverlay.WindowInfo {Id=2,Bounds=new Rectangle(180,300,900,650)},
                new SkylineAirportOverlay.WindowInfo {Id=3,Bounds=new Rectangle(400,200,900,650)}
            };
            barn.SetWindows(windows,screen,1,false,100,20);
            Check(barn.RoofCountForTest==2,"barn window limit");
            Check(barn.ValidForTest()&&barn.ChickenCountForTest(1)==3&&barn.ChickenCountForTest(2)==3,"up to three nests per window");
            Check(barn.IsDuckForTest(1,1)&&!barn.IsDuckForTest(1,0)&&!barn.IsDuckForTest(1,2),"one duck shares the rooftop with the chickens");
            bool screenArrival=false;for(int id=1;id<=2;id++)for(int i=0;i<3;i++)if(barn.IsScreenArrivalForTest(id,i)){
                screenArrival=true;double from=barn.ChickenStartForTest(id,i);Check(from<0||from>screen.Width,"screen arrivals start off-screen");
            }
            Check(screenArrival,"birds can arrive from the edge of the screen");
            double nest=barn.NestForTest(2,0),start=barn.ChickenXForTest(2,0);
            barn.AdvanceForTest(5);double approaching=barn.ChickenXForTest(2,0);
            Check(Math.Abs(approaching-nest)<Math.Abs(start-nest)&&Math.Abs(approaching-nest)>0.1,"chickens fly slowly toward nests");
            double landing=barn.LandingAtForTest(2,0),walk=barn.WalkDurationForTest(2,0);
            barn.AdvanceForTest(landing-5+.1);
            Check(barn.ChickenPhaseForTest(2,0)=="nesting"&&Math.Abs(barn.ChickenXForTest(2,0)-nest)<0.01,"chickens land in their nests");
            barn.AdvanceForTest(19.8);
            Check(barn.ChickenPhaseForTest(2,0)=="nesting","chickens rest for 20 seconds");
            barn.AdvanceForTest(.2);
            Check(barn.ChickenPhaseForTest(2,0)=="walking"&&Math.Abs(barn.ChickenXForTest(2,0)-nest)>0.01,"chickens walk toward an edge");
            barn.AdvanceForTest(walk);
            Check(barn.ChickenPhaseForTest(2,0)=="leaving","chickens jump and fly away");
            double departure=barn.ChickenXForTest(2,0);barn.AdvanceForTest(1);
            Check(Math.Abs(barn.ChickenXForTest(2,0)-departure)>1,"departing chickens move");
            barn.AdvanceForTest(13);
            Check(barn.ChickenPhaseForTest(2,0)=="waiting"&&barn.NestForTest(2,0)==nest,"nest remains for a later return");
            Check(barn.RenderForTest()>0,"barn overlay drawing");
            windows.Reverse();barn.SetWindows(windows,screen,1,false,100,20);
            Check(barn.RoofCountForTest==2&&barn.NestForTest(2,0)==nest,"barn nests remain stable on focus change");
        }
        using(var fastBarn=new BarnWindowOverlay(true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)}};
            fastBarn.SetWindows(windows,screen,1,false,200,20);
            fastBarn.AdvanceForTest(fastBarn.LandingAtForTest(1,0)+19.9);
            Check(fastBarn.ChickenPhaseForTest(1,0)=="nesting","nesting lasts 20 seconds at faster simulation speed");
            fastBarn.AdvanceForTest(.2);
            Check(fastBarn.ChickenPhaseForTest(1,0)=="walking","nesting ends after 20 real seconds");
        }
        using(var duckBarn=new BarnWindowOverlay(true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)}};
            duckBarn.SetWindows(windows,screen,1,false,100,20);
            duckBarn.AdvanceForTest(duckBarn.StartsAtForTest(1,1)+1);
            Check(duckBarn.HasPartForTest("#37816e",9),"duck has a distinct green head");
            Check(duckBarn.HasPartForTest("#dbe9f0",21),"window bird body is 50 percent larger");
        }
        using(var highway=new HighwayWindowOverlay(true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {
                new SkylineAirportOverlay.WindowInfo {Id=1,Bounds=new Rectangle(60,140,1000,700)},
                new SkylineAirportOverlay.WindowInfo {Id=2,Bounds=new Rectangle(180,300,900,650)},
                new SkylineAirportOverlay.WindowInfo {Id=3,Bounds=new Rectangle(400,200,900,650)}
            };
            highway.SetWindows(windows,screen,1,false,100,20);
            Check(highway.RoofCountForTest==2,"highway window limit");
            var edges=highway.RoadEdgesForTest(1);
            Check(edges[0]==60&&edges[1]==1060,"window highway reaches both window edges");
            Check(highway.HasPartForTest("#485560",new Rectangle(60,132,1000,8)),"road fills the full window width");
            Check(highway.HasPartForTest("#5d6d73",new Rectangle(62,112,5,27)),"bridge tower stands at the left edge");
            Check(highway.HasPartForTest("#79543a",new Rectangle(1022,130,38,10)),"earth bank reaches the right edge");
            Check(highway.HasPartForTest("#829f64",new Rectangle(1040,114,20,2)),"tunnel has a visible grassy top");
            Check(highway.HasPartForTest("#29362f",new Rectangle(1035,128,25,12)),"tunnel has a side opening");
            Check(!highway.HasPartForTest("#889795",new Rectangle(1032,118,4,22)),"no foreground post obscures passing vehicles");
            double initial=highway.FirstVehicleXForTest(1);highway.AdvanceForTest(1);
            Check(highway.FirstVehicleXForTest(1)>initial,"window traffic moves");
            int emergencies=0,police=0,fire=0;double fastestNormal=0,slowestEmergency=double.MaxValue;
            for(int i=0;i<100;i++){
                string kind=HighwayWindowOverlay.VehicleKindForTest(i);double velocity=HighwayWindowOverlay.VehicleSpeedForTest(i);
                if(kind=="police"||kind=="fire"){emergencies++;if(kind=="police")police++;else fire++;slowestEmergency=Math.Min(slowestEmergency,velocity);}
                else fastestNormal=Math.Max(fastestNormal,velocity);
            }
            Check(emergencies==10&&police>0&&fire>0,"one in ten window vehicles is an emergency vehicle");
            Check(slowestEmergency>fastestNormal,"emergency window vehicles move faster");
            Check(fastestNormal<=12,"normal window traffic uses the slower speed");
            foreach(double x in new[]{100.1,100.49,100.51,100.9,101.2}){
                double anchor=HighwayWindowOverlay.SnapVehicleXForTest(x,1.25);
                Check(Math.Abs(anchor*1.25-Math.Round(anchor*1.25))<.0001,"window vehicle anchor snaps to device pixels");
            }
            highway.SetWindows(windows,screen,1.25f,false,100,20);
            foreach(int kind in new[]{0,2,4,9,19})foreach(int direction in new[]{-1,1}){
                var reference=highway.LightOffsetsForTest(1,kind,150.1,direction);
                foreach(double x in new[]{150.49,150.51,150.9,151.2}){
                    var actual=highway.LightOffsetsForTest(1,kind,x,direction);
                    Check(actual[0]==reference[0]&&actual[1]==reference[1],"window headlights and tail lights stay attached");
                }
            }
            highway.SetWindows(windows,screen,1,false,100,20);
            for(int i=0;i<1000;i++)highway.AdvanceForTest(.25);
            Check(highway.SpawnedForTest(1)>=20,"window traffic continues spawning");
            Check(highway.RenderForTest()>0,"native highway bridge and traffic draw");
            windows.Reverse();highway.SetWindows(windows,screen,1,false,100,20);
            Check(highway.RoofCountForTest==2,"highway focus change");
        }
        using(var wideHighway=new HighwayWindowOverlay(true)) {
            var windows=new List<SkylineAirportOverlay.WindowInfo> {new SkylineAirportOverlay.WindowInfo {Id=8,Bounds=new Rectangle(-100,140,2200,700)}};
            wideHighway.SetWindows(windows,screen,1,false,100,20);
            var edges=wideHighway.RoadEdgesForTest(8);
            Check(edges[0]==0&&edges[1]==1920,"highway extends to both visible screen edges");
            Check(wideHighway.HasPartForTest("#485560",new Rectangle(0,132,1920,8)),"wide-window highway has no end gaps");
        }
        Console.WriteLine("Native window overlay tests passed.");
    }
}
'@ | Set-Content -LiteralPath $test -Encoding UTF8
    $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    $lib = Join-Path $root 'host\vendor\webview2\1.0.4191.47'
    $exe = Join-Path $temp 'NightBoatTests.exe'
    & $csc /nologo /target:exe /platform:x64 /main:NightBoatTests /out:$exe /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll /r:"$lib\Microsoft.Web.WebView2.Core.dll" /r:"$lib\Microsoft.Web.WebView2.WinForms.dll" "$root\host\DesktopHost.cs" "$root\host\Themes.cs" "$root\host\IslandWindowOverlay.cs" "$root\host\SkylineAirportOverlay.cs" "$root\host\SlateWindowOverlay.cs" "$root\host\BarnWindowOverlay.cs" "$root\host\HighwayWindowOverlay.cs" "$root\host\PlayMode.cs" $test
    if ($LASTEXITCODE -ne 0) { throw 'Test compilation failed.' }
    & $exe (Join-Path $root 'prototype\packs\green_island\window-art.json') (Join-Path $root 'prototype\packs\skyline\window-art.json') (Join-Path $root 'prototype\packs\night_city\waterfront-sprites.png')
    if ($LASTEXITCODE -ne 0) { throw 'Night City boat tests failed.' }
} finally {
    Get-ChildItem -LiteralPath $temp -File | Remove-Item -Force
    Remove-Item -LiteralPath $temp -Force
}
