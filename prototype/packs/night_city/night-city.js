'use strict';

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d', {alpha:false});
const cityLayers = Array.from({length:3},()=>document.createElement('canvas'));
const layerPens = cityLayers.map(layer=>layer.getContext('2d'));
const waterfront = document.createElement('canvas');
const bank = waterfront.getContext('2d');
const promenade = document.createElement('canvas');
const paving = promenade.getContext('2d');
const horizon = document.createElement('canvas');
const skylineArt = new Image();
const spriteArt = new Image();
const pierArt = new Image();
const craneRig = new Image();
const rigParts = {};
const sprites = {
  ferry:[8,131,430,224],sailboat:[460,8,421,384],tug:[904,119,419,257],
  lamp:[1499,7,108,422],beacon:[1516,59,74,89],cargo:[1012,747,87,63],tower:[151,440,141,447],facade:[453,440,427,447],
  wire:[237,12,64,860],claw:[570,8,630,856],trolley:[1234,330,532,231],
  craneMast:[974,532,175,355],craneBoom:[918,450,405,85],tree:[1352,480,396,390]
};
const sky = horizon.getContext('2d');
const waterColors = ['#193254','#1d3b5e','#244467'];
const lights = ['#ffcc77','#f7a958','#ed8c57'];
const facades = [
  ['#202957','#28386e','#183a69'],
  ['#283663','#203c66','#362c54'],
  ['#171e38','#253057','#382a4e']
];
let width, height, shore, sites, stars, reflections;
let windowBounds = [], boatRoof = null;
let elapsed = 0, last = 0, speed = 1, paused = false, memoryLimited = false;
let resetMinutes = 20, cityBorn = Date.now();
let playBoats={},playStar=null,playFireworks=[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const options = new URLSearchParams(location.search);
const wallpaper = options.has('wallpaper');

function hash(n) {
  return ((Math.imul(n ^ 9137, 1597334677) ^ Math.imul(n + 19, 3812015801)) >>> 0) / 4294967296;
}

function block(pen,x,y,w,h,color) {
  pen.fillStyle = color;
  pen.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function drawSprite(pen,name,x,y,w,h,flip=false,reveal=1,moving=false){
  if(!spriteArt.complete||!spriteArt.naturalWidth)return false;
  const [sx,sy,sw,sh]=sprites[name];
  const shown=sh*reveal;
  pen.save();
  const anchor=x+(flip?w:0);
  const snap=moving?value=>Math.round(value*2)/2:Math.round;
  pen.translate(snap(anchor),snap(y));
  if(flip)pen.scale(-1,1);
  pen.drawImage(spriteArt,sx,sy+sh-shown,sw,shown,0,-h*reveal,w,h*reveal);
  pen.restore();
  return true;
}

function tower(pen, x, base, w, h, seed, layer, crown) {
  const top = base - h;
  const draw = (dx,dy,rw,rh,color) => block(pen,x+dx,top+dy,rw,rh,color);
  const tone = facades[layer][seed % 3];
  const shade = ['#18244a','#17274b','#10162f'][layer];
  const edge = ['#31447d','#2a5683','#374575'][layer];
  draw(0,0,w,h,tone);
  draw(w-5,0,5,h,shade);
  draw(1,0,1,h,edge);
  draw(0,0,w,1,edge);
  for(let floor=12;floor<h;floor+=18)draw(2,floor,w-8,1,shade);
  if(crown===1){
    draw(w*.21,-5,w*.59,5,tone);
    draw(w*.38,-10,w*.27,5,'#4f8fba');
    draw(w*.49,-20,1,10,'#8ad4d9');
  }else if(crown===2){
    draw(3,-4,w*.44,4,shade);
    draw(w-10,-7,3,7,edge);
  }else if(crown===3){
    draw(w*.19,-7,w*.58,7,'#b36a53');
    draw(w*.32,-12,w*.33,5,'#d48c60');
    draw(w*.43,-18,w*.11,6,'#63b1c0');
    draw(w*.48,-27,1,9,'#ade7df');
  }
  const step = layer===2?6:5;
  for(let y=5;y<h-2;y+=step){
    for(let col=4;col<w-7;col+=step){
      const n=hash(seed*771+y*27+col*353);
      if(n<.29)continue;
      const color=n>.52?lights[Math.floor(n*15)%lights.length]:shade;
      const winWidth=layer===2?3:2;
      draw(col,y,winWidth,layer===2?3:2,color);
      if(layer===2&&n>.61)draw(col+2,y,1,3,'#ad6658');
      if(layer===2&&n>.82)draw(col-1,y+3,winWidth+2,1,edge);
    }
  }
}

function cacheSkyline(){
  // The artwork already contains its own complete foreground and background.
  // Cutting it into horizontal depth bands splits individual buildings.
  layerPens[0].drawImage(skylineArt,0,shore-199,width,199);
}

function rebuild(){
  height=288;
  width=Math.max(132,Math.round(height*innerWidth/Math.max(1,innerHeight)));
  for(const layer of [canvas,...cityLayers,horizon,waterfront,promenade]){
    layer.width=width*2;
    layer.height=height*2;
  }
  for(const pen of [context,...layerPens,sky,bank,paving]){
    pen.setTransform(2,0,0,2,0,0);
    pen.imageSmoothingEnabled=false;
  }
  shore=205;
  const paintSky=(...args)=>block(sky,...args);
  const draw=(...args)=>block(bank,...args);
  // Deep indigo overhead, with a violet haze where the skyline lights meet the sky.
  for(let y=0;y<=shore;y++){
    const fade=Math.pow(y/shore,1.9);
    const glow=Math.exp(-Math.pow((y-shore*.76)/(shore*.21),2));
    const r=Math.round(6+27*fade+10*glow);
    const g=Math.round(9+28*fade+6*glow);
    const b=Math.round(25+57*fade+16*glow);
    paintSky(0,y,width,1,'rgb('+r+','+g+','+b+')');
    if(y>28&&y<185){
      sky.fillStyle='rgba(105,112,178,.055)';
      for(let x=(y%3)*3;x<width;x+=9){
        if(hash(x*91+y*117)>.48)sky.fillRect(x,y,1,1);
      }
    }
  }
  for(let i=0;i<8;i++){
    const x=hash(i+391)*width,y=63+hash(i+198)*102;
    const span=34+hash(i+715)*95;
    paintSky(x,y,span,1,'rgba(113,118,183,.075)');
    paintSky(x+span*.14,y+1,span*.72,1,'rgba(109,115,171,.085)');
    paintSky(x+span*.28,y+2,span*.48,1,'rgba(90,99,158,.065)');
  }
  stars=Array.from({length:Math.round(width/6)},(_,i)=>{
    const bright=i%19===0;
    return {x:hash(i+3)*width,y:5+Math.pow(hash(i+374),1.35)*136,phase:hash(i+982)*8,
      color:['#bccce0','#647da8','#dfbba5','#83b3c4'][i%4],bright};
  });
  for(const star of stars){
    if(star.bright){
      paintSky(star.x-1,star.y,3,1,'#405475');
      paintSky(star.x,star.y-1,1,3,'#405475');
    }
    paintSky(star.x,star.y,1,1,star.color);
  }

  const landmarkX=Math.round(width*.43);
  if(skylineArt.complete&&skylineArt.naturalWidth)cacheSkyline();
  else for(let lane=0;lane<3;lane++){
    const pitch=[25,36,46][lane];
    const base=shore-(2-lane)*6;
    for(let i=-1;i<Math.ceil(width/pitch);i++){
      const seed=80+lane*140+i;
      const x=i*pitch+hash(seed+34)*9;
      const w=pitch*(.72+hash(seed)*.33);
      if(lane===2&&((x<landmarkX+35&&x+w>landmarkX-5)))continue;
      tower(layerPens[lane],x,base,w,24+hash(seed+51)*(lane===0?58:lane===1?98:72),seed,lane,seed%3);
    }
    if(lane===1)tower(layerPens[lane],landmarkX,shore-3,34,136,82,1,3);
  }

  draw(0,shore-8,width,7,'#252232');
  if(pierArt.complete&&pierArt.naturalWidth){
    for(let x=0;x<width;x+=48){
      const sourceX=700+Math.floor(hash(x+355)*620);
      bank.drawImage(pierArt,sourceX,pierArt.naturalHeight-105,220,65,x,shore-8,48,7);
    }
    draw(0,shore-8,width,1,'rgba(63,65,83,.32)');
  }
  for(let x=7;x<width;x+=14){
    draw(x-2,shore-5,8,2,'rgba(28,21,38,.55)');
    const size=9+Math.floor(hash(x)*5);
    if(drawSprite(bank,'tree',x-3,shore-1,size,size))continue;
    const treeHeight=4+Math.floor(hash(x)*4);
    draw(x,shore-treeHeight,2,treeHeight,'#304042');
    draw(x-3,shore-treeHeight-5,8,6,'#183b42');
    draw(x-2,shore-treeHeight-6,5,2,'#245249');
    draw(x-4,shore-treeHeight-3,9,2,'#1a4645');
    draw(x-3,shore-treeHeight-5,2,2,'#2b5a54');
    draw(x+1,shore-treeHeight-1,4,2,'#102832');
    draw(x+1,shore-3,1,2,'#6a5658');
  }
  draw(0,shore-2,width,3,'#343453');
  draw(0,shore+1,width,2,'#191c35');
  reflections=Array.from({length:Math.round(width/8)},(_,i)=>({
    x:hash(i+161)*width,y:shore+6+hash(i+370)*77,
    length:2+hash(i+78)*8,phase:hash(i+789)*7
  }));
  sites=[
    {x:width*.26,y:shore-2,w:23,h:86,depth:0,art:'tower'},
    {x:width*.66,y:shore-2,w:34,h:55,depth:1,art:'facade'},
    {x:width*.07,y:shore-2,w:24,h:89,depth:0,art:'tower'},
    {x:width*.80,y:shore-2,w:28,h:77,depth:1,art:'tower'}
  ];
  cachePromenade();
  refreshBoatRoof();
}

function removeRigFringe(pixels){
  for(let i=3;i<pixels.length;i+=4){
    const alpha=pixels[i];
    // Reject the atlas haze, then shade the remaining metal to match the boom.
    pixels[i]=alpha<=155?0:Math.round((alpha-155)*255/100);
    if(pixels[i]===0)continue;
    pixels[i-3]=Math.round(pixels[i-3]*.72);
    pixels[i-2]=Math.round(pixels[i-2]*.72);
    pixels[i-1]=Math.round(pixels[i-1]*.78);
  }
}

function cacheCraneRig(){
  for(const name of ['trolley','wire','claw']){
    const [sx,sy,w,h]=sprites[name];
    const part=document.createElement('canvas');
    part.width=w;
    part.height=h;
    const pen=part.getContext('2d');
    pen.drawImage(craneRig,sx,sy,w,h,0,0,w,h);
    const frame=pen.getImageData(0,0,w,h);
    removeRigFringe(frame.data);
    pen.putImageData(frame,0,0);
    rigParts[name]=part;
  }
}

function drawRigPart(name,x,base,width,height){
  if(!rigParts[name])return false;
  context.drawImage(rigParts[name],Math.round(x*2)/2,base-height,width,height);
  return true;
}

function craneHoist(draw,hook,cableTop,bottom,seconds){
  const x=Math.round(hook);
  const phase=.5-.5*Math.cos(seconds*Math.PI/11);
  const clawY=Math.round(cableTop+8+Math.max(0,bottom-cableTop-25)*phase);

  if(!drawRigPart('trolley',x-4,cableTop+1,8,3.5)){
    draw(x-3,cableTop-2,7,3,'#775e69');
  }
  const wireTop=cableTop+1;
  if(!drawRigPart('wire',x-.75,clawY,1.5,clawY-wireTop)){
    draw(x,wireTop,1,clawY-wireTop,'#756879');
  }
  if(!drawSprite(context,'cargo',x-4,clawY+17,8,6,false,1,true)){
    draw(x-4,clawY+11,8,6,'#493547');
  }
  if(!drawRigPart('claw',x-5,clawY+14,10,14)){
    draw(x-4,clawY+5,9,2,'#9a8285');
    draw(x-4,clawY+7,2,6,'#9a8285');
    draw(x+3,clawY+7,2,6,'#9a8285');
  }
}

function craneBeacon(draw,x,y,seconds){
  const pulse=.55+.45*Math.pow(.5+.5*Math.cos(seconds*Math.PI*.55),3);
  draw(x-2,y-7,7,5,'rgba(248,92,73,'+pulse*.21+')');
  if(!drawSprite(context,'beacon',x-1,y,5,6))draw(x,y-5,3,4,'#cf685d');
  draw(x,y-4,2,2,'rgba(255,124,88,'+pulse+')');
}

function drawConstruction(depth){
  const age=elapsed%640;
  for(let i=0;i<sites.length;i++){
    const {x,y,w,h,art,depth:level}=sites[i];
    if(level!==depth)continue;
    const started=age-i*108;
    const progress=Math.min(1,Math.max(0,started/108));
    if(started<0)continue;
    const built=Math.min(h,Math.floor(progress*h/3)*3+8);
    if(!drawSprite(context,art,x,y,w,h,false,built/h)){
      tower(context,x,y,w,built,191+i,depth+1,progress===1?1:0);
    }
  }
}

function drawActiveCrane(draw){
  const age=elapsed%640;
  const index=Math.floor(age/108);
  const site=sites[index];
  if(!site)return;
  const {x,y,w,h}=site;
  const started=age-index*108;
  const built=Math.min(h,Math.floor(started*h/324)*3+8);
  const mast=x+w+5,top=y-h-14;
  const reach=10+Math.round((.5+.5*Math.sin(elapsed*.13))*21);
  const craneHeight=y-top;
  if(drawSprite(context,'craneMast',mast-7,y,19,craneHeight-12)){
    drawSprite(context,'craneBoom',mast-38,top+14,54,14,true);
    const hook=x+w*(.5+.24*Math.sin(started*.12));
    craneHoist(draw,hook,top+14,Math.max(top+24,y-built-2),started);
    craneBeacon(draw,mast-1,top,started);
    return;
  }
  draw(mast,top,4,y-top,'#302c46');
  draw(mast,top,1,y-top,'#a67a68');
  draw(mast+3,top,1,y-top,'#6c5971');
  for(let row=top+5;row<y;row+=6){
    draw(mast,row,4,1,'#997266');
    draw(mast+1,row+2,2,1,'#775d6d');
  }
  draw(mast-34,top,42,2,'#a58472');
  draw(mast-34,top+2,42,1,'#554155');
  for(let dx=-32;dx<6;dx+=5)draw(mast+dx,top+1,2,1,'#d09870');
  draw(mast+2,top+3,7,4,'#614a5f');
  draw(mast+3,top+4,2,1,'#d99b72');
  craneHoist(draw,mast-reach,top+3,Math.max(top+24,y-built-2),started);
  craneBeacon(draw,mast,top,started);
}

function drawBoat(draw,x,y,type,dir,onRoof=false){
  const [name,w,h]=[['tug',27,16],['ferry',32,17],['sailboat',24,24]][type];
  const scale=onRoof?.67:1;
  const spriteWidth=Math.round(w*scale*2)/2,spriteHeight=Math.round(h*scale*2)/2;
  if(drawSprite(context,name,x-spriteWidth/2,y+1,spriteWidth,spriteHeight,dir<0,1,true))return;
  const part=(dx,dy,w,h,color)=>draw(x+(dir>0?dx:-dx-w),y+dy,w,h,color);
  part(-10,1,21,1,'#172443');
  part(-10,-3,20,4,'#29213f');
  part(-8,0,16,1,'#382841');
  part(-11,-3,23,1,'#ac7166');
  part(9,-2,2,2,'#5d3d55');
  if(type===0){
    part(-8,-8,14,5,'#654258');
    part(-9,-9,16,1,'#a5766d');
    part(3,-11,2,3,'#563951');
    for(const col of [-6,-2,2])part(col,-7,2,2,'#f5b474');
    part(-8,-4,14,1,'#865959');
  }else if(type===1){
    part(-7,-7,14,4,'#394c6b');
    part(-8,-8,15,1,'#8192a0');
    part(-4,-10,8,2,'#4c607e');
    for(const col of [-5,-1,3])part(col,-7,2,2,'#e7b579');
    part(-8,-4,15,1,'#688594');
    part(5,-6,1,2,'#a17b76');
  }else{
    part(-2,-13,1,10,'#b48b79');
    part(-2,-12,4,2,'#9b7f96');
    part(-1,-10,5,2,'#cb9b96');
    part(-1,-8,7,4,'#ddad8d');
    part(4,-6,2,2,'#f1bf91');
    part(-7,-5,5,2,'#79536b');
  }
  part(8,-3,1,1,'#ffcf82');
  part(-9,-3,1,1,'#b95660');
}
const boatRoutes=[[0,7,238,.21,1],[1,6,221,.57,-1],[2,7,257,.78,1]];
const playColors=['#ffd585','#ef9d86','#a8d7dc','#c8b4e1','#efc17a'];
function boatX(rate,y,offset,dir){
  const left=-20,right=pierEdge(y)+28,distance=right-left;
  const position=(elapsed*rate+distance*offset)%distance;
  return dir>0?left+position:right-position;
}
function launchFleet(colorIndex){
  if(paused||!Number.isInteger(colorIndex)||colorIndex<0||colorIndex>=playColors.length)return;
  const color=playColors[colorIndex];
  for(const [,rate,floor,offset,dir] of boatRoutes){
    const x=boatX(rate,floor,offset,dir);
    if(x< -16||x>width+16)continue;
    const count=(Math.random()<.35?2:1)*3;
    for(let i=0;i<count;i++)playFireworks.push({x,y:floor-18,at:elapsed+i*.18,color,dx:(Math.random()-.5)*100,target:Math.max(4,Math.min(floor-30,shore*(.08+Math.random()*.36)))});
  }
  if(playFireworks.length>72)playFireworks.splice(0,playFireworks.length-72);
}
function playClick(nx,ny){
  if(paused||!Number.isFinite(nx)||!Number.isFinite(ny)||nx<0||nx>=1||ny<0||ny>=1)return;
  const x=nx*width,y=ny*height;
  for(let i=boatRoutes.length-1;i>=0;i--){
    const [type,rate,floor,offset,dir]=boatRoutes[i],bx=boatX(rate,floor,offset,dir);
    if(bx>=-20&&bx<=width+20&&Math.abs(x-bx)<=16&&y>=floor-(type===2?24:17)&&y<=floor+2){
      const colorIndex=Math.floor(Math.random()*playColors.length),color=playColors[colorIndex];
      playBoats[type]={at:elapsed,color};
      if(Math.random()<1/3){launchFleet(colorIndex);if(typeof window!=='undefined'&&wallpaper&&window.chrome?.webview)window.chrome.webview.postMessage('nightFirework|'+colorIndex);}
      return;
    }
  }
  const star=stars.find(s=>Math.abs(s.x-x)<5&&Math.abs(s.y-y)<5);
  if(star)playStar={x:star.x,y:star.y,at:elapsed};
}

function visibleRoofSpans([left,top,right],foreground){
  let spans=[[Math.max(4,left),Math.min(width-4,right)]];
  for(const {b:[l,t,r,bottom]} of foreground){
    if(t>=top||bottom<=top-22)continue;
    spans=spans.flatMap(([start,end])=>r<=start||l>=end?[[start,end]]:[[start,l-2],[r+2,end]]);
  }
  return spans.filter(([start,end])=>end-start>=26);
}

function refreshBoatRoof(){
  const ratio=window.devicePixelRatio||1;
  const sx=width/Math.max(1,innerWidth)/ratio;
  const sy=height/Math.max(1,innerHeight)/ratio;
  const windows=options.has('preview')?
    [{b:[width*.2,91,width*.8,171]}]:
    windowBounds.map(({b,max})=>({b:b.map((n,i)=>n*(i%2===0?sx:sy)),max}));
  boatRoof=null;
  for(const [i,{b,max}] of windows.entries()){
    const y=b[1];
    if(max||y<13||y>=height-5)continue;
    for(const [left,right] of visibleRoofSpans(b,windows.slice(0,i))){
      if(!boatRoof||right-left>boatRoof.right-boatRoof.left)boatRoof={left,right,y};
    }
  }
}

function drawWindowBoat(draw){
  if(!boatRoof)return;
  const {left,right,y}=boatRoof;
  const start=left+10,end=right-10;
  const duration=Math.max(1,(end-start)/7);
  const trip=(elapsed/duration)%2;
  const phase=trip<=1?trip:2-trip;
  const progress=phase*phase*(3-2*phase);
  context.save();
  context.filter='brightness(1.55) saturate(1.12)';
  drawBoat(draw,start+(end-start)*progress,y-1,0,1,true);
  context.restore();
}

function pierEdge(y){
  return Math.round(width*(1-.52*Math.max(0,(y-shore-2)/(height-shore-2))));
}

function cachePromenade(){
  const draw=(...rect)=>block(paving,...rect);
  const stone=['#302d48','#35334f','#383553','#3d3855','#33314c'];
  if(pierArt.complete&&pierArt.naturalWidth){
    const left=pierEdge(height);
    paving.drawImage(pierArt,left,shore+2,width-left,height-shore-2);
  }else for(let y=shore+6;y<height;y++){
    const edge=pierEdge(y);
    const row=Math.floor((y-shore)/7);
    draw(edge,y,width-edge,1,'#28273f');
    if((y-shore)%7!==0){
      for(let x=edge-(row%2)*9;x<width;x+=18){
        const left=Math.max(x+1,edge+3);
        const right=Math.min(width,x+18);
        if(right>left)draw(left,y,right-left,1,stone[Math.floor(hash(x+row*49)*stone.length)]);
      }
    }
    draw(edge-5,y,5,1,'#202237');
    draw(edge-4,y,3,1,'#55536b');
    if((y-shore)%5===0)draw(edge-5,y,4,1,'#333047');
    draw(edge-4,y-9,3,1,'#637d98');
    draw(edge-3,y-8,2,1,'#333c58');
    draw(edge-3,y-4,2,1,'#3d4a63');
    if((y-shore)%7===0){
      draw(edge-4,y-10,2,11,'#1d263d');
      draw(edge-4,y-10,3,2,'#728396');
      draw(edge-4,y-8,1,8,'#4c5370');
    }
  }
  for(const offset of [29,50,74]){
    const y=shore+offset,x=pierEdge(y)+15;
    for(const [dx,dy,w,color] of [[-4,-2,15,'rgba(224,151,85,.20)'],[-8,0,25,'rgba(215,133,78,.16)'],[-10,1,30,'rgba(192,117,73,.10)'],[-7,2,24,'rgba(200,129,76,.07)']])
      draw(x+dx,y+dy,w,1,color);
    const lampHeight=19+offset*.37;
    if(!drawSprite(paving,'lamp',x-2,y,Math.round(lampHeight*.26),lampHeight)){
      draw(x,y-18,2,18,'#2a253e');
      draw(x-2,y-19,6,3,'#e8ac72');
    }
  }
}

function drawScene(){
  context.drawImage(horizon,0,0,width,height);
  const draw=(...args)=>block(context,...args);
  for(let i=0;i<stars.length;i+=5){
    const star=stars[i];
    if(Math.sin(elapsed*.65+star.phase)>.75)draw(star.x,star.y,1,1,'#d1e6e7');
  }

  const travel=(elapsed%59-12)/9;
  if(travel>=0&&travel<=1){
    const x=width+6-(width+60)*travel;
    const y=18+105*travel+21*travel*travel;
    const slope=(105+42*travel)/(width+60);
    context.save();
    for(let i=17;i>=0;i--){
      const offset=i*3;
      context.globalAlpha=Math.pow(1-i/18,1.55)*.8;
      context.fillStyle=i===0?'#eef4e9':i<4?'#a6dbe4':'#648ec3';
      context.fillRect(x+offset,y-offset*slope,3,i<2?1.5:1);
    }
    context.restore();
  }
  for(let depth=0;depth<cityLayers.length;depth++){
    context.drawImage(cityLayers[depth],0,0,width,height);
  }
  drawActiveCrane(draw);
  for(let depth=0;depth<2;depth++)drawConstruction(depth);
  context.drawImage(waterfront,0,0,width,height);
  draw(0,shore+3,width,height-shore,'#101f44');
  context.save();
  context.globalAlpha=.11;
  context.translate(0,shore+4);
  context.scale(1,-.68);
  for(const layer of cityLayers)context.drawImage(layer,0,-shore,width,height);
  context.restore();
  for(let i=0;i<reflections.length;i++){
    const r=reflections[i];
    const glide=Math.sin(elapsed*.56+r.phase);
    context.fillStyle=waterColors[i%waterColors.length];
    context.fillRect(r.x+glide*2,r.y,r.length+glide,0.75);
  }
  for(const [type,rate,y,offset,dir] of boatRoutes){
    // Wrap only after the entire boat is off the left edge or behind the pier.
    const x=boatX(rate,y,offset,dir);
    drawBoat(draw,x,y,type,dir);
    const note=playBoats[type],age=note?elapsed-note.at:-1;
    if(age>=0&&age<3){
      context.save();
      for(let i=0;i<2;i++){const a=age-i*.55;if(a<0||a>2)continue;const nx=x+7+i*5+Math.sin(a*3+i),ny=y-22-a*8-i*2;
        context.globalAlpha=.72*Math.min(1,(2-a)*2);draw(nx,ny-3,1,4,note.color);draw(nx,ny-3,2,1,note.color);draw(nx-1,ny,2,1,note.color);}
      context.restore();
    }
  }
  playFireworks=playFireworks.filter(f=>elapsed-f.at<3.1);
  for(const firework of playFireworks){
    const age=elapsed-firework.at,target=firework.target;
    if(age<0)continue;
    context.save();
    if(age<1.6){const p=age/1.6,x=firework.x+firework.dx*p,y=firework.y+(target-firework.y)*p;
      context.globalAlpha=.8;draw(x,y,1,2,firework.color);context.globalAlpha=.35;draw(x-firework.dx*.015,y+3,1,2,firework.color);}
    else{const q=(age-1.6)/1.5,r=2+q*19,fade=(1-q)*(1-q*.45);
      for(let i=0;i<18;i++){
        const seed=hash(i*71+Math.round(firework.x)*3),a=i*Math.PI*2/18+(seed-.5)*.24,reach=r*(.62+seed*.5);
        const x=firework.x+firework.dx+Math.cos(a)*reach,y=target+Math.sin(a)*reach*.78+q*q*5;
        context.globalAlpha=fade*(.45+seed*.45);draw(x,y,1,1,i%4===0?'#f4d5a3':firework.color);
        if(q<.82){context.globalAlpha=fade*.32;draw(x-Math.cos(a)*(2+q*3),y-Math.sin(a)*(2+q*3)*.78,1,1,firework.color);}
      }
      if(q<.2){context.globalAlpha=(.2-q)*1.5;draw(firework.x+firework.dx,target,1,1,'#f4d5a3');}
    }
    context.restore();
  }
  if(playStar){
    const age=elapsed-playStar.at;
    if(age<1.6){const x=playStar.x+age*55,y=playStar.y+age*20;for(let i=0;i<8;i++)draw(x-i*3,y-i,2,1,i<2?'#fff5cf':'#94cae6');}
    else playStar=null;
  }

  context.drawImage(promenade,0,0,width,height);
  const near=Math.round(width*.90);
  if(width>=320&&!drawSprite(context,'facade',near,height+1,Math.round(height*.65),height*1.07)){
    draw(near,0,width-near,height,'#28223d');
    draw(near,0,3,height,'#424b71');
    draw(near+3,0,3,height,'#182140');
    for(let y=0;y<height-28;y+=4){
      const phase=y%8===0?0:4;
      for(let x=near+6-phase;x<width;x+=8){
        const tone=['#352944','#312743','#362740'][Math.floor(hash(x*31+y*71)*3)];
        draw(x,y,7,3,tone);
        if(hash(x+y*17)>.82)draw(x+1,y,4,1,'#473049');
      }
    }
    for(let floor=10;floor<height-32;floor+=32){
      draw(near+5,floor-2,width-near-5,2,'#3e476c');
      for(let x=near+10;x<width;x+=18){
        const lit=hash(x*177+floor)>.34;
        draw(x-2,floor+3,13,19,'#17203c');
        draw(x-1,floor+2,11,1,'#647295');
        draw(x,floor+4,9,15,lit?'#e89a62':'#242c4e');
        if(lit){draw(x+5,floor+4,4,15,'#b46756');draw(x+1,floor+6,2,11,'#f2b478');}
        draw(x+4,floor+4,1,15,'#593d58');
        draw(x,floor+11,9,1,'#593d58');
        draw(x-2,floor+20,13,2,'#4b5279');
      }
    }
    draw(near-4,height-29,width-near+4,4,'#51527c');
    draw(near-3,height-27,width-near+3,2,'#222641');
    draw(near+8,height-25,22,25,'#4d304c');
    draw(near+11,height-23,16,23,'#e79359');
    draw(near+13,height-22,3,20,'#f5be7c');
    draw(near+18,height-23,1,23,'#a35d52');
    draw(near+11,height-23,16,2,'#f9c486');
    draw(near+9,height-2,20,2,'#735166');
  }
  if(!wallpaper)drawWindowBoat(draw);
}

function frame(now){
  requestAnimationFrame(frame);
  if(paused){last=0;return;}
  if(Date.now()-cityBorn>=resetMinutes*60000){cityBorn=Date.now();elapsed=0;last=0;playBoats={};playStar=null;playFireworks=[];rebuild();}
  const interval=1000/(memoryLimited||reduced.matches?30:60);
  if(last&&now-last<interval-1) return;
  if(last)elapsed+=Math.min(.1,(now-last)/1000)*(reduced.matches?.18:speed);
  last=now;
  drawScene();
}

addEventListener('resize',()=>{rebuild();drawScene();});
skylineArt.addEventListener('load',()=>{rebuild();drawScene();});
skylineArt.src='skyline-art.png';
spriteArt.addEventListener('load',()=>{rebuild();drawScene();});
spriteArt.src='waterfront-sprites.png';
pierArt.addEventListener('load',()=>{rebuild();drawScene();});
pierArt.src='pier-art.png';
craneRig.addEventListener('load',()=>{cacheCraneRig();drawScene();});
craneRig.src='crane-rig.png';
if(wallpaper&&window.chrome?.webview){
  const host=window.chrome.webview;
  host.addEventListener('message',event=>{
    let message;
    try{message=JSON.parse(event.data);}catch{return;}
    if(message.t==='windows'&&Array.isArray(message.r)){
      windowBounds=message.r.filter(w=>Array.isArray(w.b)&&w.b.length===4&&w.b.every(Number.isFinite));
      refreshBoatRoof();
    }
    if(message.t==='pause')paused=!!message.v;
    if(message.t==='playClick')playClick(message.x,message.y);
    if(message.t==='nightFireworkFleet')launchFleet(message.color);
    if(message.t==='memory')memoryLimited=!!message.limited;
    if(message.t==='settings'&&Number.isFinite(message.speed))speed=Math.max(.5,Math.min(2,message.speed/100));
    if(message.t==='settings'&&[5,10,20,30,45,60,120].includes(message.resetMinutes))resetMinutes=message.resetMinutes;
    if(message.t==='restartTown'){cityBorn=Date.now();elapsed=0;playBoats={};playStar=null;playFireworks=[];drawScene();}
  });
  host.postMessage('ready');
}
rebuild();
drawScene();
requestAnimationFrame(frame);
