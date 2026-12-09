'use strict';

const SLATE_THEMES = {
  day: {
    sky: ['#d9dfe6', '#d1d8e3', '#c5cfdf'],
    rearRoad: '#737d90',
    body: ['#a6b3c9', '#7484a3', '#48536e'],
    shade: ['#96a5bf', '#63738f', '#383f58'],
    lit: ['#dfe4eb', '#d5dbe6', '#aeb9ce'],
    roadBase: ['#777f92', '#606b82', '#424b61'],
    roadCurb: '#929bab',
    roadLine: '#b9b8b2',
    pillar: '#5c697d',
    deck: '#48566c',
    clouds: ['#b7c0d0', '#d1d8e2', '#f2f2ed', '#f9f8f2'],
    beacon: '#c45b5b',
    headlight: '#ece0b7',
    taillight: '#b85a5a'
  },
  night: {
    sky: ['#1d2330', '#232a3a', '#2b3447'],
    rearRoad: '#252c3b',
    body: ['#3a4459', '#2e374a', '#222938'],
    shade: ['#313a4d', '#262e3f', '#1b212e'],
    lit: ['#a8a693', '#c8c3a5', '#ded6b4'],
    roadBase: ['#2b3242', '#232938', '#1a1f2b'],
    roadCurb: '#3d4659',
    roadLine: '#5c6475',
    pillar: '#262d3d',
    deck: '#1c222e',
    clouds: ['#283042', '#313b50', '#3b465e', '#45516b'],
    beacon: '#d95353',
    headlight: '#f0e2a8',
    taillight: '#d15656'
  }
};

window.SLATE_ART = [
  ['switchyard', 'Switchyard offices', 28, 10],
  ['cascade', 'Cascade tower', 24, 6],
  ['junction', 'Junction apartments', 34, 15],
  ['spindle', 'Spindle tower', 19, 6],
  ['slateworks', 'Slateworks tower', 31, 8]
].map(([id, name, width, top], index) => {
  const left = Math.floor((64 - width) / 2);
  const bottom = 61;
  const steps = [[[left, bottom, width, 2, 'shade']]];
  for (let stage = 0; stage < 5; stage++) {
    const lower = bottom - Math.floor((bottom - top) * stage / 5);
    const upper = bottom - Math.floor((bottom - top) * (stage + 1) / 5);
    const height = lower - upper;
    const facade = [[left, upper, width, height, 'body'],
      [left + width - 3, upper, 3, height, 'shade']];
    const stride = index === 2 ? 4 : 3;
    for (let y = bottom - 5; y >= upper; y -= stride) {
      if (y + 1 > lower) continue;
      for (let x = left + 2; x < left + width - 4; x += 3) {
        const room = slateHash(x * 19 + y * 37, index + 472);
        if (room >= .25) facade.push([x, y, 1, 1, room > .74 ? 'lit' : 'shade']);
      }
    }
    steps.push(facade);
  }
  const crown = [
    [[left + 2, top - 2, 5, 2, 'shade'], [left + width - 8, top - 2, 5, 2, 'body']],
    [[left + 5, top - 2, width - 10, 2, 'body'], [left + 11, top - 6, 1, 4, 'shade']],
    [[left + 2, top - 2, 13, 2, 'body'], [left + 5, top - 4, 6, 2, 'shade']],
    [[left + 2, top - 2, 14, 2, 'body'], [left + 2, top - 4, 8, 2, 'body'], [left + 2, top - 6, 3, 2, 'body']],
    [[left + 3, top - 3, 10, 3, 'body'], [left + width - 6, top - 5, 1, 5, 'shade']]
  ];
  steps[5].push(...crown[index]);
  const {body,shade,lit}=SLATE_THEMES.day;
  return {id,name,steps,palette:{body:body[2],shade:shade[2],lit:lit[2]}};
});

function getSlateTheme() {
  const isDark = typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return isDark ? 'night' : 'day';
}

function slateHash(index, seed) {
  let value = Math.imul(index + 1, 0x9e3779b1) ^ seed;
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
}

function drawSlateConstruction(rect,art,x,floor,tile,lane,stage,progress){
  const theme=SLATE_THEMES[getSlateTheme()];
  const depth=lane/2;
  const palette={body:theme.body[depth],shade:theme.shade[depth],lit:theme.lit[depth]};
  const base=floor-63*tile;
  for(let i=0;i<art.steps.length&&i<=stage;i++){
    const step=art.steps[i];
    let reveal=-Infinity;
    if(i===stage){
      if(progress<=0)break;
      const top=Math.min(...step.map(r=>r[1]));
      const bottom=Math.max(...step.map(r=>r[1]+r[3]));
      reveal=bottom-(bottom-top)*progress;
    }
    for(const [dx,dy,w,h,color] of step){
      const left=Math.round(x+dx*tile);
      const right=Math.round(x+(dx+w)*tile);
      const upper=Math.round(base+Math.max(dy,reveal)*tile);
      const lower=Math.round(base+(dy+h)*tile);
      if(right>left&&lower>upper)rect(left,upper,right-left,lower-upper,palette[color]);
    }
  }
}

