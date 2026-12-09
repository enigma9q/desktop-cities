'use strict';

const periodScale={adult:68,child:46,dog:32,cat:24,tree:106,shrub:32,tuft:10,daisy:12,lavender:14,"pink-flower":12,roof:52/172};

// Original sprites, drawn on a 64-unit grid. Positions are relative to the
// worker's feet, so the same character works in the city and native overlay.
function drawNinetiesWorker(w, now, rect, ctx){
  const walking=['walk','climb','harvestClimb'].includes(w.phase);
  const working=['build','windowBuild','ladderBuild','bridgeBuild','pave','chop','roofChop'].includes(w.phase);
  const resting=['rest','sleep'].includes(w.phase);
  const crouch=resting?5:0;
  const stride=walking?Math.round(Math.sin(now/95+w.gait)*4):0;
  const hand=working?Math.round(Math.sin((now+w.hammerOffset)/100)*5):0;
  const height=w.periodHeight??(periodScale.adult*w.scale);
  const scale=height/47;
  const pixel=(x,y,width,height,color)=>rect(w.x+x*scale,w.y+(y+crouch)*scale,width*scale,height*scale,color);
  const ink='#29283a', hair=w.civilian?(w.hair||'#382f36'):'#5b352b', skin=w.skin||'#dd9a71', light=w.light||'#ffd0a5';
  const denim='#405b87', seam='#7191ac', teal=w.coat||'#398c8d', mint=w.trim||'#83c2b1';
  if(w.phase==='fall'&&w.t>=.2){
    pixel(-19,-51,38,5,ink);pixel(-16,-55,32,5,'#dc6f66');
    pixel(-11,-58,22,5,'#ed9380');pixel(-4,-59,8,8,'#ffce93');
    pixel(-15,-51,9,3,'#f2b383');pixel(6,-51,9,3,'#f2b383');
    for(let i=0;i<7;i++){
      pixel(-15+i,-47+i*2,2,3,ink);pixel(13-i,-47+i*2,2,3,ink);
    }
  }
  const actor=w.civilian?(w.child?'child':w.longHair?'woman':'man'):'worker';
  if(ctx&&drawPeriodActor(ctx,actor,w.x,w.y,height*(resting?.83:1),walking?now/95+w.gait:0,resting)){
    if(working){
      pixel(13,-22+hand,2,10,'#815537');
      pixel(13,-24+hand,8,3,'#313b50');
      pixel(14,-24+hand,6,1,'#b7c6c7');
      if(hand>3){pixel(19,-16,2,1,'#ffcf74');pixel(22,-19,1,2,'#ffcf74');}
    }
    if(w.carrying){
      pixel(-9,-17,21,5,'#855039');pixel(-8,-17,19,1,'#d6a674');pixel(10,-16,3,3,'#e0b98a');
    }
    if(resting){pixel(12,-45,6,1,'#f4dfbc');pixel(15,-47,2,1,'#f4dfbc');pixel(12,-49,6,1,'#f4dfbc');}
    return;
  }
  for(const side of [-1,1]){
    const x=side*6+stride*side;
    pixel(x-4,-15,8,13,ink);pixel(x-3,-14,6,10,denim);
    pixel(x-2,-11,1,6,seam);pixel(x-5,-5,10,4,ink);
    pixel(x-4,-4,7,2,'#c86e69');pixel(x-4,-2,8,1,'#f6e1c4');
  }
  pixel(-13,-29,26,16,ink);pixel(-11,-28,22,13,teal);
  pixel(-10,-27,7,3,mint);pixel(3,-27,7,3,mint);
  pixel(-10,-20,20,4,'#d98ab0');pixel(-9,-16,18,2,'#236467');
  pixel(-2,-28,2,13,'#dcd6b0');pixel(3,-20,5,3,'#515876');
  pixel(-16,-27,5,13,ink);pixel(-15,-26,4,8,teal);pixel(-15,-18,4,4,skin);
  pixel(11,-27+hand,5,13,ink);pixel(12,-26+hand,4,8,teal);pixel(12,-18+hand,4,4,skin);
  pixel(-10,-44,20,17,ink);pixel(-9,-43,18,14,hair);
  pixel(-7,-39,15,11,skin);pixel(-6,-39,12,7,light);
  pixel(-8,-41,5,5,hair);pixel(-4,-42,8,3,hair);pixel(4,-40,4,2,hair);
  pixel(0,-37,2,2,ink);pixel(5,-37,2,2,ink);
  pixel(1,-33,4,1,'#a65b53');pixel(6,-34,2,2,'#e79986');
  if(w.civilian){
    pixel(-9,-46,16,5,hair);pixel(-10,-44,4,w.longHair?17:9,hair);
    pixel(-7,-45,5,2,'#ae7963');
    if(w.longHair)pixel(6,-43,4,14,hair);
  }else{
    pixel(-10,-46,19,5,'#755079');pixel(-8,-47,13,2,'#aa78a0');
  pixel(3,-43,10,2,'#ae799e');pixel(-10,-42,2,6,'#433343');
  }
  if(working){pixel(15,-20+hand,2,9,'#925937');pixel(14,-22+hand,7,3,'#a5b3bd');}
  if(w.carrying){pixel(-10,-18,25,5,'#855039');pixel(-9,-18,23,1,'#d6a674');pixel(12,-17,3,3,'#e0b98a');}
  if(resting){pixel(12,-45,6,1,'#f4dfbc');pixel(15,-47,2,1,'#f4dfbc');pixel(12,-49,6,1,'#f4dfbc');}
}
const periodBuildings=[
  ['repairShop','Electronics repair','electronics-repair',false,86],
  ['bungalow','Bungalow','bungalow',true,82],
  ['videoStore','Video rental','video-rental',false,103],
  ['townhouse','Townhouse','townhouse',true,108],
  ['grocer90','Corner grocery','corner-grocery',false,94]
];

