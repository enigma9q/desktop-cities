
'use strict';
const cv = document.getElementById('art');
let ctx = cv.getContext('2d', { alpha: false });
const QS = new URLSearchParams(location.search);
const MEDIEVAL=location.pathname.endsWith('/medieval.html');
const ISLAND=location.pathname.includes('/green_island/');
const SLATE_V2=ISLAND||location.pathname.includes('/skyline_v2/');
const SLATE=ISLAND||location.pathname.endsWith('/skyline.html');
if(SLATE){window.BUILDING_ART=window.SLATE_ART;window.CIVIC_ART=[];}
const NINETIES=location.pathname.endsWith('/1990s.html');
if(NINETIES){window.BUILDING_ART=window.NINETIES_ART;window.CIVIC_ART=window.CIVIC_ART.filter(art=>art.id==="warehouse");}
if(MEDIEVAL){window.BUILDING_ART=window.MEDIEVAL_ART;window.CIVIC_ART=window.MEDIEVAL_CIVIC;}
const artScale=MEDIEVAL?.5:1;
const cityKey=(ISLAND?'desktopcities.green_island':SLATE_V2?'desktopcities.slate.v2':SLATE?'desktopcities.slate':NINETIES?'desktopcities.1990s':MEDIEVAL?'desktopcities.medieval':'petmeplease.builders.v5')+(QS.has('preview')?'.preview':'');
const darkTheme=matchMedia('(prefers-color-scheme: dark)');
let dayNight=QS.get("dayNight")!=="0",forcedDark=null,night=0,cityBorn=Date.now();
let resetMinutes=20;
let lightClock=Date.now()%600000,lastLightSample=Date.now();
function sampleLight(){
  const now=Date.now();
  const advance=Math.max(0,now-lastLightSample)*simulationSpeed;
  lightClock=(lightClock+advance)%600000;
  lastLightSample=now;
}
function updateLight(){
  sampleLight();
  const angle=lightClock/600000*2*Math.PI;
  night=(forcedDark??darkTheme.matches)?.48:dayNight?Math.max(0,-Math.cos(angle))*.62:0;
}
const WALL = QS.has('wallpaper'), PREVIEW = QS.has('preview');
const MEDIEVAL_SCALE=2;
const ROOF_TILE=.625,ROOF_WIDTH=NINETIES?104:MEDIEVAL?40*MEDIEVAL_SCALE:40,ROOF_PITCH=ROOF_WIDTH+(MEDIEVAL?8:4);
const TILE=SLATE?4:MEDIEVAL?2*MEDIEVAL_SCALE:2,SIZE=SLATE?256:MEDIEVAL?128*MEDIEVAL_SCALE:128,STEP_MS=NINETIES?12500:26000,MAX_STEP=6,CREW_SIZE=4,MAX_CITY_SITES=36,DECAY_LAYER_MS=90000,DEPTH_SCALE=[.64,.71,.75,.87,1];
const COLORS={sky:'#93c8df',far:'#8caf77',hill:'#719b60',grass:'#80a955',grassDark:'#638b49',dirt:'#b88854',dirtDark:'#976b40',wood:'#9d603b',woodLight:'#c58750',woodDark:'#68412f',outline:'#4b3b35',hammer:'#78503d',hammerHead:'#71818a',spark:'#ffe07a'};
const WORKER_LOOKS=[
  {shirt:'#d6573f',skin:'#edb47c',helmet:'#edc84e',trousers:'#334c65',pace:330},
  {shirt:'#437fac',skin:'#d99668',helmet:'#d85c49',trousers:'#3c4a59',pace:430},
  {shirt:'#7b9d52',skin:'#f1c18c',helmet:'#547cbd',trousers:'#654b75',pace:280},
  {shirt:'#b85d95',skin:'#c88361',helmet:'#edc84e',trousers:'#385e58',pace:500},
  {shirt:'#d58b35',skin:'#e4a978',helmet:'#3f8d91',trousers:'#42526d',pace:370}
];
const LADDER_ROLL_SECONDS=10;
let W=0,H=0,dpr=1,paused=false,icons=[],windows=[],lastFrame=0,elapsed=0,sites=[],activeSite=-1,ladderJob=null,bridgeJob=null,windowBuildTask=null,windowProjects=[],finishedLadders=[],windowBridges=[],brokenLadders=[],brokenBridges=[],nextLadderRoll=LADDER_ROLL_SECONDS;
let projectFinished=false;
function chooseAfterProject(){if(MEDIEVAL||location.pathname.endsWith('/builders.html'))projectFinished=true;}
let simulationSpeed=1;
// Reactions belong to the background only; they never alter window-top overlays.
let playReactions=[];
function cityPlayClick(nx,ny){
  if(paused||!Number.isFinite(nx)||!Number.isFinite(ny)||nx<0||nx>=1||ny<0||ny>=1)return;
  const x=nx*W,y=ny*H;
  const visible=workers.filter(w=>!w.front&&w.phase!=='away'&&w.phase!=='inHelicopter'&&(SLATE_V2||w.phase!=='idle')).sort((a,b)=>b.y-a.y);
  const worker=visible.find(w=>Math.abs(x-w.x)<(SLATE_V2?20:16)&&y>=w.y-(SLATE_V2?24:40)&&y<=w.y+4);
  const site=worker?null:sites.slice().sort((a,b)=>b.lane-a.lane).find(s=>s.step>0&&x>=s.x&&x<=s.x+s.size&&y>=laneFloor(s.lane)-s.size&&y<=laneFloor(s.lane));
  if(!worker&&!site)return;
  if(worker)worker.playWaveUntil=elapsed+2.5;
  playReactions.push({worker,site,at:elapsed});
  if(playReactions.length>12)playReactions.shift();
}
function drawCityPlayReactions(){
  playReactions=playReactions.filter(p=>elapsed-p.at<2.5);
  for(const p of playReactions){
    const age=elapsed-p.at,x=p.worker?p.worker.x:p.site.x+p.site.size/2;
    const y=(p.worker?p.worker.y-35:laneFloor(p.site.lane)-p.site.size)-age*12;
    const colors=ISLAND?['#ffdf76','#f792a7','#fff2c4']:SLATE?['#c4efff','#ffcf71','#f4f4e3']:MEDIEVAL?['#f5d16f','#f39877','#fff0b0']:NINETIES?['#ff88b4','#80e4db','#ffdd75']:['#fff17b','#ff997d','#f7f0d7'];
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5+age,dist=5+age*7,px=x+Math.cos(angle)*dist,py=y+Math.sin(angle)*dist*.55;
      const color=colors[i%colors.length];
      if(MEDIEVAL&&medievalSprite(ctx,'spark',px,py+6,12))continue;
      if(ISLAND){box(px-3,py-1,7,3,color);box(px-1,py-3,3,7,color);box(px-1,py-1,3,3,'#f8cb56');}
      else if(NINETIES){box(px,py-4,2,7,color);box(px,py-4,4,2,color);box(px-3,py+1,4,3,color);}
      else if(SLATE){box(px-2,py-2,4,4,color);box(px-1,py-5,2,10,color);}
      else{box(px-1,py-3,3,7,color);box(px-3,py-1,7,3,color);}
    }
  }
}
const roofFlowers=new Map();
const WINDOW_BUILDING_STEP_MS=1750;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const rnd=(a,b)=>a+Math.random()*(b-a);
const box=(x,y,w,h,c)=>{if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,Math.round(w*2)/2,Math.round(h*2)/2);};
const crewRoster=Array.from({length:CREW_SIZE},(_,i)=>({id:i,look:WORKER_LOOKS[i],scale:[.62,.68,.72,.64,.70][i],phase:'idle',t:0,x:0,y:0,fromX:0,fromY:0,toX:0,toY:0,onArrival:'build',dutyLeft:rnd(60,180),restLeft:0,hammerOffset:rnd(0,700),gait:rnd(0,Math.PI*2),restSite:-1}));
const startingWorkers=SLATE?3:1;
const workers=crewRoster.slice(0,startingWorkers);
function recruit(){
  if(NINETIES)return;
  const total=sites.filter(site=>site.completedOnce&&site.art!==window.FIELD_ART).length;
  const wanted=Math.min(CREW_SIZE,startingWorkers+Math.floor(total/2));
  while(workers.length<wanted){
    const w=crewRoster[workers.length];workers.push(w);
    w.x=W+12;w.y=ground();w.dutyLeft=rnd(60,180);w.phase='idle';
    if(activeSite>=0){const spot=crewSpot(sites[activeSite],w.id);walkTo(w,spot.x,spot.y,'build',spot.scale);}
  }
}
const roofKey=(ISLAND?'desktopcities.green_island.roofs.':SLATE_V2?'desktopcities.slate.v2.roofs.':SLATE?'desktopcities.slate.roofs.':NINETIES?'desktopcities.1990s.roofs.':MEDIEVAL?'desktopcities.medieval.roofs.':'petmeplease.roofs.')+(PREVIEW?'preview':'desktop');
let restoredRoofs=false, restartingTown=false;
function saveRoofs(){
  if(!restoredRoofs)return;
  const projects=windowProjects.slice();
  if(windowBuildTask)projects.push(windowBuildTask);
  const roofs=projects.map(p=>({windowId:p.windowId,b:p.b,buildings:p.buildings.filter(h=>h.step===MAX_STEP)})).filter(p=>p.buildings.length);
  try{sessionStorage.setItem(roofKey,JSON.stringify({roofs,ladders:finishedLadders}));}catch(_){}
}
function restoreRoofs(){
  if(restoredRoofs||!windows.length)return;
  restoredRoofs=true;
  try{
    const saved=JSON.parse(sessionStorage.getItem(roofKey)||'{}');
    if(SLATE_V2)return;
    windowProjects=(saved.roofs||[]).filter(p=>windows.some(w=>w.id===p.windowId&&w.b.every((v,i)=>v===p.b[i])));
    finishedLadders=(saved.ladders||[]).filter(l=>windowProjects.some(p=>p.windowId===l.windowId&&p.b[1]>=24));
    for(const ladder of finishedLadders){
      const win=windows.find(w=>w.id===ladder.windowId);
      if(win)plantRoof(win,windowProjects.filter(p=>p.windowId===win.id).flatMap(p=>p.buildings));
    }
  }catch(_){}
}
function roofExit(worker,bounds){
  if(SLATE&&Math.random()<.5&&startSlatePickup(worker,bounds))return;
  const roof=windows.find(win=>win.b.every((value,i)=>value===bounds[i]));
  const ladder=finishedLadders.find(item=>item.windowId===roof?.id);
  const nearestExit=MEDIEVAL||location.pathname.endsWith('/builders.html');
  const edges=[bounds[0]-12,bounds[2]+12].filter(x=>x>=8&&x<=W-8);
  const closest=edges.reduce((best,x)=>best===null||Math.abs(x-worker.x)<Math.abs(best-worker.x)?x:best,null);
  const ladderOnClosestSide=closest!==null&&ladder&&((closest<bounds[0])===(ladder.x<bounds[0]));
  const jumpFirst=nearestExit&&Math.random()<2/3;
  if(ladder&&!jumpFirst&&(!nearestExit||ladderOnClosestSide)&&(nearestExit||Math.random()>=.25)){
    worker.roofDescent={ladder,top:bounds[1]};
    worker.supportWindowId=roof.id;
    walkTo(worker,ladder.x+5,bounds[1]-2,'roofDescent',.52);
    return;
  }
  worker.groundTaskAfterJump=true;
  if(NINETIES)worker.periodFallHeight=periodScale.adult*periodScale.roof;
  worker.frontJump=supportsSprites&&ground()-worker.y>=24?(nearestExit?jumpFirst:pickForegroundFall()):undefined;
  if(worker.frontJump){
    worker.toY=worker.y;worker.phase="jump";worker.t=0;
    return;
  }
  const edge=nearestExit&&closest!==null?closest:edges.length?edges[Math.floor(Math.random()*edges.length)]:clamp(worker.x,8,W-8);
  walkTo(worker,edge,bounds[1]-2,'jump',.52);
}
let workBottomPixels=null;
function ground(){return Math.max(12,Math.min(H,workBottomPixels===null?H:workBottomPixels/dpr)-12);}
function laneFloor(lane){
  if(SLATE)return Math.max(18,ground()-[151,117,83,49,17][lane]);
  if(NINETIES)return Math.max(18,ground()-Math.min(580*periodFit(),H*.58)*[1,.73,.55,.24,0][lane]);
  return Math.max(18,H*.60+(ground()-H*.60)*(MEDIEVAL?[.22,.38,.56,.77,1]:[.27,.43,.62,.79,1])[lane]);}