let slateBackdrop;
function drawSlateBackdrop(ctx, width, height, ground, now, baseFor, drawSites) {
  const themeName = getSlateTheme();
  const T = SLATE_THEMES[themeName];
  const key = [width, height, ground, themeName].join('/');

  if (!slateBackdrop || slateBackdrop.key !== key) {
    const rasterScale = Math.min(1, 1170 / width, 720 / height);
    const layers = [];
    const beacons = [[], [], []];
    const twinkles = [[], [], []];

    for (let layer = 0; layer < 3; layer++) {
      const tile = document.createElement('canvas');
      tile.width = Math.max(1, Math.ceil(width * rasterScale));
      tile.height = Math.max(1, Math.ceil(height * rasterScale));
      const pen = tile.getContext('2d');
      pen.scale(rasterScale, rasterScale);

      const rect = (x, y, w, h, color) => {
        pen.fillStyle = color;
        pen.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
      };

      // Wider spacing and deliberate gaps in front/mid layers so back towers stay clearly visible
      const pitch = [68, 104, 152][layer];
      const skipChance = [0.08, 0.26, 0.36][layer];
      const maxH = [height * 0.65, height * 0.48, height * 0.36][layer];
      const minH = [105, 88, 72][layer];
      const base = baseFor(layer);

      for (let i = -1; i < Math.ceil(width / pitch) + 1; i++) {
        const seed = 113 + layer * 7901;
        if (slateHash(i, seed + 503) < skipChance) continue;

        const x = i * pitch + Math.floor(slateHash(i, seed) * pitch * 0.22);
        const w = pitch * (0.46 + 0.28 * slateHash(i, seed + 91));
        const h = Math.min(maxH, minH + height * (0.14 + 0.24 * slateHash(i, seed + 37)));
        const top = Math.round(Math.max(height * 0.12, base - h));
        const body = T.body[layer];
        const shade = T.shade[layer];

        rect(x, top, w, base - top, body);
        rect(x + w - 8, top, 8, base - top, shade);

        // Varied rooflines
        const roofType = Math.floor(slateHash(i, seed + 311) * 4);
        if (roofType === 0) {
          // Offset penthouse
          rect(x + 4, top - 5, w * 0.55, 5, body);
        } else if (roofType === 1) {
          // Stepped setback + spire
          const sw = w * 0.6;
          const sx = x + (w - sw) / 2;
          rect(sx, top - 7, sw, 7, body);
          rect(sx + sw - 5, top - 7, 5, 7, shade);
          const spireX = Math.round(x + w * 0.5);
          rect(spireX, top - 19, 2, 12, shade);
          beacons[layer].push([spireX, top - 20, i]);
        } else if (roofType === 2) {
          // Slanted modern crown
          rect(x + 2, top - 3, w * 0.72, 3, body);
          rect(x + 2, top - 6, w * 0.42, 3, body);
        } else {
          // Twin mechanical boxes
          rect(x + 5, top - 4, w * 0.24, 4, shade);
          rect(x + w * 0.58, top - 4, w * 0.24, 4, body);
          if (h > maxH * 0.82) beacons[layer].push([Math.round(x + 6), top - 5, i]);
        }

        const stride = [9, 11, 15][layer];
        const winW = layer === 2 ? 4 : 3;
        const winH = layer === 2 ? 5 : 3;
        for (let y = top + 9; y < base - 7; y += stride) {
          for (let j = 0; j < Math.floor(w / stride) - 1; j++) {
            const r = slateHash(i * 101 + y + j * 19, seed + 721);
            if (r < 0.25) continue;
            const wx = x + 5 + j * stride;
            const isLit = r > (themeName === 'night' ? 0.60 : 0.74);
            rect(wx, y, winW, winH, isLit ? T.lit[layer] : shade);
            // Register a small subset of windows for slow activity
            if (r > 0.92 && twinkles[layer].length < 48) {
              twinkles[layer].push([wx, y, winW, winH, i * 31 + j * 17 + y]);
            }
          }
        }
      }
      layers.push(tile);
    }
    slateBackdrop = { key, layers, beacons, twinkles };
  }

  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };

  ctx.imageSmoothingEnabled = false;
  rect(0, 0, width, height, T.sky[0]);
  rect(0, height * 0.27, width, height * 0.33, T.sky[1]);
  rect(0, height * 0.49, width, height * 0.51, T.sky[2]);
  const rearRoad = baseFor(0);
  rect(0, rearRoad, width, height - rearRoad, T.rearRoad);

  drawSlateAir(rect, width, height, now, -1, T);

  const windowBucket = Math.floor(now / 20000);
  for (let layer = 0; layer < 3; layer++) {
    ctx.drawImage(slateBackdrop.layers[layer], 0, 0, width, height);

    // Slow window activity
    for (const [wx, wy, ww, wh, id] of slateBackdrop.twinkles[layer]) {
      const state = slateHash(id, windowBucket * 97 + layer * 13);
      rect(wx, wy, ww, wh, state > 0.5 ? T.lit[layer] : T.shade[layer]);
    }

    // Slow-pulsing aviation obstruction lights
    for (const [bx, by, id] of slateBackdrop.beacons[layer]) {
      const pulse = Math.sin(now * 0.0024 + id * 1.7 + layer);
      if (pulse > 0.35) {
        rect(bx, by, 2, 2, T.beacon);
      }
    }

    drawSites(layer * 2);
    drawSlateRoad(rect, width, baseFor(layer), layer, now, T);
    drawSlateAir(rect, width, height, now, layer, T);
  }
}

