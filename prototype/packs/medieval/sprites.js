'use strict';

// Pixel bounds from the supplied sprite sheet.
const medievalFrames = {
  "b0-0": [195, 152, 92, 14],
  "b0-1": [324, 148, 99, 18],
  "b0-2": [457, 133, 101, 34],
  "b0-3": [596, 129, 106, 38],
  "b0-4": [734, 119, 103, 48],
  "b0-5": [869, 116, 113, 51],
  "b1-0": [194, 213, 94, 15],
  "b1-1": [325, 210, 99, 18],
  "b1-2": [456, 194, 106, 34],
  "b1-3": [594, 191, 109, 38],
  "b1-4": [731, 178, 110, 51],
  "b1-5": [864, 177, 124, 53],
  "b2-0": [179, 275, 123, 17],
  "b2-1": [312, 270, 124, 22],
  "b2-2": [446, 252, 127, 40],
  "b2-3": [593, 250, 109, 37],
  "b2-4": [723, 242, 128, 50],
  "b2-5": [865, 239, 123, 49],
  "b3-0": [191, 336, 98, 13],
  "b3-1": [325, 330, 99, 18],
  "b3-2": [457, 306, 105, 43],
  "b3-3": [593, 302, 109, 47],
  "b3-4": [731, 298, 111, 52],
  "b3-5": [866, 298, 122, 52],
  "b4-0": [196, 392, 92, 12],
  "b4-1": [327, 388, 93, 16],
  "b4-2": [458, 373, 99, 32],
  "b4-3": [598, 370, 100, 35],
  "b4-4": [735, 359, 103, 46],
  "b4-5": [869, 358, 116, 47],
  "b5-0": [179, 446, 123, 16],
  "b5-1": [312, 441, 124, 21],
  "b5-2": [446, 429, 127, 33],
  "b5-3": [595, 423, 107, 36],
  "b5-4": [723, 414, 128, 48],
  "b5-5": [861, 414, 127, 47],
  "b6-0": [196, 500, 93, 12],
  "b6-1": [326, 494, 98, 18],
  "b6-2": [458, 477, 102, 35],
  "b6-3": [596, 478, 105, 35],
  "b6-4": [734, 469, 101, 44],
  "b6-5": [861, 468, 127, 46],
  "b7-0": [193, 557, 98, 15],
  "b7-1": [312, 551, 124, 25],
  "b7-2": [456, 530, 104, 42],
  "b7-3": [583, 528, 130, 44],
  "b7-4": [733, 526, 118, 50],
  "b7-5": [870, 526, 116, 47],
  "b8-0": [196, 611, 93, 12],
  "b8-1": [328, 606, 93, 17],
  "b8-2": [460, 592, 97, 31],
  "b8-3": [598, 589, 100, 35],
  "b8-4": [738, 584, 98, 43],
  "b8-5": [872, 581, 110, 43],
  "b9-0": [194, 664, 97, 12],
  "b9-1": [325, 660, 98, 16],
  "b9-2": [458, 649, 103, 28],
  "b9-3": [596, 645, 105, 32],
  "b9-4": [732, 635, 110, 42],
  "b9-5": [868, 635, 119, 43],
  "b10-0": [193, 718, 109, 12],
  "b10-1": [325, 713, 111, 17],
  "b10-2": [457, 699, 103, 31],
  "b10-3": [594, 696, 107, 35],
  "b10-4": [731, 688, 109, 43],
  "b10-5": [861, 688, 127, 45],
  "b11-0": [190, 773, 103, 12],
  "b11-1": [321, 764, 105, 25],
  "b11-2": [450, 750, 117, 39],
  "b11-3": [589, 741, 118, 45],
  "b11-4": [731, 741, 111, 48],
  "b11-5": [868, 741, 120, 45],
  "b12-0": [179, 824, 109, 16],
  "b12-1": [324, 820, 102, 20],
  "b12-2": [457, 801, 103, 39],
  "b12-3": [594, 803, 108, 38],
  "b12-4": [723, 796, 116, 45],
  "b12-5": [867, 796, 121, 47],
  "b13-0": [184, 892, 107, 16],
  "b13-1": [320, 872, 110, 37],
  "b13-2": [450, 868, 117, 41],
  "b13-3": [590, 860, 115, 51],
  "b13-4": [727, 851, 122, 60],
  "b13-5": [863, 851, 125, 59],
  "worker1": [80, 963, 58, 49],
  "worker2": [225, 963, 54, 49],
  "worker3": [364, 964, 48, 48],
  "worker4": [498, 964, 47, 48],
  "worker5": [639, 964, 43, 48],
  "walk1": [777, 966, 36, 47],
  "walk2": [914, 966, 37, 47],
  "hammerUp": [75, 1046, 59, 44],
  "hammerDown": [214, 1047, 74, 44],
  "climb": [362, 1041, 42, 51],
  "chop": [479, 1047, 77, 45],
  "carry": [626, 1041, 95, 51],
  "sleep": [751, 1041, 84, 51],
  "parachute": [896, 1041, 75, 51],
  "villager": [80, 1122, 38, 47],
  "longHair": [227, 1121, 85, 48],
  "child": [368, 1121, 78, 47],
  "horse": [476, 1121, 73, 47],
  "plow": [599, 1121, 108, 47],
  "dog": [772, 1121, 89, 48],
  "sleepDog": [903, 1128, 65, 39],
  "cat": [71, 1205, 59, 38],
  "sleepCat": [216, 1196, 98, 50],
  "wheat": [334, 1196, 112, 50],
  "carrots": [468, 1199, 100, 47],
  "cabbage": [607, 1201, 100, 45],
  "corn": [741, 1196, 120, 50],
  "strawberries": [886, 1200, 99, 46],
  "roofTree": [68, 1273, 69, 50],
  "roofShrub": [212, 1291, 62, 31],
  "roofFlowers": [335, 1273, 111, 50],
  "ladder": [500, 1275, 32, 48],
  "bridge": [606, 1289, 100, 34],
  "bird": [775, 1289, 43, 27],
  "cloud": [886, 1279, 95, 46],
  "tree": [54, 1352, 96, 72],
  "stump": [202, 1380, 88, 39],
  "flowers": [326, 1376, 120, 48],
  "timber": [471, 1367, 95, 53],
  "paving": [608, 1380, 97, 44],
  "lamp": [764, 1352, 99, 70],
  "banner": [886, 1361, 47, 58],
  "smoke": [949, 1352, 44, 68]
};