window.NINETIES_ART=periodBuildings.map(([id,name,file,home,height])=>{
  const image=new Image();
  const art={id,name,home,height,sprite:null,palette:{base:'#6b6070'},
    steps:[[[5,58,54,3,'base']],[],[],[],[],[]]};
  image.onload=()=>{
    // Crop the transparent padding once and cache a small pixel sprite.
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
      if(pixels[(y*canvas.width+x)*4+3]<96)continue;
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if(right<left)return;
    const width=right-left+1,height=bottom-top+1;
    const sprite=document.createElement('canvas');
    const scale=128/Math.max(width,height);
    sprite.width=Math.max(1,Math.round(width*scale));sprite.height=Math.max(1,Math.round(height*scale));
    const raster=sprite.getContext('2d');
    raster.imageSmoothingEnabled=false;
    raster.drawImage(image,left,top,width,height,0,0,sprite.width,sprite.height);
    art.sprite=sprite;
    image.onload=null;
    image.removeAttribute("src");
  };
  image.src='assets/'+file+'.png';
  return art;
});

function drawPeriodBuilding(ctx,art,x,floor,size,progress){
  const sprite=art.sprite;
  if(!sprite)return false;
  const depth=size/128;
  const scale=Math.min(art.height*depth/sprite.height,(size-4*depth)/sprite.width);
  const rows=Math.ceil(sprite.height*Math.max(0,Math.min(1,progress)));
  if(rows>0){
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sprite,0,sprite.height-rows,sprite.width,rows,
      x+(size-sprite.width*scale)/2,floor-rows*scale,sprite.width*scale,rows*scale);
  }
  return true;
}

function drawPeriodPet(rect,cat,t,sleeping,ctx,depth=1){
  if(ctx&&drawPeriodActor(ctx,cat?"cat":"dog",0,0,(cat?periodScale.cat:periodScale.dog)*depth,sleeping?0:t*10,sleeping))return;
  const coat=cat?'#c79a66':'#ad764f', dark=cat?'#7b594a':'#634338';
  const step=sleeping?0:Math.round(Math.sin(t*9));
  rect(-8,-7,14,6,dark);rect(-7,-6,12,4,coat);
  rect(-5,-6,4,2,'#e6ba8d');rect(3,-9,7,7,dark);rect(4,-8,5,5,coat);
  rect(8,-5,3,2,'#e8c5a1');rect(10,-5,1,1,'#352a30');
  rect(6,-7,1,1,sleeping?'#946e54':'#392d33');
  rect(4,-11,2,4,dark);
  rect(8,cat?-11:-9,2,cat?4:6,dark);
  rect(-10,-8-step,4,2,dark);rect(-11,-10-step,2,3,coat);
  rect(-6-step,-2,3,2,dark);rect(2+step,-2,3,2,dark);
  rect(3,-4,1,2,cat?'#a9749b':'#538685');
}