function drawSlateRoad(rect, width, y, layer, now, T = SLATE_THEMES[getSlateTheme()]) {
  const depth = layer + 4;
  if (layer < 2) {
    rect(0, y + depth * 3 + 8, width, 5, T.deck);
    for (let x = 35; x < width; x += 126) {
      rect(x, y + depth * 3 + 12, 9, 37, T.pillar);
    }
  }
  rect(0, y, width, depth + 2, T.roadCurb);
  rect(0, y + depth + 2, width, depth * 2 + 6, T.roadBase[layer]);
  for (let x = 12; x < width; x += 32) {
    rect(x, y + depth * 2 + 4, 11, 1, T.roadLine);
  }

  const count = Math.max(3, Math.ceil(width / 175));
  for (let i = 0; i < count; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const kind = (i + layer) % 5; // 0: truck, 1: van, 2-4: sedan
    const speedBase = 0.044 + layer * 0.017 + (dir < 0 ? 0.006 : 0);
    const speed = kind === 0 ? speedBase * 0.82 : speedBase;
    const span = width + 64;
    const travel = (now * speed + (i * 181 + layer * 73)) % span;
    const x = dir > 0 ? travel - 32 : width - travel + 32;
    const yy = y + depth + 3 + (dir < 0 ? depth + 2 : 0);
    const bodyColor = ['#aebbd0', '#d1b291', '#8d9bb5', '#9aa4b4', '#b8a58f'][i % 5];

    if (kind === 0) {
      // Box truck
      const w = 30 + layer * 4;
      const cabW = 8;
      const cargoW = w - cabW - 1;
      const cargoX = dir > 0 ? x : x + cabW + 1;
      const cabX = dir > 0 ? x + cargoW + 1 : x;
      rect(cargoX, yy - 4, cargoW, 9, '#c7cdd8');
      rect(cabX, yy - 1, cabW, 6, bodyColor);
      rect(dir > 0 ? cabX + cabW - 3 : cabX + 1, yy, 2, 2, '#6e7890');
      rect(x + 3, yy + 5, 3, 2, '#2e3544');
      rect(x + w - 6, yy + 5, 3, 2, '#2e3544');
      rect(dir > 0 ? x + w - 2 : x, yy + 2, 2, 1, T.headlight);
      rect(dir > 0 ? x : x + w - 2, yy + 2, 2, 1, T.taillight);
    } else if (kind === 1) {
      // Van / compact bus
      const w = 25 + layer * 3;
      rect(x, yy - 2, w, 7, bodyColor);
      rect(x + 3, yy - 1, w - 6, 2, '#6e7890');
      rect(x + 3, yy + 5, 3, 2, '#2e3544');
      rect(x + w - 6, yy + 5, 3, 2, '#2e3544');
      rect(dir > 0 ? x + w - 2 : x, yy + 1, 2, 1, T.headlight);
      rect(dir > 0 ? x : x + w - 2, yy + 1, 2, 1, T.taillight);
    } else {
      // Sedan
      const w = 21 + layer * 3;
      rect(x, yy, w, 5, bodyColor);
      rect(x + 5, yy - 3, w - 10, 3, '#6e7890');
      rect(x + 3, yy + 5, 3, 2, '#2e3544');
      rect(x + w - 6, yy + 5, 3, 2, '#2e3544');
      rect(dir > 0 ? x + w - 2 : x, yy + 1, 2, 1, T.headlight);
      rect(dir > 0 ? x : x + w - 2, yy + 1, 2, 1, T.taillight);
    }
  }
}

