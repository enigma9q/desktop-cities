'use strict';

const canvas=document.getElementById('art');
const ctx=canvas.getContext('2d',{alpha:false});
const options=new URLSearchParams(location.search);
const wallpaper=options.has('wallpaper');
const W=640,H=360;
let elapsed=0,last=0,speed=1,paused=false,resetMinutes=20,born=Date.now(),dayNight=options.get('dayNight')!=='0',dark=false;
canvas.width=W;canvas.height=H;
if(wallpaper)document.body.classList.add('wall');
function box(x,y,w,h,color){if(w<=0||h<=0)return;ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function hash(n){let x=Math.imul(n+29,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;}
function vehicleSpec(index){
  const emergency=index%10===9;
  const kind=emergency?(Math.floor(index/10)%2?'fire':'police'):['car','car','truck','car','bus','car','truck','car','bus'][index%10];
  return {kind,emergency,color:['#d55748','#e0b151','#4f83a0','#759464','#d8ddd8'][Math.floor(hash(index*23)*5)],velocity:((emergency?52:kind==='truck'?23:kind==='bus'?26:29)+hash(index*17)*7)*.5};
}
let vehicles=[],aircraft=[];
function resetTraffic(){
  vehicles=Array.from({length:20},(_,i)=>{
    const lane=i%4,dir=lane<2?1:-1,distance=(hash(i*31)*900)%(W+130);
    return {spec:vehicleSpec(i),x:dir>0?distance-65:W+65-distance,y:[238,265,312,339][lane],dir,boost:0,busTime:null,responding:false};
  });
  aircraft=[{kind:'plane',x:30,y:55,dir:1,velocity:18},{kind:'helicopter',x:W+50-260,y:100,dir:-1,velocity:13}];
}
function busFactor(time){
  if(time<1.5)return Math.max(0,1-time/1.5);
  if(time<5.5)return 0;
  return Math.min(1,(time-5.5)/1.5);
}
function advanceTraffic(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  for(const v of vehicles){
    let distance;
    if(v.busTime!==null){
      distance=v.spec.velocity*dt*busFactor(v.busTime+dt/2);
      v.busTime+=dt;if(v.busTime>=7)v.busTime=null;
    }else{
      const boosted=Math.min(dt,v.boost);
      distance=v.spec.velocity*(dt*(v.responding?1.6:1)+boosted*.8);
      v.boost=Math.max(0,v.boost-dt);
    }
    v.x+=v.dir*distance;
    if(v.x>W+65||v.x< -65){v.x=v.dir>0?-65:W+65;v.boost=0;v.busTime=null;v.responding=false;}
  }
  for(const a of aircraft){
    a.x+=a.dir*a.velocity*dt;
    if(a.x>W+50||a.x< -50)a.x=a.dir>0?-50:W+50;
  }
}
function contains(bounds,x,y){return x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom;}
function playClick(nx,ny){
  if(paused||!Number.isFinite(nx)||!Number.isFinite(ny)||nx<0||nx>=1||ny<0||ny>=1)return false;
  const x=nx*W,y=ny*H;
  // Aircraft are painted above traffic, so test them first and from front to back.
  for(let i=aircraft.length-1;i>=0;i--){
    const a=aircraft[i],height=a.kind==='plane'?11:19;
    if(contains({left:a.x-23,right:a.x+23,top:a.y-height,bottom:a.y+1},x,y)){a.dir=-a.dir;return true;}
  }
  for(let i=vehicles.length-1;i>=0;i--){
    const v=vehicles[i],long=v.spec.kind==='truck'||v.spec.kind==='bus'||v.spec.kind==='fire',half=long?22:13;
    if(!contains({left:v.x-half,right:v.x+half,top:v.y-(long?18:16),bottom:v.y+2},x,y))continue;
    if(v.spec.emergency){v.responding=true;return true;}
    if(v.spec.kind==='car'){
      if(Math.random()<.5){v.dir=-v.dir;v.boost=0;}
      else v.boost=6;
      return true;
    }
    if(v.spec.kind==='bus'){v.busTime=0;return true;}
    return false;
  }
  return false;
}
function restartTraffic(){born=Date.now();elapsed=0;resetTraffic();}
function drawVehicle(x,y,dir,spec,time){
  // Snap the whole sprite once so its lights and body move as one pixel grid.
  x=Math.round(x);y=Math.round(y);
  const part=(dx,dy,w,h,c)=>box(x+(dir>0?dx:-dx-w),y+dy,w,h,c);
  const kind=spec.kind,body=kind==='fire'?'#d6443a':kind==='police'?'#e2e8e4':spec.color;
  const long=kind==='truck'||kind==='bus'||kind==='fire',len=long?43:25;
  part(-len/2,-8,len,6,'#293844');
  if(kind==='truck'){
    part(-20,-16,27,9,'#e2d5b9');part(-19,-15,25,7,'#c7c9bd');part(7,-12,12,9,'#62879c');part(9,-11,6,3,'#b9d1d4');
  }else if(kind==='bus'){
    part(-20,-16,39,12,'#d7ad59');part(-19,-15,37,8,'#e8c67d');for(let i=-16;i<14;i+=7)part(i,-13,5,4,'#86a7b0');
  }else if(kind==='fire'){
    part(-20,-15,38,10,body);part(-18,-13,22,4,'#f1e0ca');part(5,-13,10,4,'#8eb3bd');part(-16,-8,20,1,'#eed29d');
  }else{
    part(-12,-10,24,7,body);part(-7,-14,14,5,kind==='police'?'#edf0e7':body);part(-5,-13,10,3,'#96bbc5');
    if(kind==='police')part(-10,-7,19,2,'#345577');
  }
  for(const wheel of (long?[-13,11]:[-8,6])){part(wheel,-3,5,4,'#202930');part(wheel+1,-2,3,2,'#a6afb0');}
  part(len/2-2,-7,2,2,'#fff0b0');part(-len/2,-7,2,2,'#e77b67');
  if(spec.emergency){const lit=Math.floor(time*5)%2===0;part(-2,long?-18:-16,3,2,lit?'#ff574d':'#712d30');part(1,long?-18:-16,3,2,lit?'#80c9f1':'#274760');}
}
function drawPlane(x,y,dir){
  const p=(dx,dy,w,h,c)=>box(x+(dir>0?dx:-dx-w),y+dy,w,h,c);
  p(-21,-10,7,7,'#6b8796');p(-18,-7,36,6,'#eff0e6');p(13,-6,9,4,'#f9f8ed');p(-5,-11,11,5,'#b7c8cb');p(-6,-5,18,2,'#658494');for(let i=-12;i<12;i+=5)p(i,-6,2,2,'#49687b');
}
function drawHelicopter(x,y,dir,time){
  const p=(dx,dy,w,h,c)=>box(x+(dir>0?dx:-dx-w),y+dy,w,h,c);
  const rotor=30+Math.round(Math.abs(Math.sin(time*8))*12);
  box(x-rotor/2,y-19,rotor,1,'#536b75');p(-1,-18,2,4,'#526776');p(-18,-10,12,2,'#627e8a');p(-18,-14,2,6,'#627e8a');
  p(-7,-13,21,9,'#d5e0dc');p(-5,-12,16,5,'#7197a6');p(5,-11,7,3,'#bcd8d7');p(-6,-3,19,2,'#465f6a');p(-4,-5,2,3,'#465f6a');p(9,-5,2,3,'#465f6a');
}
function draw(){
  box(0,0,W,H,'#a6cddb');box(0,118,W,44,'#bfd6d3');
  for(let i=0;i<5;i++){const x=((i*151+elapsed*(2+i*.2))%(W+120))-60,y=20+i*14;box(x,y,55,7,'#edf2e8');box(x+9,y-5,33,6,'#f8f6e9');}
  box(0,149,W,28,'#9bbab0');
  for(let i=0;i<27;i++){const x=i*27,h=12+Math.floor(hash(i)*27);box(x,154-h,20,h,'#8aa9a5');box(x+3,156-h,13,2,'#a3bdb5');}
  box(0,170,W,35,'#9fb58d');box(0,185,W,18,'#789667');
  for(let x=14;x<W;x+=49){const h=12+Math.floor(hash(x)*10);box(x,190-h,4,h,'#695947');box(x-5,184-h,14,10,'#668b65');box(x-3,181-h,10,8,'#7da175');}
  // Two carriageways, with fixed lane markings and a planted central divider.
  box(0,204,W,8,'#6d7773');box(0,212,W,66,'#424e55');box(0,278,W,8,'#9dada1');box(0,286,W,66,'#424e55');box(0,352,W,8,'#6b7771');
  box(0,214,W,2,'#e5e3ca');box(0,274,W,2,'#e5e3ca');box(0,288,W,2,'#e5e3ca');box(0,348,W,2,'#e5e3ca');
  for(let x=0;x<W;x+=48){box(x,244,26,2,'#c8d3c9');box(x,318,26,2,'#c8d3c9');box(x+8,281,11,2,'#748e72');}
  for(const v of vehicles)drawVehicle(v.x,v.y,v.dir,v.spec,v.responding?elapsed*1.6:elapsed);
  for(const a of aircraft){if(a.kind==='plane')drawPlane(a.x,a.y,a.dir);else drawHelicopter(a.x,a.y,a.dir,elapsed);}
  if(dark&&dayNight)box(0,0,W,H,'rgba(24,35,57,.38)');
}
function frame(now){requestAnimationFrame(frame);if(paused){last=0;return;}if(last&&now-last<33)return;const dt=last?Math.min(.1,(now-last)/1000)*speed:0;last=now;elapsed+=dt;advanceTraffic(dt);if(Date.now()-born>=resetMinutes*60000)restartTraffic();draw();}
if(wallpaper&&window.chrome?.webview){
  const host=window.chrome.webview;host.addEventListener('message',event=>{let m;try{m=JSON.parse(event.data);}catch{return;}
    if(m.t==='pause')paused=!!m.v;
    if(m.t==='settings'){if(Number.isFinite(m.speed))speed=Math.max(.5,Math.min(2,m.speed/100));if(typeof m.dayNight==='boolean')dayNight=m.dayNight;if(typeof m.dark==='boolean')dark=m.dark;if([5,10,20,30,45,60,120].includes(m.resetMinutes))resetMinutes=m.resetMinutes;}
    if(m.t==='playClick')playClick(m.x,m.y);
    if(m.t==='restartTown'){restartTraffic();draw();}
  });host.postMessage('ready');
}
resetTraffic();draw();requestAnimationFrame(frame);
