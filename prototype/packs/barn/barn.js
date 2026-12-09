'use strict';

const canvas=document.getElementById('art');
const ctx=canvas.getContext('2d',{alpha:false});
const options=new URLSearchParams(location.search);
const wallpaper=options.has('wallpaper');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const W=480,H=270;
let elapsed=0,last=0,speed=1,paused=false,resetMinutes=20,born=Date.now(),dayNight=options.get('dayNight')!=='0',dark=false;
let animalReactions={};
canvas.width=W;canvas.height=H;
if(wallpaper)document.body.classList.add('wall');

function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function hash(n){let x=Math.imul(n+13,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;}
function animalState(kind,time){
  if(kind==='goat'){const t=(time+25)%140;return {x:-40+t*4.8,dir:1,eating:false,walking:true};}
  const cow=kind==='cow',t=(time+(cow?20:13))%145;
  const start=cow?-50:520,target=cow?118:334,dir=cow?1:-1;
  if(t<40)return {x:start+(target-start)*t/40,dir,eating:false,walking:true};
  if(t<60)return {x:target,dir,eating:true,walking:false};
  return {x:target+dir*(t-60)*4.5,dir,eating:false,walking:true};
}
function drawAnimal(kind,state,y,time){
  const x=state.x,dir=state.dir;if(x< -65||x>W+65)return;
  const reaction=animalReactions[kind];
  if(reaction!==undefined&&time-reaction<2.5)y-=Math.abs(Math.sin((time-reaction)*7))*3;
  const part=(dx,dy,w,h,c)=>box(dir>0?x+dx:x-dx-w,y+dy,w,h,c);
  const stride=state.walking?(Math.floor(time*2.5)&1):0;
  const dip=state.eating?5+Math.floor((Math.sin(time*3)+1)/2):0;
  box(x-19,y-2,38,2,'#674b31');
  if(kind==='cow'){
    part(-18,-21,35,15,'#352f2d');part(-16,-20,31,12,'#f1e4ce');
    part(-11,-19,8,7,'#5d5750');part(2,-17,8,8,'#5d5750');part(-17,-18,3,7,'#d4c6b3');
    for(const dx of [-13,-5,6,12]){part(dx,-7,4,7+(stride&&dx<0?1:0),'#3b3532');part(dx,-2,4,2,'#211d1e');}
    part(12,-21+dip,13,13,'#352f2d');part(13,-20+dip,11,11,'#f1e4ce');
    part(20,-13+dip,8,6,'#d9a09a');part(25,-12+dip,2,2,'#6f5550');part(18,-18+dip,2,2,'#292523');
    part(14,-24+dip,3,4,'#dfd2b9');part(21,-24+dip,3,4,'#dfd2b9');
    part(-21,-20,3,10,'#4e4540');part(-23,-12,3,3,'#4e4540');
  }else if(kind==='pig'){
    part(-14,-16,27,12,'#9b6161');part(-12,-15,23,10,'#e5a5a0');
    for(const dx of [-10,-3,5,10])part(dx,-5,3,5+(stride&&dx<0?1:0),'#9b6161');
    part(9,-17+dip,10,10,'#9b6161');part(10,-16+dip,8,8,'#efb4ad');
    part(16,-12+dip,6,4,'#c87f7c');part(19,-11+dip,1,1,'#75504d');part(13,-14+dip,1,1,'#392c2d');
    part(10,-19+dip,3,3,'#c48380');part(-17,-13,4,2,'#c48380');
  }else{
    part(-13,-17,25,12,'#756e62');part(-11,-16,21,10,'#e5dfce');
    for(const dx of [-9,-3,4,9])part(dx,-5,3,5+(stride&&dx<0?1:0),'#62584b');
    part(9,-19,9,10,'#675d51');part(10,-18,7,8,'#d8cbb1');part(15,-14,5,4,'#b3a38b');
    part(12,-21,2,4,'#eee4ca');part(16,-21,2,4,'#eee4ca');part(15,-16,1,1,'#292523');
  }
  if(reaction!==undefined&&time-reaction<2.5){
    const rise=(time-reaction)*8;box(x-2,y-31-rise,5,4,'#ed8890');box(x-4,y-33-rise,3,3,'#ed8890');box(x+1,y-33-rise,3,3,'#ed8890');
  }
}
function playClick(nx,ny){
  if(paused||!Number.isFinite(nx)||!Number.isFinite(ny)||nx<0||nx>=1||ny<0||ny>=1)return;
  const x=nx*W,y=ny*H;
  for(const [kind,floor] of [['pig',230],['cow',235],['goat',213]]){
    const animal=animalState(kind,elapsed);
    if(animal.x>=-30&&animal.x<=W+30&&Math.abs(x-animal.x)<=28&&y>=floor-25&&y<=floor+2){animalReactions[kind]=elapsed;return;}
  }
}
function drawTrough(x,y){
  box(x-2,y-2,38,3,'#3d2c20');box(x,y,34,10,'#745035');box(x+2,y+2,30,6,'#9c7047');
  box(x+3,y-1,28,2,'#63804c');box(x+6,y-2,5,2,'#82a45b');box(x+19,y-2,6,2,'#82a45b');
  box(x+2,y+10,4,4,'#4e3525');box(x+28,y+10,4,4,'#4e3525');
}
function draw(){
  // Rough boards, beams and a loft give the wallpaper the feel of a barn interior.
  box(0,0,W,H,'#543322');
  for(let x=0;x<W;x+=24){
    box(x+1,0,22,190,x%48?'#70442a':'#794a2e');
    box(x+2,0,2,190,'#8a5533');box(x+22,0,2,190,'#422a1f');
    for(let i=0;i<5;i++){const y=12+Math.floor(hash(x*9+i)*167);box(x+5+Math.floor(hash(x+i*7)*12),y,1,7+Math.floor(hash(x+i)*11),'#5f3926');}
  }
  box(0,0,W,12,'#39261d');box(0,12,W,5,'#9b653b');box(0,17,W,4,'#4e3021');
  for(const x of [30,223,421]){box(x,0,15,201,'#3f291e');box(x+2,0,3,201,'#a16a3d');box(x+12,0,3,201,'#5b3924');}
  box(0,90,W,10,'#3e2a20');box(0,90,W,3,'#9b683e');box(0,101,W,5,'#4b3021');
  // Upper windows and warm light.
  for(const x of [72,327]){
    box(x-5,25,61,57,'#39291f');box(x,29,51,48,'#d9b477');
    box(x+3,32,45,42,'#eacb8d');box(x+24,29,4,48,'#745033');box(x,50,51,4,'#745033');
    box(x+5,35,16,11,'#f4d99f');box(x+31,35,13,11,'#f3d9a1');
    box(x-7,79,65,4,'#a57144');box(x-5,83,61,3,'#3b291e');
  }
  // Two individual stalls with timber gates.
  for(const x of [50,264]){
    box(x,108,119,78,'#38271e');box(x+6,112,107,68,'#68432c');
    for(let dx=9;dx<110;dx+=17){box(x+dx,113,1,65,'#8f5d37');box(x+dx+14,113,2,65,'#503324');}
    box(x+5,154,109,7,'#3b281d');box(x+5,153,109,2,'#ac7946');
    box(x+5,109,5,76,'#483022');box(x+109,109,5,76,'#483022');
    box(x+16,174,90,6,'#a16a3b');
  }
  box(393,99,5,101,'#3c291f');box(395,99,2,101,'#b17b49');
  box(411,99,5,101,'#3c291f');box(413,99,2,101,'#b17b49');
  for(let y=107;y<199;y+=15){box(396,y,18,3,'#b9824b');box(396,y+3,18,1,'#563721');}
  // Wooden floorboards keep the foreground clear for the animals.
  box(0,187,W,83,'#8d653c');box(0,187,W,5,'#513722');
  for(let y=197;y<H;y+=16){box(0,y,W,1,'#a67a48');for(let x=(y*3)%37;x<W;x+=74){box(x,y+1,2,14,'#745233');box(x+3,y+3,17,1,'#9c7041');}}
  // The cow and pig pause at separate feed troughs; a goat wanders through.
  for(const [kind,y] of [['goat',213],['cow',235],['pig',230]])drawAnimal(kind,animalState(kind,elapsed),y,elapsed);
  drawTrough(119,229);drawTrough(300,225);
  box(416,213,24,16,'#3e4444');box(418,215,20,12,'#788786');box(420,215,16,3,'#9fc0ba');box(421,228,14,2,'#4e5e5e');
  if(dark&&dayNight){box(0,0,W,H,'rgba(22,25,42,.35)');}
}
function frame(now){requestAnimationFrame(frame);if(paused){last=0;return;}if(last&&now-last<33)return;if(last)elapsed+=Math.min(.1,(now-last)/1000)*speed;last=now;if(Date.now()-born>=resetMinutes*60000){born=Date.now();elapsed=0;animalReactions={};}draw();}
if(wallpaper&&window.chrome?.webview){
  const host=window.chrome.webview;
  host.addEventListener('message',event=>{let m;try{m=JSON.parse(event.data);}catch{return;}
    if(m.t==='pause')paused=!!m.v;
    if(m.t==='playClick')playClick(m.x,m.y);
    if(m.t==='settings'){if(Number.isFinite(m.speed))speed=Math.max(.5,Math.min(2,m.speed/100));if(typeof m.dayNight==='boolean')dayNight=m.dayNight;if(typeof m.dark==='boolean')dark=m.dark;if([5,10,20,30,45,60,120].includes(m.resetMinutes))resetMinutes=m.resetMinutes;}
    if(m.t==='restartTown'){born=Date.now();elapsed=0;animalReactions={};draw();}
  });
  host.postMessage('ready');
}
draw();requestAnimationFrame(frame);