function drawSlateAir(rect, width, height, now, layer, T = SLATE_THEMES[getSlateTheme()]) {
  if (layer === 2) return;
  const cloud = (x, y, scale) => {
    const parts = [
      [0, 6, 42, 4, T.clouds[0]],
      [2, 4, 36, 4, T.clouds[1]],
      [10, 1, 23, 6, T.clouds[2]],
      [15, 0, 12, 3, T.clouds[3]]
    ];
    for (const [dx, dy, w, h, c] of parts) {
      rect(x + dx * scale, y + dy * scale, w * scale, h * scale, c);
    }
  };
  for (let i = 0; i < 3; i++) {
    const span = width + 180;
    const x = (now * (0.007 + i * 0.002) + span * (i + 0.5 + layer * 0.27) / 3) % span - 120;
    cloud(x, height * ([0.16, 0.27, 0.39][i] + (layer + 1) * 0.045), i === 1 ? 2 : 1.5);
  }
  if (layer === -1) {
    const leg = (now * .052 / width + .55) % 2;
    const x = 24 + (width - 48) * (leg < 1 ? leg : 2 - leg);
    const y = height * 0.09;
    rect(x - 13, y + 2, 27, 3, '#79869f');
    rect(x - 5, y - 3, 9, 4, '#a3aec1');
    rect(x - 10, y - 1, 3, 4, '#79869f');
    rect(x + 9, y + 1, 6, 2, '#d6dce5');
    return;
  }
  const leg = (now * (.023 + layer * .006) / width + .68 - layer * .32) % 2;
  const x = 22 + (width - 44) * (leg < 1 ? leg : 2 - leg);
  const east = leg < 1;
  const y = height * (0.36 + layer * 0.11) + Math.sin(now * 0.001 + layer) * 24;
  const rotor = 8 + Math.round(Math.abs(Math.sin(now * 0.026)) * 12);
  rect(x - rotor / 2, y - 5, rotor, 1, '#4b556b');
  rect(x, y - 5, 1, 4, '#48536a');
  rect(x - 6, y - 2, 13, 5, '#55627b');
  rect(x + (east ? 3 : -5), y - 1, 4, 2, '#c0cbd5');
  rect(x + (east ? -13 : 6), y, 7, 1, '#55627b');
  rect(x - 4, y + 4, 10, 1, '#434d62');
}

function drawSlateCrane(rect, x, floor, size, progress, time) {
  const T = SLATE_THEMES[getSlateTheme()];
  const mast = x + size * 0.09;
  const top = floor - size * 1.05;
  const reach = size * (0.28 + 0.48 * (0.5 + 0.5 * Math.sin(time * 0.0012 + x)));
  const hoistWave = 0.5 + 0.5 * Math.sin(time * 0.0008 + x * 0.3);
  const maxCable = Math.max(16, (floor - top) * (1 - progress * 0.72));
  const cable = Math.max(12, maxCable * (0.45 + 0.55 * hoistWave));

  // Mast & boom
  rect(mast, top, 5, floor - top, '#586177');
  rect(mast + 4, top, 2, floor - top, '#a0a9b5');
  rect(mast - 15, top, Math.ceil(size * 0.86), 4, '#a79a7f');
  rect(mast - 16, top + 4, 11, 8, '#6c7180');
  for (let y = top + 10; y < floor - 4; y += 12) {
    rect(mast, y, 6, 1, '#c5b896');
  }

  // Mast peak & aviation beacon
  rect(mast + 1, top - 5, 3, 5, '#586177');
  if (Math.sin(time * 0.0028 + x) > 0.25) {
    rect(mast + 1, top - 7, 2, 2, T.beacon);
  }

  // Trolley, cable, hook, and suspended steel I-beam
  const hookX = mast + reach;
  const hookY = top + 4 + cable;
  rect(hookX - 2, top + 3, 5, 2, '#434d62');
  rect(hookX, top + 5, 1, cable, '#737888');
  rect(hookX - 2, hookY, 5, 2, '#8c806b');
  // Sling cables + steel beam payload
  rect(hookX - 6, hookY + 2, 13, 1, '#737888');
  rect(hookX - 9, hookY + 3, 19, 3, '#b9a77e');
  rect(hookX - 9, hookY + 5, 19, 1, '#8c806b');
}

function drawSlateShuttle(rect, x, y, now, dir) {
  const size = 0.68;
  const piece = (dx, dy, w, h, color) => {
    rect(
      x + (dir === 1 ? dx : -dx - w) * size,
      y + dy * size,
      Math.max(1, Math.round(w * size)),
      Math.max(1, Math.round(h * size)),
      color
    );
  };
  const rotor = 20 + Math.round(Math.abs(Math.sin(now * 0.027)) * 28);
  rect(x - (rotor * size) / 2, y - 29 * size, Math.max(1, Math.round(rotor * size)), 1, '#495468');
  piece(-2, -29, 3, 10, '#576378');
  piece(-21, -18, 20, 3, '#626e80');
  piece(-22, -23, 4, 13, '#627287');
  piece(-10, -20, 29, 13, '#4a596e');
  piece(-7, -19, 25, 6, '#8c9ead');
  piece(4, -18, 13, 5, '#c2d0d3');
  piece(-8, -12, 24, 3, '#c69d65');
  piece(-6, -7, 2, 4, '#424b61');
  piece(10, -7, 2, 4, '#424b61');
  piece(-10, -3, 27, 2, '#424b61');
}

// Share one visit schedule across all rooftops.
const SLATE_AIRPORT_INTERVAL=40;
// A vertical flight across the screen takes 22 seconds at every resolution.
const SLATE_VERTICAL_FLIGHT_SECONDS=22;
const SLATE_TOUCHDOWN_SECONDS=4;
const SLATE_PARKED_SECONDS=4;
let nextAirportVisit=0,slateVisitCount=0,slateHelicopterCount=0;
const slateFlights=[];
const slateRooftopLife=new Map();
let slatePersonId=0;
function resetSlateAirport(cancelFlight){
  if(slateFlights.some(f=>f.nativeLeg))cancelFlight?.();
  slateFlights.length=0;
  slateRooftopLife.clear();
  nextAirportVisit=0;slateVisitCount=0;slateHelicopterCount=0;slatePersonId=0;
}