const medievalAtlas = new Image();
medievalAtlas.src = 'sprites.png';
const medievalEffectAtlas = new Image();
medievalEffectAtlas.src = 'effects.png';
const medievalEffects = {
  plot:[0,0,288,139],scaffold:[300,0,190,159],
  ladderDebris:[500,0,101,25],bridgeDebris:[610,0,96,34],
  drop:[0,170,21,30],puff:[34,170,81,62],spark:[122,170,27,24],
  meadow:[0,244,287,32],hillside:[0,278,287,35],foregroundGrass:[0,317,287,33]
};
const medievalRows = [...window.MEDIEVAL_ART, ...window.MEDIEVAL_CIVIC];
const medievalBuildingRows = new Map(medievalRows.map((art, row) => [art.id, row]));

function medievalSprite(ctx, key, x, floor, width, height, flip=false) {
  const effect = medievalEffects[key];
  const sprite = effect ?? medievalFrames[key];
  const atlas = effect ? medievalEffectAtlas : medievalAtlas;
  if (!sprite || !atlas.complete || !atlas.naturalWidth) return false;
  const [sx,sy,sw,sh] = sprite;
  const h = height ?? width*sh/sw;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(x),Math.round(floor));
  if(flip)ctx.scale(-1,1);
  if(key==='climb'){
    ctx.globalAlpha=1;
    // Mask the ladder embedded in the supplied pose. The scene draws its own ladder.
    const left=-width*.38,top=-h*45/51;
    const outline=[[0,21],[4,20],[3,15],[7,15],[5,11],[7,7],[20,6],[24,9],[24,16],
      [28,14],[34,16],[33,22],[27,25],[22,27],[20,33],[23,35],[23,44],[17,44],
      [16,39],[12,37],[9,42],[8,46],[4,44],[5,34],[7,28],[0,26]];
    ctx.beginPath();
    for(const [i,[px,py]] of outline.entries()){
      const xx=left+px*width/sw,yy=top+py*h/sh;
      if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
    }
    ctx.closePath();ctx.clip();
    ctx.drawImage(atlas,sx,sy,sw,sh,left,top,width,h);
  }else ctx.drawImage(atlas,sx,sy,sw,sh,-width/2,-h,width,h);
  ctx.restore();
  return true;
}