// The atlas is cropped into transparent PNGs so animation can draw each actor
// independently. Legs take alternating steps beneath a steady upper body.
const periodActors=Object.fromEntries(['worker','man','woman','child','dog','cat'].map(id=>{
  const image=new Image();
  image.src='assets/'+id+'.png';
  return [id,image];
}));
function drawPeriodActor(ctx,id,x,y,height,phase,resting){
  const image=periodActors[id];
  if(!image.complete||!image.naturalWidth)return false;
  const sw=image.naturalWidth,sh=image.naturalHeight;
  const width=sw*height/sh,left=x-width/2;
  const animal=id==='dog'||id==='cat';
  const stride=phase?Math.sin(phase):0;
  const h=resting&&animal?height*.73:height;
  const yTop=y-h-Math.abs(stride)*.65;
  const legs=Math.max(2,Math.floor(sh*(animal?.23:.22)));
  const split=sh-legs,dh=h*legs/sh,mid=Math.floor(sw/2);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,0,0,sw,split,left,yTop,width,h-dh);
  for(const [sx,cols,direction] of [[0,mid,1],[mid,sw-mid,-1]]){
    ctx.drawImage(image,sx,split,cols,legs,
      left+sx*width/sw+stride*direction*.7,yTop+h-dh,
      cols*width/sw,dh+Math.max(0,stride*direction));
  }
  return true;
}

const periodPlants=Object.fromEntries(['tree','shrub','tuft','daisy','lavender','pink-flower'].map(id=>{
  const image=new Image();
  image.src='assets/'+id+'.png';
  return [id,image];
}));
function drawPeriodPlant(ctx,id,x,y,height){
  const image=periodPlants[id];
  if(!image.complete||!image.naturalWidth)return false;
  const width=image.naturalWidth*height/image.naturalHeight;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,Math.round(x-width/2),Math.round(y-height),Math.max(1,Math.round(width)),Math.max(1,Math.round(height)));
  return true;
}

let groundCover;
function drawPeriodGrass(ctx,width,top,bottom){
  if(bottom<=top)return;
  if(!groundCover){
    const tile=document.createElement('canvas');
    tile.width=253;
    tile.height=199;
    const pen=tile.getContext('2d');
    let seed=217;
    const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
    pen.fillStyle='#94a372';
    pen.fillRect(0,0,tile.width,tile.height);
    function patch(x,y,w,h,color){
      pen.fillStyle=color;
      for(const dx of [0,-tile.width])for(const dy of [0,-tile.height])pen.fillRect(x+dx,y+dy,w,h);
    }
    for(let i=0;i<22;i++){
      const x=pick(tile.width),y=pick(tile.height),w=14+pick(39),h=6+pick(17);
      const color=['#9bab78','#899b69','#91a06e','#a0ae7c'][i%4];
      patch(x+4,y,w-8,h,color);
      patch(x,y+3,w,h-6,color);
      if(i%3===0)patch(x+6,y+h-2,w-12,2,'#8a9867');
      for(let j=0;j<4;j++){
        const xx=x+2+pick(w-3),yy=y+3+pick(h-3);
        patch(xx,yy,3,2,'#718b58');
        patch(xx+1,yy-1,2,1,'#a9b787');
        if((j+i)%5===0)patch(xx+1,yy,1,1,'#e2dba4');
      }
    }
    groundCover=ctx.createPattern(tile,'repeat');
  }
  ctx.fillStyle=groundCover;
  ctx.fillRect(0,top,width,bottom-top);
}