function slateLifeFor(a,time){
  let life=slateRooftopLife.get(a.id);
  if(!life||life.key!==a.key){
    life={key:a.key,people:[],buildings:[],last:time,lift:null};
    slateRooftopLife.set(a.id,life);
  }
  return life;
}
function slateBuildingSites(a){
  const sites=[];
  if(a.runway){
    const runwayLeft=a.stripMid-a.stripWidth/2;
    for(let x=runwayLeft-43;x-13>=a.left+2&&sites.length<10;x-=15)sites.push(x-13);
    for(let x=a.pad+17;x+13<=a.right-2&&sites.length<10;x+=15)sites.push(x);
  }else{
    for(let x=a.left+3;x+13<a.pad-16&&sites.length<10;x+=15)sites.push(x);
    for(let x=a.pad+17;x+13<=a.right-2&&sites.length<10;x+=15)sites.push(x);
  }
  return sites;
}
function drawSlatePassenger(rect,x,y,color,time){
  x=Math.round(x); y=Math.round(y);
  const step=Math.floor(time*5+x)%2;
  rect(x-1,y-9,3,3,'#e1b992');
  rect(x-2,y-6,5,4,color);
  rect(x-2,y-2,2,2+step,'#263448');
  rect(x+1,y-2,2,3-step,'#263448');
}
function drawSlateRooftopBuilding(rect,b,y){
  if(b.progress<=0)return;
  const h=12+(b.index%3)*3,visible=Math.max(1,Math.floor(h*Math.min(1,b.progress)));
  const colors=['#65758b','#59687d','#586a80','#758398'];
  rect(b.x,y-visible,13,visible,colors[b.index%colors.length]);
  if(b.progress>=1){
    rect(b.x-1,y-h-2,15,2,'#8998ac');
    for(let wy=y-h+4;wy<y-4;wy+=5)for(let wx=b.x+2;wx<b.x+11;wx+=4)rect(wx,wy,2,2,'#dfd7af');
    rect(b.x+5,y-4,3,4,'#3d4d64');
  }else{
    rect(b.x-2,y-h-2,1,h+2,'#b1a582');
    rect(b.x+14,y-h-2,1,h+2,'#b1a582');
    rect(b.x-2,y-h-2,17,1,'#b1a582');
  }
}

function drawSlateAirportPlane(rect,x,y,dir){
  const part=(dx,dy,w,h,color)=>rect(x+(dir>0?dx:-dx-w),y+dy,w,h,color);
  part(-21,-14,6,9,'#818da5');
  part(-18,-10,37,7,'#aab7c8');
  part(16,-8,7,4,'#d7dfeb');
  part(-8,-7,17,3,'#47546d');
  part(-3,-13,10,4,'#72829c');
  for(let i=-12;i<12;i+=5)part(i,-9,2,2,'#4c5a71');
  part(-10,-3,3,2,'#343d50');
  part(10,-3,3,2,'#343d50');
}
function slateAirportBounds(w,width,height,foreground){
  const [left,y,right]=w.b;
  if(w.max||y<24||y>height-12)return null;
  let spans=[[Math.max(4,left+4),Math.min(width-4,right-4)]];
  for(const {b:[l,t,r,b]} of foreground){
    if(t>=y||b<=y-36)continue;
    spans=spans.flatMap(([a,z])=>r<=a||l>=z?[[a,z]]:[[a,l-2],[r+2,z]]);
  }
  if(!spans.length)return null;
  const [a,z]=spans.sort((u,v)=>(v[1]-v[0])-(u[1]-u[0]))[0];
  if(z-a<54)return null;
  const mid=(a+z)/2;
  const runway=z-a>=176;
  const stripMid=mid-10;
  const stripWidth=Math.min(192,Math.floor((z-a)/2));
  const pad=runway?stripMid+stripWidth/2+36:mid;
  return {id:w.id,left:a,right:z,y,mid,stripMid,stripWidth,pad,key:[a,y,z].join(','),win:w,runway};
}
function slateHelicopterRoutes(airport,width,height,floor,visible,front){
  const pad={x:airport.pad,y:airport.y};
  const hover={x:pad.x,y:Math.max(22,pad.y-28)};
  const high=Math.max(28,pad.y-112);
  const low=floor-4;
  const paths=front?[
    {x:-20,y:high},
    {x:width+20,y:high},
    {x:Math.max(20,Math.min(width-20,pad.x-75)),y:-2},
    {x:Math.max(20,Math.min(width-20,pad.x+75)),y:height+62}
  ]:[
    {x:22,y:high},
    {x:width-22,y:high},
    {x:Math.max(22,Math.min(width-22,pad.x-75)),y:28},
    {x:Math.max(22,Math.min(width-22,pad.x+75)),y:low}
  ];
  const usable=paths.filter(point=>front||Array.from({length:13},(_,i)=>{
    const q=i/12,x=hover.x+(point.x-hover.x)*q,y=hover.y+(point.y-hover.y)*q;
    return visible(x-18,y-22,x+18,y,undefined);
  }).every(Boolean));
  if(usable.length===0)return null;
  const arrival=usable.splice(Math.floor(Math.random()*usable.length),1)[0];
  const departure=usable.length?usable[Math.floor(Math.random()*usable.length)]:arrival;
  return {pad,hover,arrival,departure};
}