function periodFit(){return Math.max(.25,Math.min(1,W/1260,H/960));}
function periodGroundDepth(y){
  return periodFit()*(.64+.36*clamp((y-laneFloor(0))/Math.max(1,ground()-laneFloor(0)),0,1));
}
function periodWorkerHeight(w){
  if(w.periodHeight!==undefined)return w.periodHeight;
  if(w.roofDescent){
    const {ladder,top}=w.roofDescent;
    const base=ladder.y+ladder.h;
    const q=clamp((w.y-top)/Math.max(1,base-top),0,1);
    return periodScale.adult*(periodScale.roof+(periodGroundDepth(base)-periodScale.roof)*q);
  }
  if(w.phase==="climb"||w.phase==="harvestClimb"){
    const roof=w.roofTree?.bounds?.[1]??w.toY;
    const base=w.roofTree?.ladder ? w.roofTree.ladder.y+w.roofTree.ladder.h : w.fromY;
    const q=clamp((base-w.y)/Math.max(1,base-roof),0,1);
    return periodScale.adult*(periodGroundDepth(base)*(1-q)+periodScale.roof*q);
  }
  if(w.phase==="fall"&&w.periodFallHeight){
    const target=w.detour?.returning?w.detour.lowerBounds[1]:ground();
    const q=clamp((w.y-w.fromY)/Math.max(1,target-w.fromY),0,1);
    const end=w.detour?.returning?periodScale.adult*periodScale.roof:periodScale.adult*periodGroundDepth(target);
    return w.periodFallHeight+(end-w.periodFallHeight)*q;
  }
  if(w.phase==="jump"||w.phase==="windowBuild"||w.phase==="roofChop"||(w.phase==="walk"&&["windowBuild","roofChop","roofLanding","jump"].includes(w.onArrival)))
    return periodScale.adult*periodScale.roof;
  return periodScale.adult*periodGroundDepth(w.y);
}
function grassBack(){return Math.max(0,laneFloor(NINETIES?1:0)-Math.min(NINETIES?116*periodFit():36,ground()*.085));}
function activeWorkY(site){return laneFloor(site.lane)-Math.max(12,site.size*.16);}
function crewSpot(site,index){return{x:site.x+site.size/2+(index%5-2)*(SLATE_V2?23:15),y:SLATE?ground()-(SLATE_V2?10:2):activeWorkY(site),scale:SLATE?.70:.60+site.lane*.07};}
function loadState(){try{const s=JSON.parse(localStorage.getItem(cityKey)||'null');if(s&&Array.isArray(s.sites)&&s.sites.length>0){cityBorn=Number(s.cityBorn)||Date.now();return s.sites;}}catch(_){}return null;}
function saveState(){try{localStorage.setItem(cityKey,JSON.stringify({cityBorn,sites:sites.map(s=>({id:s.art.id,x:s.x,lane:s.lane,step:s.step,clock:s.clock,completedOnce:s.completedOnce,decayDelay:s.decayDelay,decayClock:s.decayClock,familyAge:s.familyAge}))}));}catch(_){}}
function periodLot(art,fieldIndex=0){
  const index=window.NINETIES_ART.indexOf(art);
  const field=art===window.FIELD_ART;
  const warehouse=art.id==="warehouse";
  const lane=field?3:warehouse||art.id==="bungalow"?1:art.home?2:4;
  const offset=field?(fieldIndex===0?-1.12:1.12):warehouse?.72:[-1,-.57,0,.57,1][index];
  const pitch=Math.min(376*periodFit(),W/3.4);
  const size=Math.min((field?280:172)*DEPTH_SCALE[lane],pitch-10);
  const center=clamp(W*.5+offset*pitch,size/2+4,W-size/2-4);
  return {lane,size,x:center-size/2,y:laneFloor(lane)-size,tile:size/64};
}
function arrangePeriodLots(){
  if(!NINETIES)return;
  let fields=0;
  for(const site of sites)Object.assign(site,periodLot(site.art,site.art===window.FIELD_ART?fields++:0));
}
function spaceMedievalLots(){
  for(let lane=0;lane<5;lane++){
    const row=sites.filter(site=>site.lane===lane).sort((a,b)=>a.x-b.x);
    if(!row.some((site,i)=>i>0&&site.x<row[i-1].x+row[i-1].size+12))continue;
    const total=row.reduce((sum,site)=>sum+site.size,0);
    const gap=Math.min(12,(W-total)/(row.length-1));
    let x=clamp(row[0].x,0,Math.max(0,W-total-gap*(row.length-1)));
    for(const site of row){
      site.x=clamp(x,0,Math.max(0,W-site.size));
      x+=site.size+gap;
    }
  }
}
function placeSites(saved){
  const byId=new Map([...window.BUILDING_ART,...window.CIVIC_ART,window.FIELD_ART].map(a=>[a.id,a]));
  if(saved){
    const restored=saved.map(s=>{const savedLane=clamp(Number(s.lane)|0,0,4),lane=SLATE?Math.round(savedLane/2)*2:savedLane,size=SIZE*DEPTH_SCALE[lane]*(s.id==="field"?2:1),step=clamp(Number(s.step)|0,1,MAX_STEP);return{art:byId.get(s.id),lane,size,tile:TILE*DEPTH_SCALE[lane],x:clamp(Number(s.x)||0,0,Math.max(0,W-size)),y:laneFloor(lane)-size,step,clock:clamp(Number(s.clock)||0,0,STEP_MS),familyAge:Math.max(0,Number(s.familyAge)||0),completedOnce:!!s.completedOnce||step===MAX_STEP,decayDelay:Math.max(0,Number(s.decayDelay)||0),decayClock:clamp(Number(s.decayClock)||0,0,DECAY_LAYER_MS)};});
    if(restored.every(s=>s.art))sites=restored;
  }
  if(!sites.length){
    const arts=[(NINETIES||SLATE)?window.BUILDING_ART[0]:window.CIVIC_ART[0]];
    const lanes=(SLATE?[0,2,4]:[0,1,2,3,4]).sort(()=>Math.random()-.5),xs=Array(5).fill(0);
    for(let lane=0;lane<5;lane++){
      const ids=lanes.map((n,i)=>n===lane?i:-1).filter(i=>i>=0),size=SIZE*DEPTH_SCALE[lane],maxX=Math.max(0,W-size);
      if(ids.length===1)xs[ids[0]]=rnd(0,maxX);
      else ids.forEach((id,j)=>{const base=maxX*j/(ids.length-1),jitter=Math.min(34,maxX/(ids.length*4));xs[id]=clamp(base+rnd(-jitter,jitter),0,maxX);});
    }
    sites=arts.map((art,i)=>{const lane=lanes[i],size=SIZE*DEPTH_SCALE[lane];return{art,lane,size,tile:TILE*DEPTH_SCALE[lane],x:xs[i],y:laneFloor(lane)-size,step:1,clock:0,completedOnce:false,decayDelay:0,decayClock:0};});saveState();
  }
  if(saved){
    const unfinished=sites.filter(site=>site.step<MAX_STEP).sort((a,b)=>b.step-a.step||b.clock-a.clock);
    const keep=new Set(unfinished.slice(0,2));
    sites=sites.filter(site=>site.step===MAX_STEP||keep.has(site));
    if(MEDIEVAL)spaceMedievalLots();
    saveState();
  }
  sites.forEach(s=>{s.x=clamp(s.x,0,Math.max(0,W-s.size));s.y=laneFloor(s.lane)-s.size;});
  arrangePeriodLots();
  activeSite=sites.findIndex(s=>s.step<MAX_STEP);
}
function constructionSlots(){
  const groundJobs=sites.filter(site=>site.step<MAX_STEP).length;
  const roofJobs=(windowBuildTask?.buildings||ladderJob?.buildings||[]).filter(h=>h.step<MAX_STEP).length;
  return Math.max(0,2-groundJobs-roofJobs-(bridgeJob?.transfer?1:0));
}
function addCityBuilding(){
  if(!constructionSlots()||sites.some(site=>site.step<MAX_STEP))return false;
  if(sites.length>=(NINETIES?8:SLATE?12:MAX_CITY_SITES))return false;
  if(NINETIES){
    const fields=sites.filter(site=>site.art===window.FIELD_ART).length;
    const warehouse=window.CIVIC_ART[0];
    let art;
    if(!sites.some(site=>site.art===warehouse)&&sites.length>=2)art=warehouse;
    else if(sites.length>=4&&fields<2&&sites.length%2===0)art=window.FIELD_ART;
    else art=window.NINETIES_ART.find(design=>!sites.some(site=>site.art===design))||(fields<2?window.FIELD_ART:null);
    if(!art)return false;
    sites.push({art,...periodLot(art,fields),step:1,clock:0,completedOnce:false,decayDelay:0,decayClock:0});
    saveState();
    return true;
  }
  const fieldCount=sites.filter(site=>site.art===window.FIELD_ART).length;
  const farm=!SLATE&&sites.length>=6&&fieldCount<Math.floor(sites.length/6);
  const lanes=(SLATE?[0,2,4]:farm?[1,3,0,2,4]:[0,1,2,3,4]).sort((a,b)=>farm?(b%2-a%2)||Math.random()-.5:Math.random()-.5);
  for(const lane of lanes){
    const field=farm&&lane%2===1;
    const size=SIZE*DEPTH_SCALE[lane]*(field?2:1),maxX=Math.max(0,W-size);
    for(let attempt=0;attempt<100;attempt++){
      const x=rnd(0,maxX),overlap=sites.some(s=>s.lane===lane&&x<s.x+s.size+12&&x+size+12>s.x);
      if(overlap)continue;
      const designs=window.BUILDING_ART;
      const missingShop=designs.find(a=>window.SHOP_IDS.includes(a.id)&&!sites.some(s=>s.art.id===a.id));
      const civic=window.CIVIC_ART.find(art=>!sites.some(site=>site.art===art));
      const art=civic||(field?window.FIELD_ART:sites.length%3===0&&missingShop?missingShop:designs[Math.floor(Math.random()*designs.length)]);
      sites.push({art,lane,size,tile:TILE*DEPTH_SCALE[lane],x,y:laneFloor(lane)-size,step:1,clock:0,completedOnce:false,decayDelay:0,decayClock:0});saveState();return true;
    }
  }
  return false;
}
let limitedMemory=false, renderScale=1;
let citySlide=null,nextDeparture=95,fullSince=null;
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
function updateCityLife(){
  if(citySlide){
    const age=Date.now()-citySlide.started;
    if(citySlide.swapped){if(age>=2600)citySlide=null;return;}
    if(!reducedMotion.matches&&age<1300)return;
    if(reducedMotion.matches)citySlide=null;else citySlide.swapped=true;
    fullSince=null;cityBorn=Date.now();
    if(SLATE_V2&&!ISLAND)resetSlateAirport(supportsFlights?foregroundSlateFlight:undefined);
    windowProjects=[];finishedLadders=[];windowBridges=[];roofFlowers.clear();saveRoofs();
    for(const worker of workers){worker.roofDescent=null;worker.detour=null;worker.periodFallHeight=null;worker.phase="idle";}
    clearFrontWorkers();
    workers.splice(startingWorkers);
    windowBuildTask=null;ladderJob=null;bridgeJob=null;
    for(const tree of trees)tree.owner=null;
    paths.length=0;
    for(const worker of workers){
      worker.tree=null;worker.roofTree=null;worker.supportWindowId=null;worker.pathJob=null;worker.slateFlight=null;
      worker.carrying=false;worker.noRoofUntil=0;worker.dutyLeft=rnd(60,180);
    }
    sites=[];placeSites(null);saveState();
    for(const worker of workers){
      if(worker.supportWindowId||worker.roofTree||worker.tree||worker.phase==='fall'||worker.phase==='jump')continue;
      worker.x=W+18;worker.y=ground();
      const spot=crewSpot(sites[activeSite],worker.id);
      walkTo(worker,spot.x,spot.y,'build',spot.scale);
    }
    return;
  }
  if(Date.now()-cityBorn>=resetMinutes*60000){
    citySlide={started:Date.now(),swapped:false};return;
  }
  if(!overMemoryTarget&&sites.length>=5&&sites.every(site=>site.completedOnce)){
    if(activeSite<0&&addCityBuilding())sendCrewTo(nextProject());
    if(sites.length>=(NINETIES?8:SLATE?12:MAX_CITY_SITES)&&!fullSince)fullSince=Date.now();
  }
  if(elapsed<nextDeparture)return;
  nextDeparture=elapsed+rnd(85,160);
  const available=workers.filter(w=>w.phase==='build'||w.phase==='idle');
  if(available.length<2)return;
  const worker=available[Math.floor(Math.random()*available.length)];
  walkTo(worker,Math.random()<.5?-24:W+24,ground(),'away',.60);
}
function sizeCanvas(){
  renderScale=limitedMemory?Math.min(dpr,1,1280/Math.max(1,W)):dpr;
  cv.width=Math.max(1,Math.round(W*renderScale));
  cv.height=Math.max(1,Math.round(H*renderScale));
  ctx.imageSmoothingEnabled=false;
}
function queueClimb(w,task){
  const ladder=finishedLadders.find(l=>l.windowId===task.windowId);
  const departure=Math.max(elapsed,task.nextClimb||elapsed);
  task.nextClimb=departure+rnd(.45,1.1);
  w.phase='climb';
  w.t=elapsed-departure;
  w.fromX=w.x;
  w.fromY=w.y;
  w.toX=ladder.x+5;
  w.toY=task.b[1]-2;
  w.climbDuration=Math.max(1,Math.abs(w.toY-w.y)/rnd(34,48));
}
function resize(){
  const hadSites=sites.length>0;dpr=window.devicePixelRatio||1;W=innerWidth;H=innerHeight;
  sizeCanvas();
  if(!hadSites)placeSites(loadState());
  else{arrangePeriodLots();sites.forEach(s=>{s.x=clamp(s.x,0,Math.max(0,W-s.size));s.y=laneFloor(s.lane)-s.size;});if(MEDIEVAL)spaceMedievalLots();if(activeSite>=0)sendCrewTo(activeSite);saveState();}
}
function drawSky(t){
  if(SLATE)return;
  if(NINETIES){drawPeriodClouds(ctx,t,W,H);drawPeriodBirds(ctx,t,W,grassBack());return;}
  for(let i=0;!NINETIES&&i<5;i++){
    const x=((t*(.004+i*.001)+i*233)%(W+140))-100,y=23+i*26;
    if(MEDIEVAL){
      const center=x+34,bottom=y+19;
      const roofs=windowBuildTask?[...windowProjects,windowBuildTask]:windowProjects;
      let opacity=1;
      for(const {b} of roofs){
        if(bottom<b[1]-65||bottom-76>b[1])continue;
        const distance=Math.max(0,b[0]-center-72,center-72-b[2]);
        opacity=Math.min(opacity,clamp(distance/45,0,1));
      }
      ctx.save();ctx.globalAlpha*=opacity;
      const drawn=medievalSprite(ctx,'cloud',center,bottom,144);
      ctx.restore();
      if(drawn)continue;
    }
    box(x,y+7,65,8,'#c7dfdf');box(x+10,y+3,40,10,'#e4efeb');
    box(x+19,y,22,8,'#f2f5ee');box(x+54,y+8,22,5,'#e4efeb');
  }
  for(let i=0;i<7;i++){
    const distance=((t*.037+(i%4)*31)%(W+260))-130;
    const x=i<4?distance:W-distance,y=18+((i*.173+Math.floor((t*.037+i*31)/(W+260))*.217)%1)*Math.max(1,ground()-40)+Math.sin(t*.002+i)*7;
    if(MEDIEVAL){
      const frame=Math.floor((t+i*57)/95)%4;
      drawMedievalBird(ctx,x,y+(frame===2?1:0),i<4?1:-1,frame);
      continue;
    }
    const wing=Math.sin(t*.013+i)>0?-3:2;
    box(x-4,y+wing,3,2,'#536c79');box(x-1,y,3,2,'#536c79');box(x+2,y+wing,3,2,'#536c79');
    box(x-1,y,3,1,'#acbfc6');box(x+(i<4?3:-4),y+1,1,1,'#d2a666');
  }
}
function drawBackground(t){
  if(SLATE){
    drawSlateBackdrop(ctx,W,H,ground(),t,layer=>laneFloor(layer*2),lane=>{
      for(const site of sites)if(site.lane===lane)drawSite(site,t);
    });
    return;
  }
  box(0,0,W,H,COLORS.sky);box(0,grassBack(),W,H-grassBack(),MEDIEVAL?'#9eae79':'#a8c98c');box(0,Math.max(grassBack(),H*.72),W,H*.12,MEDIEVAL?'#8f9c68':COLORS.far);box(0,Math.max(grassBack(),H*.81),W,H*.12,COLORS.hill);box(0,H*.88,W,H*.12,COLORS.grass);box(0,ground()-3,W,8,COLORS.dirt);box(0,ground()+4,W,8,COLORS.dirtDark);
  if(MEDIEVAL){
    const floor=ground()-3;
    const bands=[['meadow',grassBack(),H*.72],['hillside',H*.72,H*.88],['foregroundGrass',H*.88,floor]];
    for(const [key,top,bottom] of bands){
      const start=Math.max(grassBack(),top),end=Math.min(bottom,floor);
      if(end>start)medievalSprite(ctx,key,W/2,end,W,end-start);
    }
  }
  if(NINETIES){
    drawPeriodSky(ctx,W,grassBack());
    drawPeriodGrass(ctx,W,grassBack(),ground()-3);
  }
  const drift=(t*.012)%(W+90);for(let i=0;!NINETIES&&!MEDIEVAL&&i<3;i++){const x=((i*W/3+drift)%(W+90))-45,y=18+(i%2)*18;box(x+8,y,34,8,'#e7f1eb');box(x,y+8,50,8,'#f5f5e9');box(x+12,y+16,32,6,'#d8e8e2');}
  for(let x=8;!NINETIES&&x<W;x+=18){const y=ground()-7-(x*13%7);box(x,y,2,4+(x%3),COLORS.grassDark);}
  if(NINETIES){drawPeriodStreets();return;}
  // Three receding ground terraces give the town distinct building lanes.
  const shades=[['#9b9b68','#75794d'],['#b68d59','#86633f'],['#c59a61','#8e6942'],['#d0a56a','#966a46']];
  for(let lane=0;lane<5;lane++){
    if(lane%2)continue;
    const floor=laneFloor(lane),c=NINETIES?["#afa18a","#746f64"]:shades[lane/2];box(0,floor-5,W,5,c[0]);box(0,floor,W,4,c[1]);
    const spacing=lane===0?96:lane===1?72:54,offset=(lane*17)%spacing;
    for(let x=offset;x<W;x+=spacing){box(x,floor-9,2,3,lane===0?'#a9b27a':'#9b8153');box(x+5,floor-8,1,2,'#e1c88e');}
  }
}
function drawPeriodStreets(){
  const roadLeft=Math.max(0,W/2-Math.min(652*periodFit(),W*.44));
  const roadWidth=W-2*roadLeft;
  for(const lane of [1,2,4]){
    const y=laneFloor(lane);
    box(roadLeft,y-2,roadWidth,9,'#b6a48c');
    box(roadLeft,y+5,roadWidth,2,'#766f6b');
    box(roadLeft,y+7,roadWidth,lane===4?8:15,'#55565e');
    for(let x=roadLeft+11;x<roadLeft+roadWidth-10;x+=19){
      box(x,y,1,4,'#8f827b');box(x,y+1,12,1,'#cfc0a4');
      if(lane===2)box(x,y+14,8,1,'#c7ad80');
    }
    for(const lot of window.NINETIES_ART.map(periodLot).filter(lot=>lot.lane===lane)){
      const center=lot.x+lot.size*.5;
      for(let i=0;i<3;i++){
        box(center-7+i%2,y-16+i*4,15,3,"#bead8c");
        box(center-6+i%2,y-16+i*4,12,1,"#d3c0a0");
      }
      box(lot.x+lot.size*.18,y-6,lot.size*.64,5,'#a29787');
      box(lot.x+lot.size*.23,y-5,lot.size*.54,1,'#cbbba0');
    }
  }
}
const crops=[
  ['wheat','#d7b455'],['carrots','#ed874e'],['cabbage','#8fc683'],
  ['corn','#f2db6e'],['strawberries','#dc5c68']
];
function siteSeed(site){return Math.floor(site.x*16)+site.lane*97;}
function drawField(site){
  const y=laneFloor(site.lane),x=site.x,width=site.size;
  const crop=crops[Math.abs(siteSeed(site))%crops.length];
  if(MEDIEVAL&&site.step>=4&&medievalAtlas.complete&&medievalAtlas.naturalWidth){
    const [, ,sw,sh]=medievalFrames[crop[0]];
    const height=62,tileWidth=height*sw/sh;
    ctx.save();ctx.beginPath();ctx.rect(x,y-height,width,height);ctx.clip();
    for(let offset=0;offset<width;offset+=tileWidth){
      medievalSprite(ctx,crop[0],x+offset+tileWidth/2,y,tileWidth,height);
    }
    ctx.restore();return;
  }
  if(MEDIEVAL&&site.step<4&&medievalEffectAtlas.complete&&medievalEffectAtlas.naturalWidth){
    ctx.save();ctx.beginPath();ctx.rect(x,y-76,width*site.step/3,76);ctx.clip();
    const tileWidth=74*288/139;
    for(let offset=0;offset<width;offset+=tileWidth)medievalSprite(ctx,'plot',x+offset+tileWidth/2,y,tileWidth,74);
    ctx.restore();return;
  }
  box(x,y-37,width,38,'#8d6547');
  for(let row=0;row<6;row++){
    const yy=y-35+row*6;
    box(x,yy,width*site.step/MAX_STEP,3,'#bb915e');
    if(site.step>=4)for(let dx=6;dx<width-4;dx+=10){
      const height=2+Math.min(3,site.step-3);
      box(x+dx,yy-height,2,height,'#549359');
      box(x+dx-1,yy-height,3,2,crop[1]);
    }
  }
}
function drawPeriodTractor(x,y,direction,plowing){
  ctx.save();ctx.translate(x,y);ctx.scale(direction,1);
  const roll=plowing?Math.floor(elapsed*8)%3:0;
  box(-15,-10,30,5,'#6c5140');box(-12,-15,25,7,'#a25745');box(7,-14,8,5,'#d07e50');
  box(-10,-23,11,10,'#705950');box(-8,-21,7,6,'#acc5bf');box(-9,-24,11,2,'#cf9166');
  box(5,-21,2,7,'#4a4548');box(13,-12,2,2,'#f3d998');
  box(-13,-10,11,10,'#393941');box(5,-7,8,7,'#393941');
  box(-10,-8+roll,5,4,'#a59b80');box(7,-5+roll/2,4,3,'#a59b80');
  if(plowing){box(-24,-4,11,2,'#7e7470');box(-23,-2,4,2,'#9a7656');}
  ctx.restore();
}
function drawVillage(){
  if(SLATE)return;
  const ready=sites.filter(site=>site.completedOnce);
  const homes=ready.filter(site=>window.BUILDING_ART.includes(site.art)&&(NINETIES?site.art.home:!window.SHOP_IDS.includes(site.art.id)));
  const shops=ready.filter(site=>(NINETIES?!site.art.home&&window.BUILDING_ART.includes(site.art):window.SHOP_IDS.includes(site.art.id)));
  const fields=ready.filter(site=>site.art===window.FIELD_ART);
  const plowHands=[];
  for(let i=0;i<fields.length;i++){
    const field=fields[i],progress=(elapsed*.025+i*.33)%2;
    const x=field.x+12+(progress<1?progress:2-progress)*(field.size-24),y=laneFloor(field.lane)-7;
    const dir=progress<1?1:-1;
    const horseResting=night>.33&&!(forcedDark??darkTheme.matches);
    const plowing=!horseResting&&i<homes.length&&Math.floor(elapsed/40+i)%2===0;
    const stable=homes.length?homes[i%homes.length]:null;
    const horseX=horseResting&&stable?stable.x+stable.size*.8:plowing?x:field.x+field.size-14;
    const horseY=horseResting&&stable?laneFloor(stable.lane):y;
    if(NINETIES){
      drawPeriodTractor(horseX,horseY,dir,plowing);
      if(plowing)plowHands.push(i);
      continue;
    }
    if(MEDIEVAL&&medievalSprite(ctx,plowing?'plow':'horse',horseX,horseY,plowing?102:68,undefined,dir<0)){
      if(plowing)plowHands.push(i);
      continue;
    }
    box(horseX-8,horseY-10,15,7,'#986241');box(horseX+dir*6-2,horseY-15,6,8,'#b17a50');
    box(horseX-6,horseY-4,2,5,'#604435');box(horseX+4,horseY-4,2,5,'#604435');
    box(horseX-6,horseY-9,11,2,'#bc895e');
    box(horseX+dir*5-1,horseY-17,2,4,'#654332');
    box(horseX+dir*7,horseY-12,1,1,'#392e29');
    box(horseX-dir*9,horseY-8,2,6,'#654332');
    if(plowing)box(horseX-4,horseY-10,6,4,'#ba7854');
    if(plowing){box(x-dir*15,y-2,9,2,'#7b7062');drawVillager(x-dir*19,y+1,i,false,false,dir);plowHands.push(i);}
  }
  homes.forEach((home,i)=>{
    const seed=Math.abs(siteSeed(home)),count=1+seed%2;
    for(let j=plowHands.includes(i)?1:0;j<count;j++){
      const id=seed+j;
      const period=(elapsed+id%43)%100;
      const destination=period<50?shops[id%Math.max(1,shops.length)]:fields[id%Math.max(1,fields.length)];
      const phase=period%50;
      const travel=clamp(Math.min(phase,50-phase)/18,0,1);
      const from=home.x+home.size*.5+j*6;
      const to=destination?destination.x+destination.size*.5:from+Math.sin(elapsed*.09+id)*18;
      const y=laneFloor(home.lane)+5,targetY=destination?laneFloor(destination.lane)+5:y;
      if(!destination||destination.art===window.FIELD_ART||travel<1){
        const travelRate=phase<18?1/18:phase>32?-1/18:0;
        const wanderRate=destination?0:Math.cos(elapsed*.09+id)*18*.09;
        const movement=(to-from)*travelRate+travel*wanderRate;
        const direction=(movement||((to-from)*(phase<25?1:-1)))<0?-1:1;
        drawVillager(from+(to-from)*travel,y+(targetY-y)*travel,id,j===1,false,direction);
      }
      if(destination?.art===window.FIELD_ART&&travel===1){
        const swing=Math.sin(elapsed*5+id)>0;
        box(to+4,targetY-(swing?12:6),2,6,"#815c40");
        box(to+3,targetY-(swing?13:1),5,2,"#aeb4a7");
      }
    }
    if(count===2&&(home.familyAge||0)>=300){
      const wander=elapsed*.36+seed;
      drawVillager(home.x+home.size*.64+Math.sin(wander)*12,laneFloor(home.lane)+7,seed+2,false,true,Math.cos(wander)<0?-1:1);
    }
    if(NINETIES||i%2===1){
      const sleeping=night>.33&&!(forcedDark??darkTheme.matches);
      const wander=elapsed*.18+i,dir=sleeping?1:Math.cos(wander)>=0?1:-1;
      const x=home.x+home.size*.5+(sleeping?12:Math.sin(wander)*(NINETIES?42:32));
      const y=laneFloor(home.lane)+(sleeping?2:(NINETIES?16:8)+Math.sin(wander*.63+i)*7);
      ctx.save();ctx.translate(x,y);ctx.scale(dir, sleeping?.68:1);
      const cat=NINETIES?i%2===1:seed%2===0;
      if(NINETIES){drawPeriodPet(box,cat,elapsed,sleeping,ctx,periodFit()*DEPTH_SCALE[home.lane]);ctx.restore();return;}
      if(MEDIEVAL&&medievalSprite(ctx,sleeping?(cat?'sleepCat':'sleepDog'):(cat?'cat':'dog'),0,0,34)){ctx.restore();return;}
      box(-4,-5,9,4,cat?'#d8b58e':'#a87a57');
      box(3,-7,4,5,cat?'#ecd0ad':'#c99c71');box(4,-9,2,3,'#7c5845');
      box(-7,-7,3,2,'#7c5845');box(-3,-2,2,2,'#6c5041');box(3,-2,2,2,'#6c5041');
      box(5,-5,1,1,'#3c3029');box(6,-3,2,1,'#60453d');
      box(-2,-5,3,2,cat?'#906954':'#d6aa82');
      if(sleeping)box(-1,-11,3,1,'#ebe3c8');
      ctx.restore();
    }
  });
}
function drawVillager(x,y,id,woman=false,child=false,direction=1){
  if(NINETIES){
    const type=id%3;
    drawNinetiesWorker({x,y,periodHeight:(child?periodScale.child:periodScale.adult)*periodGroundDepth(y),phase:'walk',gait:id%6,civilian:true,longHair:woman,child,
      coat:['#775982','#a25263','#4c6992'][type],trim:['#cf9db6','#e1ab72','#8db6a6'][type],
      hair:['#432f35','#65402f','#392c26'][type],skin:['#d99b79','#a86c50','#bb8262'][type],
      light:['#f4c7a4','#d3946d','#dfa280'][type]},elapsed*1000,box,ctx);
    return;
  }
  ctx.save();
  if(MEDIEVAL&&medievalSprite(ctx,child?'child':woman?'longHair':'villager',x,Math.max(laneFloor(0)+5,y),child?28:40,undefined,direction<0)){ctx.restore();return;}
  ctx.translate(x,Math.max(laneFloor(0)+5,y));
  const scale=child?1:1.45;
  ctx.scale(MEDIEVAL?scale*direction:scale,scale);x=0;y=0;
  const colors=['#b87e9d','#61999a','#bd8255','#818dbc'];
  const stride=Math.floor(elapsed*5+id)%2;
  box(x-2,y-14,5,3,'#6c4a38');box(x-2,y-11,5,4,'#e4b78b');
  if(woman){box(x-4,y-12,2,7,'#6c4a38');box(x+3,y-12,2,7,'#6c4a38');}
  box(x-3,y-7,7,4,colors[id%colors.length]);
  box(x-2-stride,y-3,2,3,'#505465');box(x+1+stride,y-3,2,3,'#505465');
  ctx.restore();
}
function artFoot(art){return Math.max(...art.steps[0].map(r=>r[1]+r[3]));}
function slateDepthPaint(site){
  if(!SLATE_V2||site.lane>=4)return box;
  const amount=site.lane===0?.54:.30;
  const mixColor=color=>{
    if(!/^#[0-9a-f]{6}$/i.test(color))return color;
    const channels=color.slice(1).match(/../g);
    return "#"+channels.map((n,i)=>Math.round(parseInt(n,16)*(1-amount)+[167,181,201][i]*amount).toString(16).padStart(2,"0")).join("");
  };
  return (x,y,w,h,color)=>box(x,y,w,h,mixColor(color));
}
function drawSite(s,t=0){
  if(s.art===window.FIELD_ART){drawField(s);return;}
  const paint=slateDepthPaint(s);
  const a=s.art,p=a.palette,active=sites[activeSite]===s;
  const floor=laneFloor(s.lane),tile=s.tile*artScale,size=s.size;
  const baseY=floor-artFoot(a)*tile;
  if(MEDIEVAL&&medievalBuilding(ctx,a,s.x,floor,size,s.step))return;
  box(s.x+size*.10,floor-8,size*.80,8,'rgba(50,62,60,.2)');
  if(active&&s.step<MAX_STEP&&SLATE)drawSlateCrane(paint,s.x,floor,SLATE_V2?size*.74:size,(s.step+s.clock/STEP_MS)/MAX_STEP,t);
  if(SLATE_V2){
    const decaying=!active&&s.completedOnce&&s.step>1&&s.decayDelay<=0;
    const stage=decaying?s.step-1:s.step;
    const progress=decaying?clamp(1-s.decayClock/DECAY_LAYER_MS,0,1):active?clamp(s.clock/STEP_MS,0,1):0;
    drawSlateConstruction(box,a,s.x,floor,tile,s.lane,stage,progress);
    return;
  }
  if(active&&s.step<MAX_STEP&&!NINETIES&&!SLATE){
    const top=floor-size*.60,left=s.x-size*.13,right=s.x+size+size*.08,workY=activeWorkY(s);
    box(left,top,3,floor-top,COLORS.woodDark);box(right,top,3,floor-top,COLORS.woodDark);
    box(left,workY,right-left+3,3,COLORS.woodLight);
    for(let yy=top+18;yy<workY-12;yy+=Math.max(16,size*.16))box(left,yy,right-left+3,2,COLORS.woodLight);
  }
  if(NINETIES&&drawPeriodBuilding(ctx,a,s.x,floor,size,(s.step+(active?s.clock/STEP_MS:0))/MAX_STEP)){
    if(active&&s.step<MAX_STEP)drawPeriodScaffold(s.x,floor,size);
    return;
  }
  const decaying=!active&&s.completedOnce&&s.step>1&&s.decayDelay<=0;
  const fullSteps=decaying?s.step-1:s.step;
  // The 32x32 blueprint scales down with depth to make a larger city fit the desktop.
  for(let i=0;i<fullSteps;i++)for(const [x,y,w,h,color] of a.steps[i])paint(s.x+x*tile,baseY+y*tile,w*tile,h*tile,p[color]);
  if(decaying){
    const remain=1-s.decayClock/DECAY_LAYER_MS,layer=a.steps[s.step-1];
    for(const [x,y,w,h,color] of layer){const visible=Math.floor(h*remain);if(visible>0)paint(s.x+x*tile,baseY+(y+h-visible)*tile,w*tile,visible*tile,p[color]);}
  }
  if(active&&s.step<MAX_STEP&&s.clock>0){
    const reveal=Math.floor((s.clock/STEP_MS)*(64/artScale)),layer=a.steps[s.step];
    for(const [x,y,w,h,color] of layer){const visible=clamp(y+h-(64/artScale-reveal),0,h);if(visible>0)paint(s.x+x*tile,baseY+(y+h-visible)*tile,w*tile,visible*tile,p[color]);}
  }
}
function drawIconScaffolds(){
  for(let i=0;i<icons.length&&i<40;i++){
    const ic=icons[i],x=ic.x,y=ic.y,w=ic.w,h=ic.h;
    if(w<5||h<5||x>W||y>H||x+w<0||y+h<0)continue;
    const step=clamp(Math.floor((elapsed-i*1.5)/12),0,6);if(step<1)continue;
    if(MEDIEVAL&&medievalEffectAtlas.complete&&medievalEffectAtlas.naturalWidth){
      ctx.save();ctx.globalAlpha*=.38+step*.1;
      medievalSprite(ctx,'scaffold',x+w/2,y+h+6,w+16,h+16);
      ctx.restore();continue;
    }
    box(x-3,y-3,w+6,3,COLORS.woodLight);box(x-3,y+h,w+6,3,COLORS.woodDark);
    if(step>=2){box(x-3,y,3,h,COLORS.woodDark);box(x+w,y,3,h,COLORS.woodDark);}
    if(step>=3)box(x-3,y+h*.48,w+6,2,COLORS.woodLight);
    if(step>=4)box(x+w/2-1,y+h+3,3,7,COLORS.woodLight);
    if(step>=5){box(x-6,y+h*.25,3,Math.max(4,h*.5),COLORS.woodLight);box(x+w+3,y+h*.25,3,Math.max(4,h*.5),COLORS.woodLight);}
    if(step>=6)box(x+w-2,y-7,3,4,COLORS.helmet);
  }
}
function walkTo(w,x,y,arrival,scale){w.trip=Math.max(.4,Math.hypot(x-w.x,y-w.y)/((w.carrying?27:arrival==='jump'?65:41)+w.id*2));w.phase='walk';w.t=0;w.fromX=w.x;w.fromY=w.y;w.toX=x;w.toY=y;w.onArrival=arrival;if(scale)w.scale=scale;}
function sendCrewTo(index){
  const oldSite=activeSite;activeSite=index;
  if(index<0){for(const w of workers)if(w.phase==='build'||(w.phase==='walk'&&w.onArrival==='build'))sendToRest(w);return;}
  workers.forEach((w,i)=>{if(w.phase==='build'||(w.phase==='walk'&&w.onArrival==='build')||(oldSite<0&&w.phase==='idle'&&w.dutyLeft>10)){const d=crewSpot(sites[index],i);walkTo(w,d.x,d.y,'build',d.scale);}});
}
function nextProject(){
  const repairs=sites.map((s,i)=>s.completedOnce&&s.step<MAX_STEP?i:-1).filter(i=>i>=0);
  const newBuilds=sites.map((s,i)=>!s.completedOnce&&s.step<MAX_STEP?i:-1).filter(i=>i>=0);
  const pool=repairs.length&&(!newBuilds.length||Math.random()<.55)?repairs:newBuilds.length?newBuilds:repairs;
  return pool.length?pool[Math.floor(Math.random()*pool.length)]:-1;
}
function sendToRest(w,sleep=false){
  w.supportWindowId=null;
  if(!sites.length){w.phase='idle';return;}
  const complete=sites.map((s,i)=>s.step===MAX_STEP&&i!==activeSite?i:-1).filter(i=>i>=0);
  const alternatives=sites.map((s,i)=>i!==activeSite?i:-1).filter(i=>i>=0),pool=complete.length?complete:alternatives.length?alternatives:sites.map((_,i)=>i);
  const index=pool[Math.floor(Math.random()*pool.length)],s=sites[index],spotX=s.x+s.size*((w.id%2)?0.82:0.18),spotY=SLATE?ground()-2:laneFloor(s.lane)-2;
  w.restSite=index;w.restLeft=sleep?rnd(28,48):rnd(12,23);w.newShift=true;walkTo(w,spotX,spotY,sleep?'sleep':'rest',.52+s.lane*.06);
}
const trees=Array.from({length:12},(_,i)=>({fraction:(i+.18+gardenRandom(i,7703)*.65)/12,lane:i%5,ready:0,owner:null}));
let lumber=0,nextLogging=3;
function depot(){return sites.find(s=>s.art.id==='warehouse'&&s.completedOnce);}
function gardenRandom(index,salt){
  let value=Math.imul(index+1,0x9e3779b1)^salt;
  value=Math.imul(value^(value>>>16),0x85ebca6b);
  value=Math.imul(value^(value>>>13),0xc2b2ae35);
  return ((value^(value>>>16))>>>0)/4294967296;
}
function drawGarden(){
  if(SLATE)return;
  const flowers=['#ffe293','#ec8d87','#faf1da','#c4a2de'];
  for(let i=0;i<Math.ceil(W/(NINETIES?15:MEDIEVAL?12:4));i++){
    const x=gardenRandom(i,91831)*W;
    const y=grassBack()+12+gardenRandom(i,651007)*Math.max(1,ground()-grassBack()-16);

    if(NINETIES&&[1,2,4].some(lane=>y>laneFloor(lane)-9&&y<laneFloor(lane)+20))continue;
    if(sites.some(site=>x>=site.x&&x<site.x+site.size&&Math.abs(y-laneFloor(site.lane))<10))continue;
    if(NINETIES){
      const plant=["tuft","shrub","daisy","lavender","pink-flower"][i%5];
      const height=periodScale[plant]*periodGroundDepth(y)*(.83+i%4*.08);
      if(drawPeriodPlant(ctx,plant,x,y,Math.min(height,y-grassBack())))continue;
    }
    if(MEDIEVAL&&medievalSprite(ctx,i%4===0?'roofShrub':'flowers',x,y,(11+i%6)*MEDIEVAL_SCALE))continue;
    const h=3+i%6;
    box(x,y-h,2,h,'#49794a');box(x-3,y-h+2,3,2,'#638e47');
    if(i%3===0){box(x-1,y-h-2,4,3,flowers[i%4]);box(x,y-h-1,1,1,'#fff1ba');}
    if(i%7===0)box(x-5,y-5,11,4,'#477c50');
  }
  for(const tree of trees){
    const x=tree.fraction*W,y=laneFloor(tree.lane)-3,h=Math.min(22+tree.lane*8,Math.max(5,y-grassBack()-14));
    if(NINETIES){
      if(y<=grassBack()+8||sites.some(site=>Math.abs(y-laneFloor(site.lane))<30&&x>site.x-17&&x<site.x+site.size+17))continue;
      if(elapsed>=tree.ready&&drawPeriodPlant(ctx,'tree',x,y,Math.min(periodScale.tree*periodFit()*DEPTH_SCALE[tree.lane],y-grassBack())))continue;
    }
    if(MEDIEVAL&&medievalSprite(ctx,elapsed>=tree.ready?'tree':'stump',x,y,(elapsed>=tree.ready?h*1.05:13)*MEDIEVAL_SCALE))continue;
    box(x-3,y-5,7,5,'#795134');
    if(elapsed<tree.ready)continue;
    box(x-2,y-h,5,h,'#895c39');box(x-12,y-h,25,10,'#396d46');
    box(x-9,y-h-9,19,14,'#51864e');box(x-5,y-h-14,12,9,'#78a35b');
    box(x-6,y-h-6,12,2,'#9cbd72');box(x+4,y-h+2,5,2,'#5b9251');
    box(x-1,y-9,1,6,'#bd8a58');
  }
}
function drawFountain(t){
  for(const site of sites){
    if(site.art.id!=="fountain"||site.step<MAX_STEP)continue;
    for(let i=0;i<8;i++){
      const q=((t/950+i/8)%1);
      const x=site.x+site.size/2+(i%2?1:-1)*(2+q*3);
      const y=MEDIEVAL?laneFloor(site.lane)-site.size*(.38-q*q*.30):site.y+site.size*(.36+q*q*.39);
      if(MEDIEVAL&&medievalSprite(ctx,'drop',x,y+4,5))continue;
      box(x,y,2,2,i%2?"#d5f8f4":"#88c8de");
    }
  }
}
function drawWarehouse(){
  const site=depot();if(!site)return;
  const x=site.x+site.size*.5,y=laneFloor(site.lane)-4;
  if(MEDIEVAL&&lumber>0&&medievalSprite(ctx,'timber',x+46,y,(16+Math.min(lumber,9))*MEDIEVAL_SCALE))return;
  for(let i=0;i<Math.min(lumber,9);i++)box(x+17+(i%3)*6,y-3-Math.floor(i/3)*4,6,3,'#ddb477');
}
function assignLogging(){
  if(!depot()||elapsed<nextLogging)return;
  nextLogging=elapsed+rnd(6,13);
  if(workers.filter(w=>w.tree).length>=2)return;
  const available=workers.filter(w=>!w.tree&&(w.phase==='build'||w.phase==='idle'));
  const grove=trees.filter(tree=>tree.owner===null&&elapsed>=tree.ready);
  if(!available.length||!grove.length)return false;
  const worker=available[Math.floor(Math.random()*available.length)];
  const tree=grove[Math.floor(Math.random()*grove.length)];
  tree.owner=worker.id;worker.tree=tree;
  walkTo(worker,tree.fraction*W-8,laneFloor(tree.lane)-3,'chop',.62);return true;
}
let nextPathJob=12;
const paths=[];
function assignPathJob(){
  if(SLATE||elapsed<nextPathJob||citySlide)return;
  nextPathJob=elapsed+rnd(14,24);
  if(workers.some(w=>w.pathJob))return;
  const crew=workers.filter(w=>w.phase==='build'||w.phase==='idle');
  if(!crew.length)return false;
  const candidates=sites.filter(site=>!paths.some(path=>path.site===site));
  if(!candidates.length)return;
  const site=candidates[Math.floor(Math.random()*candidates.length)];
  const worker=crew[Math.floor(Math.random()*crew.length)];
  const path={site,progress:0};
  paths.push(path);worker.pathJob=path;
  walkTo(worker,site.x+site.size*.5,laneFloor(site.lane),'pave',.62);return true;
}
function drawPaths(){
  for(const path of paths){
    const {site,progress}=path;
    const x=site.x+site.size*.5,y=laneFloor(site.lane);
    const end=laneFloor(Math.min(4,site.lane+1));
    const length=Math.max(16,end-y);
    if(MEDIEVAL&&medievalAtlas.complete&&medievalAtlas.naturalWidth){
      const built=length*progress;
      if(built>0){
        const roadWidth=44,tileHeight=roadWidth*medievalFrames.paving[3]/medievalFrames.paving[2];
        ctx.save();ctx.translate(x,y);ctx.transform(1,0,.175,1,0,0);
        ctx.beginPath();ctx.rect(-roadWidth/2,0,roadWidth,built);ctx.clip();
        for(let offset=0;offset<built;offset+=tileHeight)medievalSprite(ctx,'paving',0,offset+tileHeight,roadWidth,tileHeight);
        ctx.restore();
      }
      continue;
    }
    for(let i=0;i<Math.floor(length*progress/4);i++){
      const dx=Math.min(W-12,x+i*.7);
      box(dx-5,y+i*4,11,4,'#a88d63');
      box(dx-4+(i%2)*3,y+i*4,4,2,'#cebb92');
    }
  }
}
function startSlatePickup(worker,bounds){
  if(workers.some(w=>w.slateFlight))return false;
  const win=windows.find(w=>w.b.every((value,i)=>value===bounds[i]));
  if(!win||bounds[1]<48)return false;
  const buildings=windowProjects.filter(p=>p.windowId===win.id).flatMap(p=>p.buildings);
  const spots=[bounds[0]+25,bounds[2]-25,(bounds[0]+bounds[2])/2];
  const x=spots.find(x=>x>=24&&x<=W-24&&
    !buildings.some(b=>x+21>b.x&&x-21<b.x+ROOF_WIDTH)&&
    clearArea(Math.min(worker.x,x)-21,bounds[1]-34,Math.max(worker.x,x)+21,bounds[1],win.id));
  if(x===undefined)return false;
  const west=Math.random()<.5,edge=west?-70:W+70,airY=Math.max(20,bounds[1]-88);
  const travel=Math.max(8,Math.abs(edge-x)/105+3);
  worker.slateFlight={windowId:win.id,bounds:bounds.slice(),x,y:bounds[1],edge,west,airY,travel,started:elapsed,state:'approach'};
  worker.supportWindowId=win.id;
  walkTo(worker,x,bounds[1]-2,'waitForPickup',.52);
  return true;
}
function updateSlatePickup(worker){
  const flight=worker.slateFlight;
  if(!flight)return false;
  const age=elapsed-flight.started;
  if(flight.state==='approach'){
    if(!windows.some(w=>w.id===flight.windowId&&w.b.every((v,i)=>v===flight.bounds[i]))){
      worker.slateFlight=null;worker.phase='fall';worker.t=0;worker.fromX=worker.x;worker.fromY=worker.y;
      worker.groundTaskAfterJump=true;
      return true;
    }
    if(age>=flight.travel&&worker.phase==='waitForPickup'){
      flight.state='depart';flight.started=elapsed;
      worker.phase='inHelicopter';worker.supportWindowId=null;
      return true;
    }
    return worker.phase==='waitForPickup';
  }
  if(flight.state==='depart'&&age>=flight.travel){
    flight.state='away';flight.started=elapsed;
  }else if(flight.state==='away'&&age>=12){
    worker.slateFlight=null;worker.noRoofUntil=elapsed+45;
    worker.x=flight.west?W+18:-18;worker.y=ground()-2;
    if(activeSite>=0){
      const spot=crewSpot(sites[activeSite],worker.id);
      walkTo(worker,spot.x,spot.y,'build',spot.scale);
    }else sendToRest(worker);
  }
  return true;
}
function drawSlatePickups(){
  for(const worker of workers){
    const flight=worker.slateFlight;
    if(!flight||flight.state==='away')continue;
    const age=elapsed-flight.started;
    const arriving=flight.state==='approach';
    const q=clamp(arriving?age/flight.travel:1-age/flight.travel,0,1);
    const x=flight.edge+(flight.x-flight.edge)*clamp(q/.74,0,1);
    const y=flight.airY+(flight.y-flight.airY)*clamp((q-.74)/.26,0,1);
    drawSlateShuttle(box,x,y,elapsed*1000,(arriving?-1:1)*(flight.west?-1:1));
  }
}
function updateWorkers(dt){

  for(const w of workers){
    w.t+=dt;
    if(SLATE&&updateSlatePickup(w))continue;
    if(w.phase==='pave'){
      const path=w.pathJob;
      path.progress=Math.min(1,path.progress+dt/8);
      w.y=Math.min(ground(),laneFloor(path.site.lane)+path.progress*18);
      if(path.progress>=1){
        w.pathJob=null;
        chooseAfterProject();
        if(activeSite>=0){const spot=crewSpot(sites[activeSite],w.id);walkTo(w,spot.x,spot.y,'build',spot.scale);}
        else sendToRest(w);
      }
      continue;
    }
    if(w.phase==="away"){
      if(w.t>=35){w.dutyLeft=rnd(60,180);sendToRest(w);}
      continue;
    }
    if(w.front&&performance.now()<w.nativeDeadline)continue;
    if(w.detour){
      const d=w.detour;
      if(!windows.some(v=>v.id===d.cover&&v.b.every((n,i)=>n===d.coverBounds[i]))||
         !windows.some(v=>v.id===d.lower&&v.b.every((n,i)=>n===d.lowerBounds[i]))){
        w.detour=null;w.phase='fall';w.fromX=w.x;w.t=0;
      }else if(w.phase==='coverClimb'){
        w.y=Math.max(d.coverBounds[1],w.y-36*dt);
        if(w.y===d.coverBounds[1])walkTo(w,d.returning?d.exit:d.entry,w.y,'jump',.52);
        continue;
      }else if(w.phase==='fall'&&d.returning&&w.y+48*dt>=d.lowerBounds[1]){
        w.y=d.lowerBounds[1];w.detour=null;
        if(windowBuildTask&&windowBuildTask.windowId===d.lower){
          w.supportWindowId=d.lower;w.phase='windowBuild';w.t=0;w.waitForClear=true;
        }else roofExit(w,d.lowerBounds);
        continue;
      }else if(w.phase==='fall'&&!d.returning)w.detour=null;
    }
    if(w.roofDescent){
      const ladder=w.roofDescent.ladder;
      if(!finishedLadders.includes(ladder)){
        w.roofDescent=null;w.phase='fall';w.t=0;w.fromX=w.x;w.fromY=w.y;
        w.groundTaskAfterJump=true;
        if(NINETIES)w.periodFallHeight=periodScale.adult*periodScale.roof;
      }else if(w.phase==='roofDescent'){
        w.x=ladder.x+5;
        w.y=Math.min(ladder.y+ladder.h,w.y+45*dt);
        if(w.y>=ladder.y+ladder.h){
          w.roofDescent=null;w.supportWindowId=null;w.noRoofUntil=elapsed+45;
          const delivery=w.carrying&&depot();
          if(delivery)walkTo(w,delivery.x+delivery.size*.5,laneFloor(delivery.lane)-2,'unload',.65);
          else if(activeSite>=0&&w.dutyLeft>0){
            const spot=crewSpot(sites[activeSite],w.id);
            walkTo(w,spot.x,spot.y,'build',spot.scale);
          }else sendToRest(w);
        }
        continue;
      }
    }
    if(w.roofTree){
      const job=w.roofTree;
      if(!windows.some(win=>win.id===job.id&&win.b.every((v,i)=>v===job.bounds[i]))){w.roofTree=null;w.phase='fall';w.t=0;}
      else if(w.phase==='harvestClimb'){
        w.y=Math.max(job.bounds[1],w.y-40*dt);
        if(w.y===job.bounds[1]){
          replenishRoof(job.id);
          if(job.plant)walkTo(w,job.plant.x-8,w.y,'roofChop',.52);
          else {w.roofTree=null;roofExit(w,job.bounds);}
        }
        continue;
      }else if(w.phase==='roofChop'&&w.t>=6){
        job.plant.time=elapsed+24;job.plant.harvester=null;
        w.roofTree=null;w.carrying=true;roofExit(w,job.bounds);
      }
    }
    if(w.phase==='chop'&&w.t>=8){
      w.tree.ready=elapsed+rnd(85,145);w.tree.owner=null;
      const site=depot();if(!site){w.tree=null;sendToRest(w);continue;}
      w.carrying=true;walkTo(w,site.x+site.size*.5,laneFloor(site.lane)-2,'unload',.65);
    }else if(w.phase==='unload'&&w.t>=1.2){
      lumber++;w.carrying=false;w.tree=null;sendToRest(w);chooseAfterProject();
    }
    if(w.phase==='jump'){
      w.y=w.toY-9*Math.sin(Math.PI*Math.min(1,w.t/.28));
      if(w.t>=.28){w.phase='fall';w.fromX=w.x;w.fromY=w.y;w.t=0;w.supportWindowId=null;}
      continue;
    }
    if(w.phase==='fall'){
      if(w.front&&performance.now()<w.nativeDeadline)continue;
      if(w.front){window.chrome.webview.postMessage('sprite|'+w.id);w.front=false;}
      if(w.t<=dt||!w.wind){w.wind=rnd(.7,1.5);w.windPhase=rnd(0,6.28);}
      if(w.t>=.20&&!w.detour)w.x=clamp(w.x+Math.sin(w.t*w.wind+w.windPhase)*18*dt,8,W-8);
      w.y=Math.min(ground(),w.y+dt*(w.t<.20?95:48));
      if(w.y>=ground()){
        w.supportWindowId=null;
        w.periodFallHeight=null;
        if(w.groundTaskAfterJump){
          w.groundTaskAfterJump=false;w.noRoofUntil=elapsed+45;
          if(!w.carrying&&(!sites[activeSite]||Math.random()<.4)){sendToRest(w);continue;}
        }
        const delivery=w.carrying&&depot();
        if(delivery)walkTo(w,delivery.x+delivery.size*.5,laneFloor(delivery.lane)-2,"unload",.65);
        else if(activeSite>=0&&w.dutyLeft>0){
          const spot=crewSpot(sites[activeSite],w.id);
          walkTo(w,spot.x,spot.y,'build',spot.scale);
        }else sendToRest(w);
      }
      continue;
    }
    if(w.phase==='walk'){
      const q=Math.min(1,w.t/w.trip);w.x=w.fromX+(w.toX-w.fromX)*q;w.y=w.fromY+(w.toY-w.fromY)*q;
      if(w.t>=w.trip){w.phase=w.onArrival;w.t=0;w.x=w.toX;w.y=w.toY;if(w.phase==='build'&&w.newShift){w.dutyLeft=rnd(60,180);w.newShift=false;}if(w.phase==='roofLanding'){w.crossingFrom=null;const p=windowCrewSpot(windowBuildTask,w.id);walkTo(w,p.x,p.y,'windowBuild',.52);}if(w.phase==='ladderClimb'){const task=windowBuildTask;if(task&&task.crewIds.includes(w.id)){queueClimb(w,task);}else w.phase='idle';}}
    }else if(w.phase==='climb'){
      const q=clamp(w.t/w.climbDuration,0,1);w.x=w.fromX+(w.toX-w.fromX)*q;w.y=w.fromY+(w.toY-w.fromY)*q;
      if(w.t>=w.climbDuration){replenishRoof(w.supportWindowId);w.x=w.toX;w.y=w.toY;w.t=0;const task=windowBuildTask;if(task&&task.crewIds.includes(w.id)){const p=windowCrewSpot(task,w.id);walkTo(w,p.x,p.y,'windowBuild',.52);}else w.phase='idle';}
    }else if(w.phase==='build'){
      w.dutyLeft-=dt;if(w.dutyLeft<=0)sendToRest(w);
    }else if(w.phase==='rest'||w.phase==='sleep'){
      w.restLeft-=dt;if(w.restLeft<=0&&activeSite>=0){const d=crewSpot(sites[activeSite],w.id);walkTo(w,d.x,d.y,'build',d.scale);chooseAfterProject();}else if(w.restLeft<=0&&activeSite<0){w.dutyLeft=rnd(60,180);w.newShift=false;w.phase='idle';chooseAfterProject();}
    }else if(w.phase==='ladderBuild'||w.phase==='bridgeBuild'||w.phase==='windowBuild'){
      w.dutyLeft-=dt;if(w.dutyLeft<=0)sendToRest(w);
    }
  }
}
let supportsSprites=false,supportsFlights=false,fallCount=0;
function pickForegroundFall(){return ++fallCount%3===0;}
const spriteCanvas=document.createElement('canvas');
spriteCanvas.width=80;spriteCanvas.height=128;
function spritePose(w,t,now){
  return encodeForegroundSprite(()=>{
    if(SLATE_V2)drawSlateShuttle(box,20,61,now+t*45,w.toX<w.fromX?-1:1);
    else drawWorker({...w,x:20,y:62,t,front:false,periodHeight:NINETIES?periodWorkerHeight(w):undefined},now);
  });
}
function encodeForegroundSprite(drawSprite){
  const scene=ctx;
  try{
    ctx=spriteCanvas.getContext('2d');
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,40,64);
    drawSprite();
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle='rgba(18,27,63,'+night+')';
    ctx.fillRect(0,0,40,64);
    ctx.globalCompositeOperation='source-over';
    // The native overlay uses a color key. Graded alpha would blend into that key.
    const frame=ctx.getImageData(0,0,spriteCanvas.width,spriteCanvas.height);
    for(let i=3;i<frame.data.length;i+=4)frame.data[i]=frame.data[i]>=128?255:0;
    ctx.putImageData(frame,0,0);
    return spriteCanvas.toDataURL('image/png').split(',')[1];
  }finally{ctx=scene;}
}
function syncFallingSprites(now){
  if(!supportsSprites)return;
  for(const w of workers){
    if(w.phase!=='fall'){w.wasFalling=false;continue;}
    if(w.wasFalling)continue;
    w.wasFalling=true;
    const planned=w.frontJump;
    w.frontJump=undefined;
    if((w.detour?.returning?w.detour.lowerBounds[1]:ground())-w.y<4||!(planned??pickForegroundFall()))continue;
    const landing=w.detour?.returning?w.detour.lowerBounds[1]:ground();
    const px=n=>Math.round(n*dpr);
    const growth=NINETIES&&w.periodFallHeight&&!w.detour?clamp(periodScale.adult*periodGroundDepth(landing)/periodWorkerHeight(w),1,3.3):1;
    window.chrome.webview.postMessage(['sprite',w.id,px(w.x-20),px(w.y-62),px(40),px(64),
      px(landing-62),Math.round(simulationSpeed*100),spritePose(w,0,now),spritePose(w,.3,now),Math.round(growth*100)].join('|'));
    w.front=true;
    w.nativeDeadline=now+((landing-w.y)/48/simulationSpeed+2)*1000;
  }
}
function clearFrontWorkers(){
  for(const w of workers)if(w.front){
    window.chrome.webview.postMessage('sprite|'+w.id);w.front=false;
  }
}
function drawWorker(w,now){
  if(w.front)return;
  if(SLATE_V2){
    if(w.phase!=="away")drawSlateTruck(box,w.x,w.y,w.toX<w.fromX?-1:1,w.phase==="build",now);
    return;
  }
  if((w.phase==='idle'&&!SLATE_V2)||w.phase==='away'||w.phase==='inHelicopter')return;
  if(NINETIES){drawNinetiesWorker({...w,periodHeight:periodWorkerHeight(w)},now,box,ctx);return;}
  if(MEDIEVAL&&medievalWorker(ctx,w,now))return;
  const z=w.scale*(SLATE_V2?.98:SLATE?.66:1),x=Math.round(w.x),y=Math.round(w.y),look=SLATE?{shirt:"#61728b",skin:"#c3ae96",helmet:"#aab9c9",trousers:"#394963",pace:w.look.pace}:w.look,rest=w.phase==='rest'||w.phase==='sleep';
  if(w.phase==='fall'&&w.t>=.20){
    const top=y-32*z-12;
    box(x-5,top,10,2,look.helmet);
    box(x-9,top+2,18,3,look.helmet);
    box(x-11,top+5,22,3,look.shirt);
    box(x-6,top+2,2,5,"#fff0b8");
    box(x+4,top+2,2,5,"#fff0b8");
    box(x-10,top+7,20,1,COLORS.woodDark);
    for(let i=0;i<5;i++){
      box(x-9+i,top+8+i,1,2,COLORS.outline);
      box(x+8-i,top+8+i,1,2,COLORS.outline);
    }
  }
  const px=(xx,yy,ww,hh,c)=>box(x-16*z+xx*z,y-32*z+yy*z+(rest?3*z:0),ww*z,hh*z,c);
  const bob=(w.phase==='build'||w.phase==='windowBuild'||w.phase==='ladderBuild'||w.phase==='bridgeBuild')?Math.sin((now+w.hammerOffset)/90)*.6*z:0;
  px(8,1,16,3,COLORS.outline);px(6,3,20,4,look.helmet);px(9,7,14,2,COLORS.outline);
  px(10,9,12,7,look.skin);px(13,11,2,2,COLORS.outline);px(20,11,2,2,COLORS.outline);px(10,16,12,2,COLORS.outline);
  px(8,18,16,8,look.shirt);px(5,19,4,8,look.skin);px(9,26,7,4,look.trousers);px(17,26,7,4,look.trousers);
  const walk=(w.phase==='walk'||w.phase==='climb'||w.phase==='harvestClimb')&&Math.floor((now+w.gait*100)/145)%2;px(walk?5:7,30,8,2,COLORS.outline);px(walk?19:17,30,8,2,COLORS.outline);
  if(w.phase==='build'||w.phase==='ladderBuild'||w.phase==='bridgeBuild'||w.phase==='windowBuild'||w.phase==='pave'){
    const beat=(now*.68+w.hammerOffset)%look.pace,strike=beat<Math.min(105,look.pace*.32);
    if(strike){px(23,18,4,5,look.skin);px(27,20,2,7,COLORS.hammer);px(24,25,8,3,COLORS.hammerHead);if(beat<55){px(23,29,2,2,COLORS.spark);px(31,27,1,2,COLORS.spark);}}
    else{px(23,14,4,5,look.skin);px(26,8,2,8,COLORS.hammer);px(23,6,8,3,COLORS.hammerHead);}
  }else if(rest){px(6,24,9,3,look.trousers);px(18,24,9,3,look.trousers);}
  else if(w.playWaveUntil>elapsed){px(24,10,4,10,look.skin);px(25,7,4,4,look.skin);}
  else px(23,19,4,8,look.skin);
  if(w.phase==='chop'||w.phase==='roofChop'){
    const raised=Math.sin(now*.005+w.gait)>0;
    box(x+5,y-(raised?20:10),3,8,'#77553a');box(x+6,y-(raised?22:12),6,4,'#a4b9ba');
  }
  if(w.carrying){box(x-9,y-12,19,5,'#805433');box(x-8,y-13,16,2,'#c39860');box(x+7,y-12,4,5,'#e1be83');}
  px(10,3,10,1,"#fff3ac");px(11,13,2,1,"#e99b8a");px(20,13,2,1,"#e99b8a");
  if(rest){const drift=(now/400+w.id)%5;box(x+6,y-31-drift,4,1,"#f8edd3");box(x+8,y-33-drift,2,1,"#f8edd3");box(x+7,y-34-drift,4,1,"#f8edd3");}
  px(10,18,12,1,'#ecd1a8');px(15,20,2,3,'#e3b665');
  px(9,28,5,1,'#91a0ab');px(18,28,5,1,'#91a0ab');
  if(SLATE_V2){
    px(8,3,17,2,"#ffd27d");px(9,5,15,2,"#e4ac5a");
    px(9,19,13,2,"#cb8b45");px(10,21,3,4,"#ede2b9");px(20,21,3,4,"#ede2b9");
    px(14,24,6,1,"#edc176");
  }
  if(bob)box(x-2*z,y-31*z+bob,4*z,2*z,look.helmet);
}
function ladderPosition(win,side){
  const y=clamp(win.b[1],4,H-4),bottom=SLATE?ground():clamp(win.b[3],y+42,H-4);
  const x=side==='left'?clamp(win.b[0]-9,3,W-8):clamp(win.b[2]+5,3,W-8);
  return{x,y,h:Math.max(40,bottom-y),side};
}
function drawLadder(ladder,progress){
  const x=ladder.x,y=ladder.y,h=ladder.h,done=clamp(progress,0,1),builtH=h*done;
  if(builtH<2)return;
  if(NINETIES){drawPeriodLift(ladder,builtH,done);return;}
  if(MEDIEVAL&&medievalAtlas.complete&&medievalAtlas.naturalWidth){
    for(let offset=0;offset<builtH;offset+=44){
      const size=Math.min(44,builtH-offset);
      medievalSprite(ctx,'ladder',x+5,y+h-offset,20,size);
    }
    return;
  }
  box(x,y+h-builtH,3,builtH,COLORS.woodDark);box(x+8,y+h-builtH,3,builtH,COLORS.woodDark);
  const rungSpacing=NINETIES?8:15;
  const count=Math.floor(builtH/rungSpacing);for(let i=0;i<=count;i++){const yy=y+h-i*rungSpacing;if(yy>=y+h-builtH)box(x+3,yy,5,2,COLORS.woodLight);}
  if(done>=1){box(x-2,y+h-2,15,3,COLORS.woodLight);}
}
function drawPeriodLift(lift,height,progress){
  const x=lift.x,base=lift.y+lift.h,top=base-height;
  box(x-1,top,3,height,'#50545c');box(x+10,top,3,height,'#323b49');
  box(x,top,1,height,'#9399a0');box(x+5,top,1,height,'#6b6d73');
  for(let y=base-14;y>=top;y-=16)box(x,y,12,2,'#737c82');
  box(x-4,top,20,4,'#b49c67');
  if(progress<1)return;
  const rider=workers.find(worker=>
    (worker.supportWindowId===lift.windowId&&worker.phase==='climb')||
    (worker.roofTree?.ladder===lift&&worker.phase==='harvestClimb')||
    (worker.roofDescent?.ladder===lift&&worker.phase==='roofDescent'));
  const y=rider?rider.y+1:base;
  box(x-5,y-3,21,4,'#58555c');box(x-5,y-4,21,2,'#dba54e');
  box(x-5,y-13,2,11,'#c59142');box(x+14,y-13,2,11,'#c59142');
  for(let offset=0;offset<17;offset+=5)box(x-3+offset,y-3,2,2,'#30343c');
}
function drawPeriodScaffold(x,floor,size,roof=false){
  const left=x+size*.08,right=x+size*.92,top=floor-size*.66;
  const step=Math.max(9,Math.floor(size*.18)),rail=roof?1:2;
  for(const post of [left,right]){
    box(post,top,rail+1,floor-top,'#4c5661');
    box(post+1,top,1,floor-top,'#b5bec1');
    box(post-2,floor-2,5,2,'#6e6562');
  }
  for(let y=floor-step;y>top-step/2;y-=step){
    box(left,y,right-left,rail,'#697780');
    box(left+2,y+rail,right-left-2,rail,'#cb9e54');
    for(let i=0;i<5;i++){
      const xx=left+(right-left)*i/5;
      box(xx,y-step*i/5,Math.max(2,(right-left)/12),rail,'#889398');
    }
  }
}
function bridgeEnds(bridge){
  const a=windows.find(w=>w.id===bridge.windowA),b=windows.find(w=>w.id===bridge.windowB);
  if(!a||!b)return null;
  const high=a.b[1]<b.b[1]?a:b,low=high===a?b:a;
  if(high.b[1]+24<low.b[1]&&high.b[0]<low.b[2]&&high.b[2]>low.b[0]){
    const edge=[high.b[0]-10,high.b[2]+10]
      .find(x=>x>=low.b[0]+8&&x<=low.b[2]-8&&x>=8&&x<=W-8);
    if(edge!==undefined){
      const upper={x:edge,y:high.b[1]},lower={x:edge,y:low.b[1]};
      return high===a?{p1:upper,p2:lower}:{p1:lower,p2:upper};
    }
  }
  const aCenter=(a.b[0]+a.b[2])/2,bCenter=(b.b[0]+b.b[2])/2;
  return{p1:{x:aCenter<bCenter?a.b[2]:a.b[0],y:a.b[1]},p2:{x:aCenter<bCenter?b.b[0]:b.b[2],y:b.b[1]}};
}
function clearArea(left,top,right,bottom,owner){
  if(left<0||right>W||top<0||bottom>H)return false;
  return !windows.some(win=>win.id!==owner&&left<win.b[2]&&right>win.b[0]&&top<win.b[3]&&bottom>win.b[1]);
}
function roofSites(win,edge){
  const slots=clamp(Math.floor((win.b[2]-win.b[0]-ROOF_WIDTH)/ROOF_PITCH),1,10);
  const used=windowProjects.filter(p=>p.windowId===win.id).flatMap(p=>p.buildings.map(b=>b.x));
  return Array.from({length:slots},(_,i)=>windowHouseX(win.b,i,slots,0,slots)).filter(x=>
    !used.some(old=>Math.abs(old-x)<ROOF_WIDTH+3)&&!(roofFlowers.get(win.id)||[]).some(p=>p.kind===0&&p.x>=x-8&&p.x<=x+ROOF_WIDTH+8)&&clearArea(Math.min(edge,x)-8,win.b[1]-(NINETIES?104:MEDIEVAL?84:42),Math.max(edge,x+ROOF_WIDTH)+8,win.b[1],win.id));
}
function bridgeVisible(route){
  const ends=bridgeEnds(route);
  if(!ends)return false;
  const {p1,p2}=ends;
  const steps=Math.max(1,Math.ceil(Math.hypot(p2.x-p1.x,p2.y-p1.y)/8));
  for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps;
    const x=p1.x+(p2.x-p1.x)*a,y=p1.y+(p2.y-p1.y)*a;
    const xx=p1.x+(p2.x-p1.x)*b,yy=p1.y+(p2.y-p1.y)*b;
    if(!clearArea(Math.min(x,xx)-8,Math.min(y,yy)-22,Math.max(x,xx)+8,Math.max(y,yy)+2,route.windowA)){
      if(windows.some(w=>w.id!==route.windowA&&w.id!==route.windowB&&Math.min(x,xx)-8<w.b[2]&&Math.max(x,xx)+8>w.b[0]&&Math.min(y,yy)-22<w.b[3]&&Math.max(y,yy)+2>w.b[1]))return false;
    }
  }
  return true;
}
function usableSides(win){
  const existing=finishedLadders.find(l=>l.windowId===win.id);
  return (existing?[existing.side]:['left','right']).filter(side=>{
    const p=ladderPosition(win,side),edge=side==='left'?win.b[0]:win.b[2];
    return win.b[1]>=24&&roofSites(win,edge).length>0&&clearArea(p.x,Math.max(0,p.y),p.x+11,p.y+p.h,win.id);
  });
}
function drawWindowBridge(bridge,progress){
  const ends=bridgeEnds(bridge);if(!ends)return;
  const {p1,p2}=ends,dx=p2.x-p1.x,dy=p2.y-p1.y,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),built=clamp(progress,0,1);

  if(len<8)return;
  ctx.save();ctx.translate(p1.x,p1.y-2);ctx.rotate(angle);const span=len*built;
  if(MEDIEVAL&&medievalAtlas.complete&&medievalAtlas.naturalWidth){
    for(let offset=0;offset<span;offset+=72){
      const size=Math.min(72,span-offset);
      medievalSprite(ctx,'bridge',offset+size/2,10,size,20);
    }
    ctx.restore();return;
  }
  const rail=NINETIES?"#535e69":COLORS.woodDark;
  box(0,-1,span,3,rail);box(0,5,span,3,rail);
  for(let i=0;i<=Math.floor(span/12);i++)box(i*12,0,2,7,NINETIES?"#d2a259":COLORS.woodLight);
  ctx.restore();
}
function drawBrokenBridge(bridge){
  const age=elapsed-bridge.at;if(age>1.25)return;
  const {p1,p2}=bridge,dx=p2.x-p1.x,dy=p2.y-p1.y,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),fade=Math.max(0,1-age/1.25);
  if(age<.72){ctx.save();ctx.globalAlpha=fade;ctx.translate((p1.x+p2.x)/2,(p1.y+p2.y)/2);ctx.rotate(angle+(bridge.sign||1)*age*1.5);box(-len/2,-3,len,3,COLORS.woodDark);box(-len/2,4,len,3,COLORS.woodDark);for(let x=-len/2;x<len/2;x+=12)box(x,0,2,7,COLORS.woodLight);ctx.restore();}
  const fall=Math.max(0,age-.12);
  for(const piece of bridge.pieces){
    const x=(p1.x+p2.x)/2+piece.x+piece.vx*fall,y=(p1.y+p2.y)/2+piece.y+piece.vy*fall+170*fall*fall;
    if(MEDIEVAL&&medievalSprite(ctx,'bridgeDebris',x+2,y+5,14,6))continue;
    box(x,y,3,5,COLORS.woodLight);
  }
}
function startWindowBridge(){
  if(SLATE)return false;
  if(bridgeJob||ladderJob)return false;
  const candidates=[];
  for(let i=0;i<windows.length;i++)for(let j=i+1;j<windows.length;j++){
    const a=windows[i],b=windows[j],left=a.b[0]<b.b[0]?a:b,right=left===a?b:a,gap=right.b[0]-left.b[2],dy=Math.abs(a.b[1]-b.b[1]);
    if(a.max||b.max||a.b[1]<38||b.b[1]<38||a.b[2]-a.b[0]<140||b.b[2]-b.b[0]<140||gap<24||gap>480||dy>180)continue;
    if(finishedLadders.some(l=>l.windowId===a.id||l.windowId===b.id)||windowProjects.some(p=>p.windowId===a.id||p.windowId===b.id)||windowBridges.some(x=>(x.windowA===a.id&&x.windowB===b.id)||(x.windowA===b.id&&x.windowB===a.id)))continue;
    if(bridgeVisible({windowA:a.id,windowB:b.id}))candidates.push([a,b]);
  }
  const crew=workers.filter(w=>elapsed>=(w.noRoofUntil||0)&&(w.phase==='build'||(activeSite<0&&w.phase==='idle'))&&w.dutyLeft>35&&Math.random()<.6);if(!candidates.length||!crew.length)return false;
  const [a,b]=candidates[Math.floor(Math.random()*candidates.length)],right=(a.b[0]+a.b[2])<(b.b[0]+b.b[2]),fromX=right?a.b[2]:a.b[0],midY=a.b[1];
  bridgeJob={windowA:a.id,windowB:b.id,elapsed:0,duration:rnd(8,18),workerIds:crew.map(w=>w.id)};
  crew.forEach((w,i)=>{w.supportWindowId=a.id;walkTo(w,fromX+(right?-1:1)*(8+i*11),midY-2,'bridgeBuild',Math.min(w.scale,.58));});return true;
}
function updateBridgeJob(dt){
  if(!bridgeJob)return;
  const crew=bridgeJob.workerIds.map(id=>workers[id]).filter(w=>w&&(w.phase==='bridgeBuild'||(w.phase==='walk'&&w.onArrival==='bridgeBuild')));
  if(!crew.length){bridgeJob=null;return;}
  if(crew.every(w=>w.phase==='bridgeBuild'))bridgeJob.elapsed+=dt;
  if(bridgeJob.elapsed<bridgeJob.duration)return;
  const route=bridgeJob;
  if(route.transfer&&(!bridgeVisible(route)||!roofSites(windows.find(w=>w.id===route.windowB),route.p2.x).length))route.transfer=false;
  if(!route.transfer||route.duration>0)windowBridges.push({windowA:route.windowA,windowB:route.windowB});
  if(route.transfer){
    const target=windows.find(win=>win.id===route.windowB);
    const ids=crew.map(w=>w.id);
    const art=window.BUILDING_ART[Math.floor(Math.random()*window.BUILDING_ART.length)];
    windowBuildTask={windowId:target.id,b:target.b.slice(),buildings:[{id:art.id,step:0,x:roofSites(target,route.p2.x)[0]}],buildingIndex:0,step:0,clock:0,workerIds:ids,crewIds:ids.slice()};
    for(const w of crew){
      w.supportWindowId=target.id;
      w.crossingFrom=route.windowA;
      walkTo(w,route.p2.x,route.p2.y-2,'roofLanding',.52);
    }
    bridgeJob=null;
    return;
  }
  for(const w of crew){w.supportWindowId=null;if(activeSite>=0&&w.dutyLeft>0){const d=crewSpot(sites[activeSite],w.id);walkTo(w,d.x,d.y,'build',d.scale);}else if(w.dutyLeft<=0)sendToRest(w);else w.phase='idle';}
  bridgeJob=null;
  chooseAfterProject();
}
function windowCrewSpot(task,id){
  const prior=windowProjects.filter(p=>p.windowId===task.windowId).reduce((n,p)=>n+p.buildings.length,0);
  const slots=clamp(Math.floor((task.b[2]-task.b[0]-ROOF_WIDTH)/ROOF_PITCH),1,10);
  const left=task.buildings[task.buildingIndex].x??windowHouseX(task.b,task.buildingIndex,task.buildings.length,prior,slots);
  return {x:left+2+(task.crewIds.indexOf(id)%5)*4,y:task.b[1]};
}
function windowHouseX(bounds,index,count,offset,total){return bounds[0]+(bounds[2]-bounds[0])*(offset+index+.5)/total-ROOF_WIDTH/2;}
function drawWindowHouses(project,active,offset,total){
  const b=project.b,buildings=project.buildings||[],current=active?project.buildingIndex:-1;
  for(let i=0;i<buildings.length;i++){
    const part=buildings[i],art=window.BUILDING_ART.find(a=>a.id===part.id);if(!art)continue;
    const count=active?(i<current?MAX_STEP:i===current?project.step:0):part.step;
    const x=part.x??windowHouseX(b,i,buildings.length,offset,clamp(Math.floor((b[2]-b[0]-ROOF_WIDTH)/ROOF_PITCH),1,10)),y=b[1]-artFoot(art)*ROOF_TILE*artScale,p=art.palette,tile=ROOF_TILE*artScale;
    if(MEDIEVAL&&medievalBuilding(ctx,art,x,b[1],ROOF_WIDTH,count,1.28))continue;
    if(NINETIES&&drawPeriodBuilding(ctx,art,x,b[1],ROOF_WIDTH,(count+(active&&i===current?project.clock/WINDOW_BUILDING_STEP_MS:0))/MAX_STEP)){
      if(active&&i===current&&count<MAX_STEP)drawPeriodScaffold(x,b[1],ROOF_WIDTH,true);
      continue;
    }
    for(let step=0;step<count;step++)for(const [px,py,w,h,color] of art.steps[step])box(x+px*tile,y+py*tile,w*tile,h*tile,p[color]);
    if(active&&i===current&&count<MAX_STEP&&project.clock>0){
      const reveal=Math.floor(project.clock/WINDOW_BUILDING_STEP_MS*(64/artScale)),layer=art.steps[count];
      for(const [px,py,w,h,color] of layer){const visible=clamp(py+h-(64/artScale-reveal),0,h);if(visible>0)box(x+px*tile,y+(py+h-visible)*tile,w*tile,visible*tile,p[color]);}
    }
  }
}
function breakLadder(ladder,progress){
  const height=ladder.h*clamp(progress,0,1);
  if(height<2)return;
  const count=clamp(Math.ceil(height/25),2,24),pieces=[];
  for(let i=0;i<count;i++){
    const y=ladder.y+ladder.h-height+(i+.5)*height/count;
    for(const rail of [-4,4]){
      pieces.push({x:ladder.x+5+rail,y,vx:rnd(-70,70),vy:rnd(-60,15),spin:rnd(-6,6),w:3,h:height/count});
    }
    pieces.push({x:ladder.x+5,y,vx:rnd(-85,85),vy:rnd(-70,10),spin:rnd(-8,8),w:8,h:2});
  }
  brokenLadders.push({at:elapsed,pieces});
}
function drawBrokenLadder(ladder){
  const age=elapsed-ladder.at;
  ctx.save();
  ctx.globalAlpha=clamp(1-age/1.35,0,1);
  for(const p of ladder.pieces){
    ctx.save();
    ctx.translate(p.x+p.vx*age,p.y+p.vy*age+190*age*age);
    ctx.rotate(p.spin*age);
    if(!(MEDIEVAL&&medievalSprite(ctx,'ladderDebris',0,p.h/2,p.w*2,p.h*2)))box(-p.w/2,-p.h/2,p.w,p.h,p.w===3?COLORS.woodDark:COLORS.woodLight);
    ctx.restore();
  }
  ctx.restore();
}
function revisitRoof(){
  for(const ladder of finishedLadders){
    const win=windows.find(w=>w.id===ladder.windowId&&!w.max&&w.b[1]>=24);
    if(!win||!clearArea(ladder.x,ladder.y,ladder.x+11,ladder.y+ladder.h,win.id))continue;
    const trees=depot()?(roofFlowers.get(win.id)||[]).filter(p=>p.kind===0&&elapsed-p.time>=18&&p.harvester==null&&
      roofPlantVisible(win.id,p)&&clearArea(Math.min(ladder.x,p.x)-6,win.b[1]-24,Math.max(ladder.x,p.x)+6,win.b[1],win.id)):[];
    const tree=trees[Math.floor(Math.random()*trees.length)];
    const worker=workers.find(w=>elapsed>=(w.noRoofUntil||0)&&!w.roofTree&&(w.phase==='idle'||w.phase==='build')&&w.dutyLeft>15);
    if(!tree||!worker||workers.some(w=>w.roofTree?.id===win.id))continue;
    if(tree)tree.harvester=worker.id;
    worker.roofTree={id:win.id,plant:tree,bounds:win.b.slice(),ladder};
    walkTo(worker,ladder.x+5,ladder.y+ladder.h,'harvestClimb',.52);
    return true;
  }
  return false;
}
function startWindowLadder(){

  if(ladderJob||windowBuildTask||bridgeJob)return false;
  if(!constructionSlots())return revisitRoof();
  const candidates=windows.filter(w=>usableSides(w).length&&!w.max&&w.b[1]>=24&&w.b[2]-w.b[0]>=120&&w.b[3]-w.b[1]>=80&&(!SLATE||w.b[1]<ground()-40)&&windowProjects.filter(p=>p.windowId===w.id).reduce((n,p)=>n+p.buildings.length,0)<clamp(Math.floor((w.b[2]-w.b[0]-ROOF_WIDTH)/ROOF_PITCH),1,10));
  if(!candidates.length)return revisitRoof();
  if(Math.random()<.3&&revisitRoof())return true;
  const available=workers.filter(w=>elapsed>=(w.noRoofUntil||0)&&(w.phase==='build'||w.phase==='idle'||(w.phase==='walk'&&w.onArrival==='build'))&&w.dutyLeft>12);if(!available.length)return false;
  const volunteers=available.filter(()=>Math.random()<.55);
  const crew=(volunteers.length?volunteers:[available[Math.floor(Math.random()*available.length)]]).slice(0,Math.max(1,workers.length-1));
  const win=candidates[Math.floor(Math.random()*candidates.length)],existing=finishedLadders.find(l=>l.windowId===win.id);
  const sides=usableSides(win),side=sides[Math.floor(Math.random()*sides.length)];
  const positions=roofSites(win,side==='left'?win.b[0]:win.b[2]);
  if(!positions.length)return false;

  const x=positions[Math.floor(Math.random()*positions.length)];
  const buildings=[x].map(x=>({id:window.BUILDING_ART[Math.floor(Math.random()*window.BUILDING_ART.length)].id,step:0,x}));
  if(existing){
    if(!buildings.length)return revisitRoof();
    const pos=ladderPosition(win,existing.side);windowBuildTask={windowId:win.id,side:existing.side,b:win.b.slice(),buildings,buildingIndex:0,step:0,clock:0,workerIds:crew.map(w=>w.id),crewIds:crew.map(w=>w.id)};
    crew.forEach((w,i)=>{w.supportWindowId=win.id;walkTo(w,pos.x+5+(i-(crew.length-1)/2)*5,pos.y+pos.h-2,'ladderClimb',Math.min(w.scale,.58));});return true;
  }
  const minShift=Math.min(...crew.map(w=>w.dutyLeft)),maxDuration=Math.max(8,Math.min(13,minShift-2));
  const pos=ladderPosition(win,side);
  plantRoof(win,buildings);
  ladderJob={windowId:win.id,side,x:pos.x,y:pos.y,h:pos.h,b:win.b.slice(),buildings,elapsed:0,duration:rnd(7,maxDuration),workerIds:crew.map(w=>w.id)};
  crew.forEach((w,i)=>{
    const scale=Math.min(w.scale,.62),x=clamp(pos.x+5,8,W-8);
    w.supportWindowId=win.id;
    walkTo(w,x,pos.y+pos.h-2,'ladderBuild',scale);
  });return true;
}
function updateWindows(next){
  const before=new Map(windows.map(w=>[w.id,w])),movedIds=new Set();
  for(const w of next){const old=before.get(w.id);if(old&&(old.b.some((n,i)=>n!==w.b[i])||old.max!==w.max))movedIds.add(w.id);}
  for(const old of windows)if(!next.some(w=>w.id===old.id))movedIds.add(old.id);
  for(const w of workers)if(w.crossingFrom&&(movedIds.has(w.crossingFrom)||movedIds.has(w.supportWindowId))){w.crossingFrom=null;w.phase='fall';w.t=0;w.fromY=w.y;w.fromX=w.x;}
  const intactRoofs=new Set();
  for(const win of next){
    const old=before.get(win.id);
    if(!old||!movedIds.has(win.id)||win.max!==old.max)continue;
    if(win.b[1]===old.b[1]&&(win.b[0]===old.b[0]||win.b[2]===old.b[2])){
      const fits=h=>h.x>=win.b[0]&&h.x+ROOF_WIDTH<=win.b[2];
      intactRoofs.add(win.id);
      for(const project of windowProjects)if(project.windowId===win.id){
        project.b=win.b.slice();project.buildings=project.buildings.filter(fits);
      }
      windowProjects=windowProjects.filter(project=>project.buildings.length);
      roofFlowers.set(win.id,(roofFlowers.get(win.id)||[]).filter(p=>p.x-8>=win.b[0]&&p.x+8<=win.b[2]));
      if(win.b[2]-win.b[0]>old.b[2]-old.b[0])plantRoof(win,windowProjects.filter(p=>p.windowId===win.id).flatMap(p=>p.buildings).concat(windowBuildTask?.windowId===win.id?windowBuildTask.buildings:[]));
      if(windowBuildTask?.windowId===win.id){
        const task=windowBuildTask;
        const current=task.buildings[task.buildingIndex];
        if(!fits(current)){
          windowProjects.push({...task,b:win.b.slice(),buildings:task.buildings.filter(h=>fits(h)&&h.step===MAX_STEP)});

          for(const id of task.workerIds){const w=workers[id];w.phase="fall";w.t=0;w.fromX=w.x;}
          windowBuildTask=null;

        }else{
          task.b=win.b.slice();task.buildings=task.buildings.filter(fits);task.buildingIndex=task.buildings.indexOf(current);
        }
      }
      for(const worker of workers)if(worker.roofTree?.id===win.id)worker.roofTree.bounds=win.b.slice();
    }
  }
  for(const id of movedIds)if(!intactRoofs.has(id))roofFlowers.delete(id);
  for(const worker of workers){
    if(!intactRoofs.has(worker.supportWindowId))continue;
    const win=next.find(w=>w.id===worker.supportWindowId),old=before.get(win.id);
    const ladder=finishedLadders.find(l=>l.windowId===win.id)||(ladderJob?.windowId===win.id?ladderJob:null);
    const onLadder=worker.phase==='climb'||(worker.phase==='walk'&&['ladderClimb','ladderBuild'].includes(worker.onArrival))||worker.phase==='ladderBuild';
    if(onLadder&&ladder){
      const pos=ladderPosition(win,ladder.side);
      if(worker.phase!=='walk')worker.x=worker.fromX=pos.x+5;
      worker.toX=pos.x+5;
      if(worker.phase!=='climb')worker.toY=pos.y+pos.h-2;
      if(worker.phase==='ladderBuild')worker.y=worker.toY;
    }else if((win.b[0]>old.b[0]||win.b[2]<old.b[2])&&
      (worker.x<win.b[0]||worker.x>win.b[2]||
       (worker.phase==='walk'&&worker.onArrival!=='jump'&&(worker.toX<win.b[0]||worker.toX>win.b[2])))){
      if(worker.roofTree?.plant)worker.roofTree.plant.harvester=null;
      worker.roofTree=null;worker.phase='fall';worker.t=0;worker.fromX=worker.x;
    }
  }
  windows=next;
  restoreRoofs();
  if(movedIds.size){
    if(bridgeJob&&(movedIds.has(bridgeJob.windowA)||movedIds.has(bridgeJob.windowB))){for(const id of bridgeJob.workerIds){const w=workers[id];if(w&&(w.phase==='bridgeBuild'||(w.phase==='walk'&&w.onArrival==='bridgeBuild'))){w.phase='fall';w.t=0;w.fromY=w.y;w.fromX=w.x;}}bridgeJob=null;}
    windowBridges=windowBridges.filter(b=>{
      if(!movedIds.has(b.windowA)&&!movedIds.has(b.windowB))return true;
      const a=before.get(b.windowA),c=before.get(b.windowB);if(a&&c){const ac=(a.b[0]+a.b[2])/2,bc=(c.b[0]+c.b[2])/2,p1={x:ac<bc?a.b[2]:a.b[0],y:a.b[1]},p2={x:ac<bc?c.b[0]:c.b[2],y:c.b[1]};brokenBridges.push({p1,p2,at:elapsed,sign:Math.random()<.5?-1:1,pieces:Array.from({length:8},()=>({x:rnd(-28,28),y:rnd(-5,8),vx:rnd(-60,60),vy:rnd(-90,-20)}))});}return false;
    });
    if(ladderJob&&movedIds.has(ladderJob.windowId)&&!intactRoofs.has(ladderJob.windowId)){
      const job=ladderJob;breakLadder(job,job.elapsed/job.duration);
      for(const id of job.workerIds){const w=workers[id];if(w&&w.supportWindowId===job.windowId&&(w.phase==='ladderBuild'||(w.phase==='walk'&&w.onArrival==='ladderBuild'))){w.phase='fall';w.t=0;w.fromY=w.y;w.fromX=w.x;}}
      ladderJob=null;
    }
    for(const ladder of finishedLadders)if(movedIds.has(ladder.windowId)&&!intactRoofs.has(ladder.windowId))breakLadder(ladder,ladder.progress);
    finishedLadders=finishedLadders.filter(l=>!movedIds.has(l.windowId)||intactRoofs.has(l.windowId));
    for(const project of windowProjects)if(movedIds.has(project.windowId)&&!intactRoofs.has(project.windowId))for(const w of workers)if(w.supportWindowId===project.windowId&&(w.phase==='windowBuild'||w.phase==='climb'||(w.phase==='walk'&&w.onArrival==='windowBuild'))){w.phase='fall';w.t=0;w.fromY=w.y;w.fromX=w.x;}
    windowProjects=windowProjects.filter(p=>!movedIds.has(p.windowId)||intactRoofs.has(p.windowId));
    if(windowBuildTask&&movedIds.has(windowBuildTask.windowId)&&!intactRoofs.has(windowBuildTask.windowId)){
      for(const id of windowBuildTask.workerIds){const w=workers[id];if(w&&w.supportWindowId===windowBuildTask.windowId&&(w.phase==='windowBuild'||w.phase==='climb'||(w.phase==='walk'&&(w.onArrival==='windowBuild'||w.onArrival==='roofLanding'||w.onArrival==='ladderClimb')))){w.phase='fall';w.t=0;w.fromY=w.y;w.fromX=w.x;}}
      windowBuildTask=null;
    }

  }
  if(ladderJob&&intactRoofs.has(ladderJob.windowId)){
    const win=windows.find(w=>w.id===ladderJob.windowId);
    Object.assign(ladderJob,ladderPosition(win,ladderJob.side),{b:win.b.slice()});
    ladderJob.buildings=ladderJob.buildings.filter(h=>h.x>=win.b[0]&&h.x+ROOF_WIDTH<=win.b[2]);
  }
  for(const ladder of finishedLadders){const win=windows.find(w=>w.id===ladder.windowId);if(win){const p=ladderPosition(win,ladder.side);ladder.x=p.x;ladder.y=p.y;ladder.h=p.h;}}
}
let overMemoryTarget=false;
function removeOneHouse(){
  const roof=windowProjects.find(p=>p.buildings.length);
  if(roof){
    roof.buildings.pop();
    if(!roof.buildings.length)windowProjects.splice(windowProjects.indexOf(roof),1);
    saveRoofs();
    return;
  }
  const index=sites.findIndex((site,i)=>site.completedOnce&&!window.CIVIC_ART.includes(site.art)&&i!==activeSite);
  if(index<0||sites.length<=1)return;
  const removed=sites[index];
  const pathIndex=paths.findIndex(path=>path.site===removed);
  if(pathIndex>=0)paths.splice(pathIndex,1);
  sites.splice(index,1);
  if(activeSite>index)activeSite--;
  for(const worker of workers){
    if(worker.restSite===index)worker.restSite=-1;
    else if(worker.restSite>index)worker.restSite--;
  }
  saveState();
}
function handle(m){
  if(WALL && m && m.t==="restartTown"){
    restartingTown=true;
    localStorage.removeItem(cityKey);
    sessionStorage.removeItem(roofKey);
    location.reload();
    return;
  }
  if(!m||typeof m!=='object')return;
  if(WALL&&m.t==='playClick'){cityPlayClick(m.x,m.y);return;}
  if(m.t==='settings'){
    if(typeof m.dayNight==='boolean')dayNight=m.dayNight;
    if([5,10,20,30,45,60,120].includes(m.resetMinutes))resetMinutes=m.resetMinutes;
    if(Number.isFinite(m.speed)){sampleLight();simulationSpeed=clamp(m.speed/100,.5,2);}
    if(typeof m.dark==='boolean')forcedDark=m.dark;
  }
  if(m.t==='memory'){
    if(typeof m.dark==='boolean')forcedDark=m.dark;
    overMemoryTarget=!!m.overTarget;
    if(overMemoryTarget)removeOneHouse();
  }
  if(m.t==='memory'&&limitedMemory!==m.limited){limitedMemory=m.limited;sizeCanvas();}
  if(m.t==='spriteSupport'){supportsSprites=WALL&&m.nativeFall===true;supportsFlights=WALL&&m.nativeFlight===true;return;}
  if(m.t==='spriteLanded'){
    const w=workers[m.id];
    if(w?.front&&w.phase==='fall'){w.x=clamp(m.left/dpr+20,8,W-8);w.y=w.detour?.returning?w.detour.lowerBounds[1]:ground();w.front=false;}
    return;
  }
  if(m.t==='pause'){if(m.v&&supportsSprites){clearFrontWorkers();if(SLATE_V2&&!ISLAND&&supportsFlights){foregroundSlateFlight();for(const flight of slateFlights)flight.nativeLeg=null;window.chrome.webview.postMessage('airportOverlay|');}}paused=PREVIEW?false:!!m.v;return;}
  if(m.t==='icons'){icons=m.vis&&Array.isArray(m.r)?m.r.map(r=>({x:r[0]/dpr,y:r[1]/dpr,w:(r[2]-r[0])/dpr,h:(r[3]-r[1])/dpr})):[];return;}
  if((m.t==='windows'||m.t==='workArea')&&Number.isFinite(m.workBottom)&&workBottomPixels!==m.workBottom){
    workBottomPixels=m.workBottom;
    sites.forEach(site=>{site.y=laneFloor(site.lane)-site.size;});
    if(activeSite>=0)sendCrewTo(activeSite);
  }
  if(m.t==='windows')updateWindows(Array.isArray(m.r)?m.r.filter(w=>w&&w.b&&w.b.length===4).map(w=>({id:String(w.id),max:!!w.max,b:w.b.map(v=>Number(v)/dpr)})):[]);
}
function updateLadderJob(dt){
  if(!ladderJob)return;
  const crew=ladderJob.workerIds.map(id=>workers[id]).filter(w=>w&&(w.phase==='ladderBuild'||(w.phase==='walk'&&w.onArrival==='ladderBuild')));
  if(!crew.length){
    breakLadder(ladderJob,ladderJob.elapsed/ladderJob.duration);
    ladderJob=null;return;
  }
  const building=crew.filter(w=>w.phase==='ladderBuild');
  ladderJob.elapsed+=building.length*dt;
  if(ladderJob.elapsed<ladderJob.duration)return;
  const job=ladderJob,win=windows.find(w=>w.id===job.windowId);
  finishedLadders.push({windowId:job.windowId,side:job.side,x:job.x,y:job.y,h:job.h,progress:1});
  if(win&&job.buildings.length){
    const climbers=crew;
    windowBuildTask={windowId:job.windowId,side:job.side,b:win.b.slice(),buildings:job.buildings.map(b=>({...b})),buildingIndex:0,step:0,clock:0,workerIds:climbers.map(w=>w.id),crewIds:climbers.map(w=>w.id)};
    for(const w of climbers){
      if(w.phase==='walk')w.onArrival='ladderClimb';
      else queueClimb(w,windowBuildTask);
    }
  }else for(const w of crew){w.supportWindowId=null;if(activeSite>=0&&w.dutyLeft>0){w.supportWindowId=null;const d=crewSpot(sites[activeSite],w.id);walkTo(w,d.x,d.y,'build',d.scale);}else w.phase='idle';}
  ladderJob=null;
  if(SLATE)saveRoofs();
}
function coverDetour(task,site){
  const lower=windows.findIndex(win=>win.id===task.windowId);
  const cover=windows.slice(0,Math.max(0,lower)).find(win=>!win.max&&win.b[1]<task.b[1]&&win.b[3]>task.b[1]-30&&win.b[0]<site.x+ROOF_WIDTH&&win.b[2]>site.x);
  if(!cover)return;
  const sides=[-1,1].map(dir=>({dir,x:dir<0?cover.b[0]-9:cover.b[2]+9}))
    .filter(side=>side.x>8&&side.x<W-8&&clearArea(side.x-6,cover.b[1]-18,side.x+6,task.b[1],task.windowId));
  for(const id of task.workerIds){
    const w=workers[id];if(w.phase!=='windowBuild'||w.waitForClear||!sides.length)continue;
    const entry=sides.reduce((a,b)=>Math.abs(a.x-w.x)<Math.abs(b.x-w.x)?a:b);
    const far=entry.dir<0?cover.b[2]+9:cover.b[0]-9;
    const canReturn=far>=task.b[0]+6&&far<=task.b[2]-6&&clearArea(far-6,cover.b[1]-20,far+6,task.b[1],task.windowId);
    w.detour={cover:cover.id,lower:task.windowId,coverBounds:cover.b.slice(),lowerBounds:task.b.slice(),entry:entry.x,exit:far,returning:canReturn&&Math.random()<.5};
    walkTo(w,entry.x,task.b[1],'coverClimb',.52);
  }
}
function updateWindowBuildTask(dt){
  if(!windowBuildTask)return;
  const task=windowBuildTask;
  task.workerIds=task.workerIds.filter(id=>{const w=workers[id];return w&&(w.detour||w.phase==='windowBuild'||(w.phase==='walk'&&(w.onArrival==='windowBuild'||w.onArrival==='roofLanding'||w.onArrival==='ladderClimb'))||w.phase==='climb');});
  if(!task.workerIds.length){
    const completed=task.buildings.filter(h=>h.step===MAX_STEP);
    if(completed.length)windowProjects.push({...task,workerIds:[],buildings:completed});
    windowBuildTask=null;saveRoofs();return;
  }
  const working=task.workerIds.filter(id=>workers[id].phase==='windowBuild').length;
  const site=task.buildings[task.buildingIndex];
  if(!working)return;
  if(!clearArea(site.x-8,task.b[1]-(NINETIES?104:MEDIEVAL?84:42),site.x+ROOF_WIDTH+8,task.b[1],task.windowId)){coverDetour(task,site);return;}
  for(const id of task.workerIds){const w=workers[id];if(w.waitForClear){w.waitForClear=false;const p=windowCrewSpot(task,id);walkTo(w,p.x,p.y,'windowBuild',.52);}}
  task.clock+=dt*1000*working;
  if(task.clock<WINDOW_BUILDING_STEP_MS)return;
  task.clock-=WINDOW_BUILDING_STEP_MS;task.step++;task.buildings[task.buildingIndex].step=task.step;
  if(task.step<MAX_STEP)return;
  saveRoofs();
  const roofWindow=windows.find(win=>win.id===task.windowId);
  if(roofWindow)plantRoof(roofWindow,task.buildings);
  task.buildingIndex++;task.step=0;
  if(task.buildingIndex<task.buildings.length){for(const id of task.workerIds){const w=workers[id],p=windowCrewSpot(task,id);if(w.phase==='windowBuild')walkTo(w,p.x,p.y,'windowBuild',.52);}return;}
  windowProjects.push({...task,workerIds:[],buildings:task.buildings.map(b=>({...b,step:MAX_STEP}))});
  // Choose the next roof while the crew is still on the current platform.
  const destinations=windows.filter(win=>{
    if(win.id===task.windowId||win.max||win.b[1]<38||win.b[2]-win.b[0]<100)return false;
    const slots=clamp(Math.floor((win.b[2]-win.b[0]-ROOF_WIDTH)/ROOF_PITCH),1,10);
    const occupied=windowProjects.filter(p=>p.windowId===win.id).reduce((n,p)=>n+p.buildings.length,0);
    const route={windowA:task.windowId,windowB:win.id},ends=bridgeEnds(route);
    const origin=task.buildings[task.buildings.length-1].x;
    return bridgeVisible(route)&&clearArea(Math.min(origin,ends.p1.x)-8,task.b[1]-24,Math.max(origin+ROOF_WIDTH,ends.p1.x)+8,task.b[1],task.windowId)&&roofSites(win,ends.p2.x).length&&occupied<slots&&(win.b[0]>=task.b[2]||win.b[2]<=task.b[0]||win.b[3]<=task.b[1]||task.b[3]<=win.b[1]||(win.b[1]+24<task.b[1]&&ends.p1.x===ends.p2.x));
  });
  const travelers=task.workerIds.map(id=>workers[id]).filter(w=>w.dutyLeft>10&&Math.random()<.8);
  if(destinations.length&&travelers.length&&!bridgeJob&&constructionSlots()){
    const higher=destinations.filter(win=>win.b[1]<task.b[1]);
    const choices=higher.length?higher:destinations;
    const target=choices[Math.floor(Math.random()*choices.length)];
    const route={windowA:task.windowId,windowB:target.id};
    const {p1,p2}=bridgeEnds(route);
    const built=windowBridges.some(b=>(b.windowA===route.windowA&&b.windowB===route.windowB)||(b.windowA===route.windowB&&b.windowB===route.windowA));
    bridgeJob={...route,transfer:true,p2,elapsed:0,duration:built?0:8,workerIds:travelers.map(w=>w.id)};
    for(const w of travelers)walkTo(w,p1.x,p1.y-2,'bridgeBuild',.52);
    task.workerIds=task.workerIds.filter(id=>!bridgeJob.workerIds.includes(id));
  }
  for(const id of task.workerIds){
    const worker=workers[id];
    if(worker.detour)continue;
    const plants=depot()?(roofFlowers.get(task.windowId)||[]).filter(p=>
      p.kind===0&&elapsed-p.time>=18&&p.harvester==null&&roofPlantVisible(task.windowId,p)&&
      clearArea(Math.min(worker.x,p.x)-7,task.b[1]-22,Math.max(worker.x,p.x)+7,task.b[1],task.windowId)):[];
    const plant=plants[Math.floor(Math.random()*plants.length)];
    if(plant){
      plant.harvester=id;
      worker.roofTree={id:task.windowId,plant,bounds:task.b.slice()};
      walkTo(worker,plant.x-8,task.b[1],'roofChop',.52);
    }else roofExit(worker,task.b);
  }
  windowBuildTask=null;
  chooseAfterProject();
}
function replenishRoof(id){
  const win=windows.find(w=>w.id===id);
  if(!win||(roofFlowers.get(id)||[]).some(p=>roofPlantVisible(id,p)))return;
  roofFlowers.delete(id);
  const projects=windowProjects.filter(p=>p.windowId===id);
  if(windowBuildTask?.windowId===id)projects.push(windowBuildTask);
  plantRoof(win,projects.flatMap(p=>p.buildings));
}
function plantRoof(win,buildings){
  if(SLATE)return;
  const planted=(roofFlowers.get(win.id)||[]).filter(p=>!buildings.some(h=>p.x>=h.x-8&&p.x<=h.x+ROOF_WIDTH+8));
  const count=Math.min(20,Math.floor((win.b[2]-win.b[0]-20)/15));
  const flowers=Array.from({length:count},(_,i)=>({
    x:win.b[0]+8+i*(win.b[2]-win.b[0]-16)/Math.max(1,count-1),y:win.b[1],time:elapsed+i*.4+rnd(0,.8),kind:i%4,
    color:['#ff9dbc','#ffda79','#d8b4fa','#faf2d0'][i%4]
  })).filter(p=>!planted.some(old=>Math.abs(old.x-p.x)<12)&&clearArea(p.x-5,p.y-16,p.x+5,p.y,win.id)&&!buildings.some(h=>p.x>=h.x-8&&p.x<=h.x+ROOF_WIDTH+8));
  if(roofFlowers.size>=32)roofFlowers.delete(roofFlowers.keys().next().value);
  if(flowers.length&&!flowers.some(p=>p.kind===0))flowers[flowers.length-1].kind=0;
  const spread=planted.concat(flowers).sort((a,b)=>a.x-b.x);
  roofFlowers.set(win.id,spread.length<=20?spread:Array.from({length:20},(_,i)=>spread[Math.round(i*(spread.length-1)/19)]));
}
function roofPlantVisible(id,p){
  const projects=windowProjects.filter(project=>project.windowId===id);
  if(windowBuildTask?.windowId===id)projects.push(windowBuildTask);
  return clearArea(p.x-8,p.y-26,p.x+8,p.y,id)&&
    !projects.some(project=>project.buildings.some(h=>p.x>=h.x-8&&p.x<=h.x+ROOF_WIDTH+8));
}
function drawRoofFlowers(){
  if(SLATE)return;
  for(const [id,flowers] of roofFlowers){
    for(const p of flowers){
      if(!roofPlantVisible(id,p))continue;
      const age=elapsed-p.time;
      if(age<0){if(p.kind===0)box(p.x-2,p.y-3,5,3,'#926140');continue;}
      if(NINETIES){
        const plant=p.kind===0?"tree":p.kind===2?"shrub":p.kind===1?"daisy":"lavender";
        const max=periodScale[plant]*periodScale.roof;
        const growth=clamp(age/(plant==="tree"?25:6),0,1);
        if(drawPeriodPlant(ctx,plant,p.x,p.y,Math.max(1,growth*max)))continue;
      }
      if(MEDIEVAL&&age>=0){
        const key=p.kind===0?'roofTree':p.kind===2?'roofShrub':'roofFlowers';
        const scale=Math.max(.15,Math.min(1,age/(p.kind===0?18:6)));
        if(medievalSprite(ctx,key,p.x,p.y,(p.kind===0?48:38)*scale))continue;
      }
      if(p.kind===0&&age>5){
        const h=Math.min(25,6+Math.floor(age*.8));
        box(p.x-1,p.y-h,3,h,'#906541');
        box(p.x-9,p.y-h-3,19,8,'#4c8656');
        box(p.x-6,p.y-h-7,13,7,'#85ad67');
        box(p.x-4+Math.sin(elapsed*2+p.x)*2,p.y-h-5,3,2,'#b4ce78');
        continue;
      }
      if(p.kind===2&&age>5){
        const width=Math.min(14,6+Math.floor(age*.4));
        box(p.x-width/2,p.y-5,width,5,'#51834f');
        box(p.x-width/2+2,p.y-8,width-4,4,'#8eb56a');
        if(age>14)box(p.x+2,p.y-6,2,2,p.color);
        continue;
      }
      const growth=clamp((elapsed-p.time)/3,0,1);
      if(growth===0)continue;
      const height=Math.ceil(10*growth);
      box(p.x,p.y-height,2,height,'#477952');
      box(p.x-3,p.y-4,3,2,'#80af65');
      if(growth<.8)continue;
      const sway=Math.round(Math.sin(elapsed*2+p.x)*1.3);
      box(p.x+sway-3,p.y-height-3,8,4,p.color);
      box(p.x+sway-1,p.y-height-5,4,8,p.color);
      box(p.x+sway,p.y-height-2,2,2,'#ffe083');
    }
  }
}
function drawLighting(t){
  if(night>0)box(0,0,W,H,'rgba(18,27,63,'+night+')');
  for(const path of paths){
    if(path.progress<1)continue;
    const x=path.site.x+path.site.size*.72,y=laneFloor(path.site.lane);
    if(night>0){
      const glow=ctx.createRadialGradient(x,y-19,2,x,y-19,29);
      glow.addColorStop(0,'rgba(255,206,115,.55)');glow.addColorStop(1,'rgba(255,183,89,0)');
      ctx.fillStyle=glow;ctx.fillRect(x-29,y-48,58,58);
    }
    if(MEDIEVAL&&medievalSprite(ctx,'lamp',x,y,18,52))continue;
    box(x-1,y-18,2,18,'#66564b');
    box(x-4,y-24,8,7,'#594943');box(x-3,y-23,6,5,'#ffd284');
  }
  if(MEDIEVAL){
    for(const site of sites){
      if(site.step<MAX_STEP)continue;
      const chimney=medievalChimney(site.art,site.x,laneFloor(site.lane),site.size);
      if(!chimney)continue;
      for(let i=0;i<3;i++){
        const q=(t/1600+i/3)%1;
        ctx.save();ctx.globalAlpha*=.5*(1-q);
        medievalSprite(ctx,'puff',chimney.x+Math.sin(q*2+i)*3,chimney.y-q*24,6+q*10);
        ctx.restore();
      }
    }
  }
}
let slateAirportClock=0;
let lastAirportOverlay=0;
function foregroundSlateFlight(x,y,endX,endY,duration,dir){
  const host=window.chrome.webview;
  if(x===undefined){host.postMessage('flight');return;}
  const px=n=>Math.round(n*dpr);
  const pose=offset=>encodeForegroundSprite(()=>drawSlateShuttle(box,20,62,offset,dir));
  host.postMessage(['flight',px(x-20),px(y-62),px(40),px(64),px(endX-20),px(endY-62),
    Math.round(duration*1000),pose(0),pose(58)].join('|'));
}
function drawSlateWindowAirports(){
  if(SLATE_V2&&WALL)return;
  if(!PREVIEW){
    const taskbar=Math.min(H,workBottomPixels===null?H:workBottomPixels/dpr);
    const overlay=[];
    const overlayDue=performance.now()-lastAirportOverlay>=33;
    const overlayRect=supportsFlights&&!ISLAND?(x,y,w,h,color)=>{
      if(overlayDue&&w>0&&h>0&&/^#[0-9a-f]{6}$/i.test(color))overlay.push([Math.round(x*dpr),Math.round(y*dpr),Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)),color].join(','));
    }:undefined;
    slateAirportTraffic(box,windows,W,H,taskbar,slateAirportClock,clearArea,
      supportsFlights?foregroundSlateFlight:undefined,elapsed*.25,overlayRect);
    if(overlayRect&&overlayDue){
      lastAirportOverlay=performance.now();
      window.chrome.webview.postMessage('airportOverlay|'+overlay.join(';'));
    }
    return;
  }
  const left=Math.floor(W*.18),right=Math.floor(W*.82),top=Math.floor(H*.42);
  const bottom=Math.floor(H*.68);
  box(left,top,right-left,bottom-top,'#455268');
  box(left+2,top+9,right-left-4,bottom-top-11,'#a4b0c2');
  slateAirportTraffic(box,[{id:'preview-airport',b:[left,top,right,bottom]}],W,H,H,slateAirportClock,clearArea,undefined,elapsed*.25);
}
function draw(t){ctx.setTransform(renderScale,0,0,renderScale,0,0);drawBackground(t);drawSky(t);drawGarden();if(!SLATE)drawIconScaffolds();ctx.save();if(!NINETIES&&!SLATE)drawPaths();if(!SLATE)for(const s of sites.slice().sort((a,b)=>a.lane-b.lane))drawSite(s,t);drawWarehouse();drawFountain(t);drawVillage();ctx.restore();drawRoofFlowers();for(const l of finishedLadders)drawLadder(l,l.progress);if(ladderJob)drawLadder(ladderJob,ladderJob.elapsed/ladderJob.duration);for(const b of windowBridges)drawWindowBridge(b,1);if(bridgeJob)drawWindowBridge(bridgeJob,(bridgeJob.duration?bridgeJob.elapsed/bridgeJob.duration:1));for(const l of brokenLadders)drawBrokenLadder(l);for(const b of brokenBridges)drawBrokenBridge(b);for(let i=0;i<windowProjects.length;i++){const p=windowProjects[i],same=windowProjects.filter(q=>q.windowId===p.windowId),offset=windowProjects.slice(0,i).filter(q=>q.windowId===p.windowId).reduce((n,q)=>n+q.buildings.length,0),total=same.reduce((n,q)=>n+q.buildings.length,0)+(windowBuildTask&&windowBuildTask.windowId===p.windowId?windowBuildTask.buildings.length:0);drawWindowHouses(p,false,offset,total);}if(windowBuildTask){const offset=windowProjects.filter(p=>p.windowId===windowBuildTask.windowId).reduce((n,p)=>n+p.buildings.length,0),total=offset+windowBuildTask.buildings.length;drawWindowHouses(windowBuildTask,true,offset,total);}for(const w of workers.slice().sort((a,b)=>a.y-b.y))drawWorker(w,t);if(SLATE_V2)drawSlateWindowAirports();else if(SLATE)drawSlatePickups();drawLighting(t);if(citySlide&&!reducedMotion.matches){const q=clamp((Date.now()-citySlide.started)/1300,0,2);box(0,0,W,H,"rgba(26,30,40,"+(1-Math.abs(1-q))+")");}ctx.setTransform(1,0,0,1,0,0);}
let lastPaint=0;
function frame(now){
  requestAnimationFrame(frame);if(paused){lastFrame=0;return;}if(now-lastFrame<(limitedMemory?66:33))return;
  const dt=(lastFrame?Math.min((now-lastFrame)/1000,.1):.033)*simulationSpeed;lastFrame=now;elapsed+=dt;if(SLATE_V2)slateAirportClock+=dt/simulationSpeed;updateCityLife();updateWorkers(dt);brokenLadders=brokenLadders.filter(l=>elapsed-l.at<1.35);brokenBridges=brokenBridges.filter(b=>elapsed-b.at<1.25);
  for(let i=0;i<sites.length;i++){
    const s=sites[i];if(i===activeSite||!s.completedOnce||s.step<=1)continue;
    if(s.step===MAX_STEP&&s.decayDelay>0){s.decayDelay=Math.max(0,s.decayDelay-dt);continue;}
    s.decayClock=Math.min(DECAY_LAYER_MS,s.decayClock+dt*1000);
    if(s.decayClock>=DECAY_LAYER_MS&& (s.step<MAX_STEP||(constructionSlots()&&!sites.some(site=>site.step<MAX_STEP)))){s.decayClock-=DECAY_LAYER_MS;s.step--;if(s.step<=1){s.step=1;s.decayClock=0;}saveState();}
  }
  if(!SLATE_V2&&(projectFinished||elapsed>=nextLadderRoll)){
    const completedProject=projectFinished;projectFinished=false;
    nextLadderRoll=elapsed+LADDER_ROLL_SECONDS;
    const available=workers.filter(w=>w.phase==='idle'||w.phase==='build');
    if(completedProject||Math.random()<.5){
      if(!startWindowLadder())startWindowBridge();
    }else if(available.length){
      const w=available[Math.floor(Math.random()*available.length)];
      const action=Math.floor(Math.random()*5);
      if(action===0)assignLogging();
      else if(action===1)assignPathJob();
      else if(action===2)sendToRest(w);
      else if(action===3)sendToRest(w,true);
      else if(activeSite>=0&&w.phase==='idle'){
        const spot=crewSpot(sites[activeSite],w.id);
        walkTo(w,spot.x,spot.y,'build',spot.scale);
      }
    }
  }
  updateLadderJob(dt);
  updateBridgeJob(dt);
  updateWindowBuildTask(dt);
  for(const home of sites)if(home.completedOnce&&Math.abs(siteSeed(home))%2===1&&window.BUILDING_ART.includes(home.art)&&(NINETIES?home.art.home:!window.SHOP_IDS.includes(home.art.id)))
    home.familyAge=Math.min(300,(home.familyAge||0)+dt/simulationSpeed);
  if(activeSite<0&&!overMemoryTarget&&constructionSlots()&&!sites.some(site=>site.step<MAX_STEP)){
    if(addCityBuilding())sendCrewTo(nextProject());
  }
  if(activeSite<0&&!ladderJob&&!windowBuildTask&&sites.some(s=>s.step<MAX_STEP)&&workers.some(w=>w.phase==='idle'&&w.dutyLeft>10))sendCrewTo(nextProject());
  if(!citySlide&&activeSite>=0&&workers.some(w=>w.phase==='build')){
    const s=sites[activeSite];s.clock+=dt*1000*workers.filter(w=>w.phase==='build').length;
    if(s.clock>=STEP_MS){s.clock-=STEP_MS;s.step++;if(s.step>=MAX_STEP){s.step=MAX_STEP;s.clock=0;s.completedOnce=true;recruit();s.decayDelay=rnd(180,360);s.decayClock=0;if(!overMemoryTarget)addCityBuilding();sendCrewTo(nextProject());chooseAfterProject();}saveState();}
  }
  syncFallingSprites(now);
  if(now-lastPaint>=(limitedMemory?66:30)){
    lastPaint=now;updateLight();draw(now);
    if(playReactions.length){ctx.setTransform(renderScale,0,0,renderScale,0,0);drawCityPlayReactions();ctx.setTransform(1,0,0,1,0,0);}
  }
}
function start(){
  resize();
  recruit();
  if(activeSite>=0){workers.forEach((w,i)=>{const d=crewSpot(sites[activeSite],i);w.x=d.x;w.y=d.y;w.toX=d.x;w.toY=d.y;w.scale=d.scale;w.phase='build';});}
  else workers.forEach(w=>sendToRest(w));
  addEventListener('pagehide',()=>{clearFrontWorkers();if(!restartingTown){saveState();saveRoofs();}});
  if(WALL||PREVIEW){
    if(PREVIEW){addEventListener('message',ev=>{if(ev.source===parent){try{handle(typeof ev.data==='string'?JSON.parse(ev.data):ev.data);}catch(_){}}});parent.postMessage(JSON.stringify({t:'ready'}),'*');}
    else if(window.chrome&&window.chrome.webview){
      const host=window.chrome.webview;
      host.addEventListener('message',ev=>{try{handle(JSON.parse(ev.data));}catch(_){}});
      // Reload creates a new page while the host still remembers the previous window list.
      host.postMessage('ready');
    }
  }
  addEventListener('resize',resize);requestAnimationFrame(frame);
}
start();