const periodCloudShapes=[
  [[2,12],[4,8],[9,8],[9,5],[14,5],[14,2],[23,2],[23,4],[27,4],[27,7],[34,7],[34,9],[40,9],[40,12],[45,12],[45,15],[1,15],[1,12]],
  [[1,9],[7,9],[7,6],[13,6],[13,3],[18,3],[18,1],[26,1],[26,3],[31,3],[31,6],[36,6],[36,9],[40,9],[40,12],[1,12]],
  [[1,13],[6,13],[6,9],[10,9],[10,5],[16,5],[16,2],[22,2],[22,0],[28,0],[28,2],[33,2],[33,5],[38,5],[38,9],[43,9],[43,13],[49,13],[49,17],[1,17]]
];
let periodCloudSprites;
function drawPeriodClouds(ctx,time,width,height){
  if(!periodCloudSprites){
    periodCloudSprites=periodCloudShapes.map(outline=>{
      const sprite=document.createElement('canvas');
      sprite.width=50;sprite.height=19;
      const pen=sprite.getContext('2d');
      pen.beginPath();
      outline.forEach(([x,y],index)=>index?pen.lineTo(x,y):pen.moveTo(x,y));
      pen.closePath();
      pen.save();pen.clip();
      pen.fillStyle='#819eae';pen.fillRect(0,0,50,19);
      pen.fillStyle='#adccd0';pen.fillRect(0,0,50,14);
      pen.fillStyle='#d2e3da';pen.fillRect(0,0,50,11);
      pen.fillStyle='#fff4da';pen.fillRect(0,0,50,7);
      pen.fillStyle='#e8eee0';pen.fillRect(11,7,23,2);
      pen.fillStyle='#b9d3d2';pen.fillRect(23,12,18,2);
      pen.restore();
      return sprite;
    });
  }
  ctx.imageSmoothingEnabled=false;
  const positions=[.09,.22,.13,.30,.055,.19];
  for(let i=0;i<positions.length;i++){
    const scale=[2,2,3,2,3,2][i];
    const sprite=periodCloudSprites[i%periodCloudSprites.length];
    const span=width+sprite.width*scale+90;
    const x=Math.floor(((time*(.007+i*.0012)+i*span/6)%span)-sprite.width*scale);
    const y=Math.round(height*positions[i]);
    ctx.drawImage(sprite,x,y,sprite.width*scale,sprite.height*scale);
  }
}

function drawPeriodSky(ctx,width,height){
  const palette=['#83adbf','#8ab4c3','#92bbc7','#9bc1c9','#a5c8ca','#afcdca','#b9d3c9','#c1d7c9'];
  for(const [i,color] of palette.entries()){
    const top=Math.round(height*i/palette.length);
    const bottom=Math.round(height*(i+1)/palette.length);
    ctx.fillStyle=color;
    ctx.fillRect(0,top,width,bottom-top);
  }
}
function drawPeriodBirds(ctx,time,width,skyHeight){
  for(let i=0;i<6;i++){
    const direction=i%2===0?1:-1;
    const span=width+104;
    const distance=(time*(.025+i*.002)+i*span/6)%span-52;
    const x=Math.round(direction===1?distance:width-distance);
    const y=Math.round(22+Math.max(1,skyHeight-48)*[.20,.72,.46,.30,.86,.59][i]+Math.sin(time*.002+i)*7);
    const flap=Math.floor(time/115+i)%4;
    ctx.save();ctx.translate(x,y);ctx.scale(direction,1);
    ctx.fillStyle='#344754';
    const wing=[-4,-2,1,-2][flap];
    ctx.fillRect(-4,wing,2,2);
    ctx.fillRect(-2,Math.floor(wing/2),3,2);
    ctx.fillRect(-1,0,6,2);
    ctx.fillRect(3,-1,2,2);
    ctx.fillStyle='#63818a';ctx.fillRect(-2,Math.floor(wing/2),3,1);
    ctx.fillStyle='#dfded0';ctx.fillRect(1,1,3,1);
    ctx.fillStyle='#bc9261';ctx.fillRect(5,0,1,1);
    ctx.restore();
  }
}