function drawSlateHelipad(rect,x,y){
  rect(x-12,y-5,24,5,'#414e65');
  rect(x-5,y-4,1,3,'#dfd5b8');
  rect(x+4,y-4,1,3,'#dfd5b8');
  rect(x-5,y-3,10,1,'#dfd5b8');
}

// The native overlay is topmost, so explicitly remove the portions covered by
// windows ahead of this airport in the host's front-to-back window list.
function slateClippedOverlay(rect,foreground){
  return (x,y,w,h,color)=>{
    let pieces=[[x,y,x+w,y+h]];
    for(const win of foreground){
      const [l,t,r,b]=win.b;
      pieces=pieces.flatMap(([a,c,z,d])=>{
        const left=Math.max(a,l),top=Math.max(c,t),right=Math.min(z,r),bottom=Math.min(d,b);
        if(left>=right||top>=bottom)return [[a,c,z,d]];
        const result=[];
        if(c<top)result.push([a,c,z,top]);
        if(bottom<d)result.push([a,bottom,z,d]);
        if(a<left)result.push([a,top,left,bottom]);
        if(right<z)result.push([right,top,z,bottom]);
        return result;
      });
      if(!pieces.length)break;
    }
    for(const [a,c,z,d] of pieces)rect(a,c,z-a,d-c,color);
  };
}