function medievalBuilding(ctx, art, x, floor, size, steps, heightScale=1) {
  const row=medievalBuildingRows.get(art.id);
  if(row===undefined)return false;
  if(steps<=0)return true;
  const stage=Math.min(5,Math.floor(steps)-1);
  const key='b'+row+'-'+stage;
  const full=medievalFrames['b'+row+'-5'];
  const frame=medievalFrames[key];
  const scale=size/full[2];
  return medievalSprite(ctx,key,x+size/2,floor,frame[2]*scale,frame[3]*scale*heightScale);
}

function medievalWorker(ctx,w,now) {
  const walk=w.phase==='walk';
  let key='worker'+(w.id%5+1);
  let height=38;
  if(w.phase==='rest'||w.phase==='sleep'){key='sleep';height=30;}
  else if(w.phase==='fall'&&w.t>=.2){key='parachute';height=45;}
  else if(w.phase==='climb'||w.phase==='harvestClimb'){key='climb';height=42;}
  else if(w.phase==='roofChop'||w.phase==='chop')key='chop';
  else if(w.carrying){key='carry';height=41;}
  else if(['build','ladderBuild','bridgeBuild','windowBuild','pave'].includes(w.phase)){
    const beat=(now*.68+w.hammerOffset)%w.look.pace;
    key=beat<Math.min(105,w.look.pace*.32)?'hammerDown':'hammerUp';
  }else if(walk)key=Math.floor((now+w.gait*100)/145)%2?'walk2':'walk1';
  const [, ,sw,sh]=medievalFrames[key];
  const drawHeight=height*w.scale*MEDIEVAL_SCALE;
  return medievalSprite(ctx,key,w.x,w.y,drawHeight*sw/sh,drawHeight,walk&&w.toX<w.fromX);
}

function medievalChimney(art,x,floor,size){
  // The cottage has a separate, visible chimney at this point on the source frame.
  if(medievalBuildingRows.get(art.id)!==0||!medievalAtlas.complete||!medievalAtlas.naturalWidth)return null;
  const [left,top,width,height]=medievalFrames['b0-5'];
  const scale=size/width;
  return {x:x+size/2+(953-left-width/2)*scale,y:floor+(116-top-height)*scale};
}

const medievalBirdWings = [
  [[-5,-8,3,2],[-4,-6,4,2],[-3,-4,4,3],[-1,-2,3,2]],
  [[-7,-3,4,1],[-5,-2,5,2],[-2,-1,4,2]],
  [[-4,0,6,2],[-5,2,4,2],[-6,4,3,2]],
  [[-6,-1,5,2],[-3,0,5,2]]
];

function drawMedievalBird(ctx,x,y,direction,frame){
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(direction,1);
  const pixel=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  pixel(-8,0,4,1,'#334d6b');
  pixel(-7,1,5,1,'#577799');
  pixel(-5,-1,10,4,'#405e82');
  pixel(-3,1,7,3,'#a4b9c9');
  pixel(2,-4,5,4,'#577b9f');
  pixel(3,-4,3,1,'#91b0c7');
  pixel(5,-3,1,1,'#233348');
  pixel(7,-2,2,1,'#c7a46d');
  for(const [x,y,w,h] of medievalBirdWings[frame])pixel(x,y,w,h,'#54779b');
  const [wx,wy,ww]=medievalBirdWings[frame][0];
  pixel(wx,wy,Math.max(1,ww-1),1,'#97b6cc');
  ctx.restore();
}