function slateAirportTraffic(rect,windowList,width,height,taskbar,time,visible,foregroundFlight,liftTime=time,overlayRect){
  const rooftops=windowList.map((w,i)=>slateAirportBounds(w,width,height,overlayRect?[]:windowList.slice(0,i))).filter(Boolean).slice(0,2);
  rooftops.forEach(a=>{
    const index=windowList.indexOf(a.win);
    a.overlay=!!overlayRect;
    if(a.overlay)a.overlayRect=slateClippedOverlay(overlayRect,windowList.slice(0,index));
  });
  for(const [id] of slateRooftopLife)if(!rooftops.some(a=>a.id===id))slateRooftopLife.delete(id);
  for(let i=slateFlights.length-1;i>=0;i--){
    const flight=slateFlights[i];
    if(time-flight.started>=flight.departureAt+flight.departureSeconds||!rooftops.some(a=>a.id===flight.id&&a.key===flight.key)){
      if(flight.nativeLeg)foregroundFlight?.();
      slateFlights.splice(i,1);
    }
  }
  if(time>=nextAirportVisit&&rooftops.length){
    nextAirportVisit=time+SLATE_AIRPORT_INTERVAL;
    const roofChoices=rooftops.filter(a=>!slateFlights.some(f=>f.id===a.id&&time-f.started>=f.approachSeconds&&time-f.started<f.departureAt));
    const choices=roofChoices.length?roofChoices:rooftops;
    if(choices.length){
    const runways=choices.filter(a=>a.runway);
    const plane=runways.length>0&&slateVisitCount++%2===0;
    const destinations=plane?runways:choices;
    const airport=destinations[Math.floor(Math.random()*destinations.length)];
    const front=!plane&&++slateHelicopterCount%2===0&&!!foregroundFlight;
    const routes=plane?null:slateHelicopterRoutes(airport,width,height,taskbar,visible,front||airport.overlay);
    if(plane||routes){
      const direction=Math.random()<.5?1:-1;
      const speed=Math.max(1,height/SLATE_VERTICAL_FLIGHT_SECONDS)*((airport.overlay||front)?.5:1);
      const cruise=Math.max(22,airport.y-72);
      const edge=direction>0?24:width-24,opposite=width-edge;
      const approachX=airport.stripMid-airport.stripWidth*.24*direction;
      const approachSeconds=Math.max(.2,(plane?Math.hypot(approachX-edge,airport.y-4-cruise):Math.hypot(routes.hover.x-routes.arrival.x,routes.hover.y-routes.arrival.y))/speed);
      const departureSeconds=Math.max(.2,(plane?Math.hypot(opposite-airport.stripMid,cruise-(airport.y-4)):Math.hypot(routes.departure.x-routes.pad.x,routes.departure.y-routes.pad.y))/speed);
      const hoverSeconds=plane?0:8+Math.random()*2;
      const touchdownAt=approachSeconds+hoverSeconds;
      const departureAt=touchdownAt+SLATE_TOUCHDOWN_SECONDS+SLATE_PARKED_SECONDS;
      slateFlights.push({id:airport.id,key:airport.key,started:time,plane,front,routes,
        direction,approachSeconds,departureSeconds,touchdownAt,departureAt});
    }
    }
  }
  for(const f of slateFlights){
    const a=rooftops.find(roof=>roof.id===f.id&&roof.key===f.key);
    if(!a)continue;
    const age=time-f.started,life=slateLifeFor(a,time);
    if(age>=f.departureAt-SLATE_PARKED_SECONDS&&!f.boarding){
      f.boarding=life.people.filter(p=>!p.flight&&p.exited&&!p.buildingJob).slice(0,f.plane?60:10);
      for(const person of f.boarding)person.flight=f;
    }
    if(age>=f.departureAt&&f.boarding&&!f.boarded){
      if(f.plane&&f.boarding.some(person=>!person.boarded))f.departureAt=age+.5;
      else{
        for(const person of f.boarding)if(!person.boarded)person.flight=null;
        f.boarded=true;
      }
    }
  }
  for(const a of rooftops){
    const sceneRect=rect;
    if(a.overlay)rect=a.overlayRect;
    const {y,stripWidth:runwayWidth,stripMid,pad}=a;
    const life=slateLifeFor(a,time),dt=Math.max(0,Math.min(1,time-life.last));
    life.last=time;
    const left=stripMid-runwayWidth/2,right=stripMid+runwayWidth/2;
    if(a.runway){
      rect(left,y-8,runwayWidth,8,'#414b60');
      rect(left+2,y-7,runwayWidth-4,1,'#b9c3d0');
      for(let x=left+8;x<right-8;x+=10)rect(x,y-4,5,1,'#eee1bd');
      // Fixed approach lights on the west end.
      for(let i=0;i<3;i++)rect(left+i*3,y-2,2,1,'#bad9d1');
      const terminal=left-27;
      rect(terminal,y-16,22,16,'#52627a');
      rect(terminal-2,y-18,26,2,'#78879c');
      for(let i=0;i<3;i++)rect(terminal+3+i*6,y-12,4,4,'#d7d3b4');
      rect(right+8,y-18,9,18,'#4b5b72');
      rect(right+6,y-21,13,5,'#abb7c3');
      rect(right+11,y-24,2,3,'#d88472');
    }
    drawSlateHelipad(rect,pad,y);
    const liftX=[a.win.b[2]+1,a.win.b[0]-14].find(x=>
      x>=4&&x+17<=width&&(a.overlay||visible(x-2,y,x+14,taskbar,a.id)));
    if(liftX!==undefined&&taskbar>y+20){
      const station=taskbar-2;
      rect(liftX-3,y-4,17,4,'#abb7c3');
      rect(liftX-4,station,19,2,'#b7aa92');
      rect(liftX,y,2,station-y,'#65748a');
      rect(liftX+10,y,2,station-y,'#8390a0');
      if(!life.lift)life.lift={stage:'up',position:1-(.72-.64)/.36,last:liftTime,group:[],hold:0};
      const lift=life.lift,liftDt=Math.max(0,Math.min(1,liftTime-lift.last))*(a.overlay?.5:1);
      lift.last=liftTime;
      if(lift.stage==='up'){
        lift.position=Math.max(0,lift.position-liftDt/(24*.36));
        if(lift.position===0){
          lift.stage='top';lift.hold=24*.18;lift.group=[];
          const room=120-life.people.length;
          if(room>=(a.overlay?2:4)){
            const batch=4+Math.floor(Math.random()*42);
            const count=Math.min(room,a.overlay?Math.ceil(batch/2):batch);
            for(let i=0;i<count;i++){
              const p={id:++slatePersonId,arrived:time+i*.30,x:liftX+6,exited:false,overlay:i<Math.floor(count/2),
                exitX:liftX>a.win.b[2]?a.right-5:a.left+5,
                color:['#c98c6b','#718ca8','#d1b879','#8da77e'][Math.floor(Math.random()*4)]};
              life.people.push(p);lift.group.push(p);
            }
          }
        }
      }else if(lift.stage==='top'){
        lift.hold=Math.max(0,lift.hold-liftDt);
        if(lift.hold===0&&lift.group.every(p=>p.exited))lift.stage='down';
      }else if(lift.stage==='down'){
        lift.position=Math.min(1,lift.position+liftDt/(24*.30));
        if(lift.position===1){lift.stage='bottom';lift.hold=24*.16;}
      }else{
        lift.hold=Math.max(0,lift.hold-liftDt);
        if(lift.hold===0)lift.stage='up';
      }
      const cabinFloor=Math.round(y+(station-y)*lift.position);
      if(cabinFloor<=y+2){
        const edge=liftX>a.win.b[2]?a.win.b[2]:a.win.b[0];
        const cabinEdge=liftX>a.win.b[2]?liftX-2:liftX+14;
        rect(Math.min(edge,cabinEdge)-1,y-2,Math.max(3,Math.abs(cabinEdge-edge)+2),2,'#d3c7a6');
      }
      rect(liftX-2,cabinFloor-14,16,14,'#495c72');
      rect(liftX,cabinFloor-12,12,7,'#a9becc');
      rect(liftX-2,cabinFloor-2,16,2,'#b6a584');
      rect(liftX+10,cabinFloor-11,2,2,'#e4cb91');
    }
    const sites=slateBuildingSites(a).filter(x=>a.overlay||visible(x-2,y-24,x+15,y,a.id));
    while(life.buildings.length<sites.length)life.buildings.push({x:sites[life.buildings.length],index:life.buildings.length,progress:0});
    const building=life.buildings.find(b=>b.progress<1);
    const builders=building?life.people.filter(p=>!p.flight&&p.exited).slice(0,3):[];
    let working=0;
    for(const b of life.buildings)drawSlateRooftopBuilding(rect,b,y);
    for(let i=0;i<life.people.length;i++){
      const p=life.people[i];if(time<p.arrived)continue;
      const wait=Math.max(a.left+5,Math.min(a.right-5,a.pad-18-(i%8)*5));
      const builderIndex=builders.indexOf(p);
      p.buildingJob=builderIndex>=0;
      const target=!p.exited?p.exitX:p.flight?(p.flight.plane?a.stripMid:a.pad):
        p.buildingJob?building.x+2+builderIndex*4:wait;
      p.x+=Math.sign(target-p.x)*Math.min(Math.abs(target-p.x),dt*16);
      if(!p.exited&&Math.abs(target-p.x)<.5)p.exited=true;
      if(p.buildingJob&&Math.abs(target-p.x)<.5)working++;
      if(p.flight&&Math.abs(target-p.x)<.5){p.boarded=true;continue;}
      drawSlatePassenger(a.overlay&&!p.overlay?sceneRect:rect,p.x,y,p.color,time);
    }
    life.people=life.people.filter(p=>!p.boarded);
    if(building&&working)building.progress=Math.min(1,building.progress+dt*working/35);
    rect=sceneRect;
  }
  for(const f of slateFlights){
    const a=rooftops.find(airport=>airport.id===f.id);
    if(!a)continue;
    const flightRect=a.overlay?a.overlayRect:rect;
    const age=time-f.started,dir=f.direction;
    const edge=dir>0?24:width-24,opposite=width-edge;
    const lerp=(start,end,q)=>start+(end-start)*Math.max(0,Math.min(1,q));
    const cruise=Math.max(22,a.y-72);
    let x,y;
    if(f.plane){
      const roll=a.stripWidth*.24*dir;
      const approach=a.stripMid-roll;
      const departure=a.stripMid+roll;
      if(age<f.approachSeconds){
        x=lerp(edge,approach,age/f.approachSeconds);
        y=lerp(cruise,a.y-4,age/f.approachSeconds);
      }else if(age<f.departureAt-SLATE_PARKED_SECONDS){
        x=lerp(approach,a.stripMid,(age-f.approachSeconds)/SLATE_TOUCHDOWN_SECONDS);
        y=a.y-4;
      }else if(age<f.departureAt){x=a.stripMid;y=a.y-4;}
      else{
        const progress=(age-f.departureAt)/f.departureSeconds;
        x=lerp(a.stripMid,opposite,progress);
        y=lerp(a.y-4,cruise,progress);
      }
      drawSlateAirportPlane(flightRect,x,y,dir);
      continue;
    }
    const {pad,hover,arrival,departure}=f.routes;
    const arriving=age<f.approachSeconds;
    const leaving=age>=f.departureAt;
    const leg=arriving?'arrival':leaving?'departure':null;
    const from=arriving?arrival:pad;
    const to=arriving?hover:departure;
    const heading=leaving?(departure.x>=pad.x?1:-1):(hover.x>=arrival.x?1:-1);
    const remaining=arriving?f.approachSeconds-age:f.departureAt+f.departureSeconds-age;
    const progress=1-remaining/(arriving?f.approachSeconds:f.departureSeconds);
    x=leg?lerp(from.x,to.x,progress):pad.x;
    y=leg?lerp(from.y,to.y,progress):
      lerp(hover.y,pad.y,(age-f.touchdownAt)/SLATE_TOUCHDOWN_SECONDS);
    if(leg&&f.front&&foregroundFlight&&f.nativeLeg!==leg&&remaining>.1){
      f.nativeLeg=leg;
      foregroundFlight(x,y,to.x,to.y,remaining,heading);
    }
    if(leg&&f.nativeLeg===leg)continue;
    if(!leg)f.nativeLeg=null;
    drawSlateShuttle(flightRect,x,y,time*375,heading);
  }
}

function drawSlateTruck(rect,x,y,direction,working,time){
  const part=(dx,dy,w,h,color)=>rect(x+(direction>0?dx:-dx-w),y+dy,w,h,color);
  part(-14,-9,26,7,'#4d596f');part(-14,-11,15,4,'#9a8a70');
  part(3,-12,8,6,'#7b899d');part(5,-11,5,3,'#b9c7cc');part(11,-7,2,2,'#dfcca0');
  for(const axle of [-10,6]){
    part(axle,-4,5,4,'#313849');part(axle+1,-3,3,2,'#8892a0');
  }
  if(working&&Math.floor(time/210)%2===0)part(3,-14,3,2,'#e7b769');
}
