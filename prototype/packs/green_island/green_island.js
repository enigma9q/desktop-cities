'use strict';

const ISLAND_PALETTES = {
  day: {
    ink: '#223326',
    seaDeep: '#1b58a1',
    seaMid: '#2673c7',
    seaLight: '#3b91de',
    surf: '#70c2ed',
    foam: '#e3f6fc',
    sandWet: '#c4a86e',
    sand: '#ead7a1',
    sandHi: '#f5e8c1',
    grassDeep: '#37702b',
    grassDark: '#4a9137',
    grass: '#63b344',
    grassLight: '#80cc56',
    grassHi: '#9fe06e',
    pathEdge: '#a68456',
    path: '#d6ba87',
    pathHi: '#ebd4a7',
    cliffHi: '#b8855a',
    cliff: '#8f613e',
    cliffShade: '#694327',
    cliffDeep: '#452916',
    mtnHi: '#b2b9cc',
    mtn: '#838a9e',
    mtnShade: '#5c6275',
    mtnDeep: '#3b3f4f',
    cave: '#17131c',
    treeEdge: '#1d4724',
    pineDeep: '#1c4a23',
    pineDark: '#286931',
    pineMid: '#3c8f42',
    pineLight: '#5eba52',
    pineHi: '#8ce06c',
    trunk: '#633f22',
    woodHi: '#c78d5c',
    wood: '#9e683d',
    woodDark: '#5e391e',
    wall: '#f0eadc',
    wallShade: '#c4bba8',
    stoneHi: '#c7cfd9',
    stone: '#969fab',
    stoneDark: '#5c6470',
    roofRedHi: '#eb766c',
    roofRed: '#cc4941',
    roofRedDark: '#8c2b26',
    roofBluHi: '#6c9cd4',
    roofBlu: '#416fa6',
    roofBluDark: '#27466e',
    roofGrnHi: '#5eb374',
    roofGrn: '#39824e',
    roofGrnDark: '#215230',
    roofOrgHi: '#f0a067',
    roofOrg: '#d47b40',
    roofOrgDark: '#914e22',
    win: '#486680',
    winLit: '#5b7a96',
    door: '#52331d',
    white: '#f7f9fc',
    boatHull: '#eef1f5',
    boatTrim: '#3364a1',
    sail: '#faf7eb',
    sailShade: '#d4cebd',
    lantern: '#f7e28b',
    torch: '#f5b851',
    flRed: '#eb6c6c',
    flYel: '#f7df65',
    flBlu: '#75b2f5',
    skin: '#f2cca6',
    winBar: '#d5dae0',
    winBarTop: '#9aa3b2'
  },
  night: {
    ink: '#11191a',
    seaDeep: '#0e2140',
    seaMid: '#142f57',
    seaLight: '#1d4273',
    surf: '#2c588a',
    foam: '#5c8cb5',
    sandWet: '#544b3c',
    sand: '#6e6350',
    sandHi: '#7d715c',
    grassDeep: '#18331a',
    grassDark: '#224523',
    grass: '#2e592d',
    grassLight: '#3b6e37',
    grassHi: '#498242',
    pathEdge: '#473b2c',
    path: '#665743',
    pathHi: '#786750',
    cliffHi: '#59412e',
    cliff: '#453122',
    cliffShade: '#302116',
    cliffDeep: '#1f140d',
    mtnHi: '#4e5569',
    mtn: '#383d4d',
    mtnShade: '#252938',
    mtnDeep: '#171a24',
    cave: '#0b090e',
    treeEdge: '#102614',
    pineDeep: '#0f2614',
    pineDark: '#16361d',
    pineMid: '#214f29',
    pineLight: '#306b38',
    pineHi: '#438549',
    trunk: '#332012',
    woodHi: '#634730',
    wood: '#4f3723',
    woodDark: '#332114',
    wall: '#787880',
    wallShade: '#54555e',
    stoneHi: '#6b7280',
    stone: '#515763',
    stoneDark: '#343942',
    roofRedHi: '#873d3a',
    roofRed: '#6e2b28',
    roofRedDark: '#4a1b19',
    roofBluHi: '#3c5b82',
    roofBlu: '#294161',
    roofBluDark: '#192940',
    roofGrnHi: '#366945',
    roofGrn: '#234a30',
    roofGrnDark: '#15301e',
    roofOrgHi: '#8a5433',
    roofOrg: '#6e4125',
    roofOrgDark: '#4a2a16',
    win: '#263547',
    winLit: '#ffe885',
    door: '#2e1d11',
    white: '#9aa3b2',
    boatHull: '#8a93a3',
    boatTrim: '#244066',
    sail: '#99968b',
    sailShade: '#6e6c63',
    lantern: '#fff099',
    torch: '#ffbe55',
    flRed: '#853e42',
    flYel: '#8f813e',
    flBlu: '#42638a',
    skin: '#917a66',
    winBar: '#2b3140',
    winBarTop: '#454e63'
  }
};

function getIslandTheme() {
  const isDark = typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return isDark ? 'night' : 'day';
}

function islandHash(index, seed) {
  let value = Math.imul(index + 1, 0x9e3779b1) ^ seed;
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
}

function islandHash2(x, y, seed = 0) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function islandSmoothNoise(x, y, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const v00 = islandHash2(ix, iy, seed);
  const v10 = islandHash2(ix + 1, iy, seed);
  const v01 = islandHash2(ix, iy + 1, seed);
  const v11 = islandHash2(ix + 1, iy + 1, seed);
  return (v00 * (1 - ux) + v10 * ux) * (1 - uy) + (v01 * (1 - ux) + v11 * ux) * uy;
}

// ==============================================================================
// CUSTOM 16-BIT COASTAL RPG BUILDINGS FOR CITY BUILDER (ZERO POKEBALLS!)
// ==============================================================================
function makeIslandBuildingSteps(kind) {
  const s0 = [[2, 58, 60, 4, 'grassDeep'], [6, 54, 52, 6, 'ink'], [7, 55, 50, 4, 'stoneDark']];
  const s1 = [[6, 44, 52, 11, 'ink'], [7, 45, 50, 9, kind === 'lodge' ? 'wood' : 'wall'], [49, 45, 8, 9, kind === 'lodge' ? 'woodDark' : 'wallShade']];
  const s2 = [[6, 33, 52, 12, 'ink'], [7, 34, 50, 11, kind === 'lodge' ? 'wood' : 'wall'], [49, 34, 8, 11, kind === 'lodge' ? 'woodDark' : 'wallShade']];
  const roofMain = kind === 'inn' ? 'roofRed' : kind === 'market' ? 'roofBlu' : kind === 'lodge' ? 'roofGrn' : 'roofOrg';
  const roofHi = kind === 'inn' ? 'roofRedHi' : kind === 'market' ? 'roofBluHi' : kind === 'lodge' ? 'roofGrnHi' : 'roofOrgHi';
  const roofDark = kind === 'inn' ? 'roofRedDark' : kind === 'market' ? 'roofBluDark' : kind === 'lodge' ? 'roofGrnDark' : 'roofOrgDark';
  const s3 = [
    [5, 22, 54, 12, 'ink'], [8, 18, 48, 5, 'ink'], [12, 15, 40, 4, 'ink'],
    [6, 23, 52, 9, roofMain], [9, 19, 46, 5, roofMain], [13, 16, 38, 4, roofHi],
    [5, 31, 54, 3, roofDark]
  ];
  const s4 = [
    [26, 42, 12, 16, 'ink'], [27, 43, 10, 15, 'door'],
    [11, 38, 11, 10, 'ink'], [12, 39, 9, 8, 'winLit'], [16, 39, 1, 8, 'wood'],
    [42, 38, 11, 10, 'ink'], [43, 39, 9, 8, 'winLit'], [47, 39, 1, 8, 'wood']
  ];
  const s5 = [];
  if (kind === 'inn') {
    // Skylight dormer + chimney + flowerboxes (NO Pokeball)
    s5.push(
      [44, 9, 8, 10, 'ink'], [45, 10, 6, 8, 'cliff'], [45, 10, 3, 2, 'cliffHi'],
      [24, 17, 16, 10, 'ink'], [25, 18, 14, 8, roofDark], [27, 20, 10, 4, 'winLit'], [27, 18, 10, 2, 'white'],
      [11, 48, 11, 3, 'wood'], [13, 48, 2, 2, 'flRed'], [18, 48, 2, 2, 'flYel'],
      [42, 48, 11, 3, 'wood'], [44, 48, 2, 2, 'flBlu'], [49, 48, 2, 2, 'flRed']
    );
  } else if (kind === 'market') {
    s5.push(
      [31, 8, 2, 7, 'ink'], [27, 10, 10, 2, 'woodHi'],
      [9, 34, 46, 5, 'ink'], [10, 35, 44, 3, 'roofBlu'],
      [14, 35, 5, 3, 'white'], [25, 35, 5, 3, 'white'], [36, 35, 5, 3, 'white'], [47, 35, 5, 3, 'white']
    );
  } else if (kind === 'lodge') {
    s5.push(
      [12, 9, 8, 10, 'ink'], [13, 10, 6, 8, 'stone'], [14, 10, 3, 2, 'white'],
      [7, 40, 50, 1, 'woodDark'], [7, 46, 50, 1, 'woodDark'], [7, 51, 50, 1, 'woodDark']
    );
  } else {
    s5.push(
      [43, 10, 7, 9, 'ink'], [44, 11, 5, 7, 'cliff'],
      [23, 35, 18, 3, roofDark]
    );
  }
  return [s0, s1, s2, s3, s4, s5];
}

const ISLAND_BUILDINGS = [
  { id: 'harbor_inn', name: 'Harbor Inn', steps: makeIslandBuildingSteps('inn') },
  { id: 'harbor_market', name: 'Harbor Market', steps: makeIslandBuildingSteps('market') },
  { id: 'forest_lodge', name: 'Timber Lodge', steps: makeIslandBuildingSteps('lodge') },
  { id: 'coastal_cottage', name: 'Coastal Cottage', steps: makeIslandBuildingSteps('cottage') },
  { id: 'lighthouse_keeper', name: 'Keeper Cottage', steps: makeIslandBuildingSteps('cottage') }
].map(b => ({ ...b, palette: ISLAND_PALETTES.day }));

window.ISLAND_ART = ISLAND_BUILDINGS;
window.SLATE_ART = ISLAND_BUILDINGS;

function drawIslandConstruction(rect, art, x, floor, tile, lane, stage, progress) {
  const palette = ISLAND_PALETTES[getIslandTheme()];
  const base = floor - 63 * tile;
  for (let i = 0; i < art.steps.length && i <= stage; i++) {
    const step = art.steps[i];
    if (!step.length) continue;
    let reveal = -Infinity;
    if (i === stage) {
      if (progress <= 0) break;
      const top = Math.min(...step.map(r => r[1]));
      const bottom = Math.max(...step.map(r => r[1] + r[3]));
      reveal = bottom - (bottom - top) * progress;
    }
    for (const [dx, dy, w, h, color] of step) {
      const left = Math.round(x + dx * tile);
      const right = Math.round(x + (dx + w) * tile);
      const upper = Math.round(base + Math.max(dy, reveal) * tile);
      const lower = Math.round(base + (dy + h) * tile);
      if (right > left && lower > upper) {
        rect(left, upper, right - left, lower - upper, palette[color] || palette.wall);
      }
    }
  }
}

// ==============================================================================
// SPRITE DRAWING HELPERS (3/4 Top-Down Map vs. True Side-View Window Strip)
// ==============================================================================
function drawPlumpConifer(rect, x, y, P, variant = 0) {
  // Ground shadow & trunk
  rect(x + 4, y + 20, 10, 1, P.grassDeep);
  rect(x + 5, y + 19, 8, 1, P.grassDeep);
  rect(x + 7, y + 16, 4, 4, P.treeEdge);
  rect(x + 8, y + 16, 2, 4, P.trunk);

  // Plump 3-tier rounded domes
  const tiers = variant === 0
    ? [[8.5, 13.5, 7.2, 4.0], [8.5, 9.5, 6.2, 4.2], [8.5, 5.2, 4.6, 4.0]]
    : [[8.5, 13.2, 7.6, 4.2], [8.5, 8.8, 6.0, 4.0], [8.5, 4.8, 4.2, 3.8]];

  // Soft forest-green silhouette border
  for (let py = 1; py <= 18; py++) {
    for (let px = 1; px <= 16; px++) {
      let inside = false;
      let neighbor = false;
      for (const [cx, cy, rx, ry] of tiers) {
        const d = ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2;
        if (d <= 1.0) inside = true;
        if (((px - 1 - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1.0 ||
            ((px + 1 - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1.0 ||
            ((px - cx) / rx) ** 2 + ((py - 1 - cy) / ry) ** 2 <= 1.0 ||
            ((px - cx) / rx) ** 2 + ((py + 1 - cy) / ry) ** 2 <= 1.0) {
          neighbor = true;
        }
      }
      if (!inside && neighbor) {
        rect(x + px, y + py, 1, 1, P.treeEdge);
      }
    }
  }

  for (let t = 0; t < tiers.length; t++) {
    const [cx, cy, rx, ry] = tiers[t];
    for (let py = 1; py <= 17; py++) {
      for (let px = 1; px <= 16; px++) {
        const d = ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2;
        if (d <= 1.0) {
          let col = px < cx + 1 ? P.pineLight : P.pineMid;
          if (py > cy + ry * 0.45) col = P.pineDeep;
          else if (px > cx + rx * 0.35) col = P.pineDark;
          else if (px < cx - rx * 0.15 && py < cy + ry * 0.1) {
            col = (d < 0.45 || (t === 2 && py < cy)) ? P.pineHi : P.pineLight;
          }
          rect(x + px, y + py, 1, 1, col);
        }
      }
    }
  }
}

function drawPalmTree(rect, x, y, P) {
  rect(x + 5, y + 20, 8, 1, P.sandWet);
  for (let i = 0; i < 11; i++) {
    const tx = x + 7 + (i > 4 ? 1 : 0) + (i > 8 ? 1 : 0);
    const ty = y + 9 + i;
    rect(tx - 1, ty, 4, 1, P.treeEdge);
    rect(tx, ty, 2, 1, i % 2 === 0 ? P.woodHi : P.trunk);
  }
  const fronds = [
    [1, 7, 5, 2, P.pineDark], [2, 6, 5, 2, P.pineMid], [3, 5, 4, 2, P.pineLight],
    [11, 7, 5, 2, P.pineDark], [10, 6, 5, 2, P.pineMid], [10, 5, 4, 2, P.pineLight],
    [2, 9, 3, 2, P.pineDeep], [12, 9, 3, 2, P.pineDeep],
    [5, 3, 8, 3, P.pineLight], [6, 2, 5, 2, P.pineHi]
  ];
  for (const [fx, fy, fw, fh, col] of fronds) {
    rect(x + fx - 1, y + fy, fw + 2, fh, P.treeEdge);
    rect(x + fx, y + fy - 1, fw, fh + 2, P.treeEdge);
  }
  for (const [fx, fy, fw, fh, col] of fronds) {
    rect(x + fx, y + fy, fw, fh, col);
  }
}

function drawTopDownBuilding(rect, x, y, kind, P) {
  rect(x + 2, y + 28, 32, 3, P.grassDeep);
  rect(x + 2, y + 14, 32, 15, P.ink);
  rect(x + 3, y + 15, 30, 13, kind === 'lodge' ? P.wood : P.wall);
  rect(x + 28, y + 15, 5, 13, kind === 'lodge' ? P.woodDark : P.wallShade);
  rect(x + 3, y + 26, 30, 2, P.stoneDark);

  const rMain = kind === 'inn' ? P.roofRed : kind === 'market' ? P.roofBlu : kind === 'lodge' ? P.roofGrn : P.roofOrg;
  const rHi = kind === 'inn' ? P.roofRedHi : kind === 'market' ? P.roofBluHi : kind === 'lodge' ? P.roofGrnHi : P.roofOrgHi;
  const rDark = kind === 'inn' ? P.roofRedDark : kind === 'market' ? P.roofBluDark : kind === 'lodge' ? P.roofGrnDark : P.roofOrgDark;

  for (let row = 0; row < 10; row++) {
    const ins = Math.max(0, 4 - Math.floor(row / 2));
    rect(x + 1 + ins, y + 5 + row, 34 - ins * 2, 1, P.ink);
    const col = row < 2 ? rHi : (row >= 8 ? rDark : rMain);
    rect(x + 2 + ins, y + 5 + row, 32 - ins * 2, 1, col);
  }
  rect(x + 1, y + 14, 34, 1, P.ink);

  if (kind === 'inn') {
    for (let sx = 5; sx < 31; sx += 4) {
      rect(x + sx, y + 9, 2, 1, rDark);
      rect(x + sx + 1, y + 11, 2, 1, rDark);
    }
    rect(x + 26, y + 1, 5, 6, P.ink);
    rect(x + 27, y + 2, 3, 5, P.cliff);
    rect(x + 27, y + 2, 2, 1, P.cliffHi);
    // Skylight dormer (NO Pokeball!)
    rect(x + 13, y + 6, 10, 6, P.ink);
    rect(x + 14, y + 7, 8, 4, rDark);
    rect(x + 15, y + 8, 6, 2, P.winLit);
    rect(x + 15, y + 7, 6, 1, P.white);
    rect(x + 13, y + 16, 10, 3, P.ink);
    rect(x + 14, y + 17, 8, 2, rDark);
    rect(x + 14, y + 19, 8, 9, P.ink);
    rect(x + 15, y + 20, 6, 8, P.door);
    rect(x + 16, y + 21, 4, 2, P.winLit);
    for (const wx of [5, 24]) {
      rect(x + wx, y + 18, 7, 6, P.ink);
      rect(x + wx + 1, y + 19, 5, 4, P.winLit);
      rect(x + wx + 3, y + 19, 1, 4, P.wood);
      rect(x + wx, y + 24, 7, 2, P.wood);
      rect(x + wx + 1, y + 24, 1, 1, P.flRed);
      rect(x + wx + 5, y + 24, 1, 1, P.flYel);
    }
  } else if (kind === 'market') {
    rect(x + 17, y + 1, 2, 5, P.ink);
    rect(x + 14, y + 2, 8, 2, P.ink);
    rect(x + 15, y + 2, 6, 1, P.woodHi);
    rect(x + 5, y + 16, 26, 4, P.ink);
    rect(x + 6, y + 17, 24, 2, P.roofBlu);
    for (const ax of [8, 14, 20, 26]) rect(x + ax, y + 17, 3, 2, P.white);
    rect(x + 14, y + 20, 8, 8, P.ink);
    rect(x + 15, y + 21, 6, 7, P.door);
    rect(x + 6, y + 20, 7, 5, P.ink);
    rect(x + 7, y + 21, 5, 3, P.win);
    rect(x + 23, y + 20, 7, 5, P.ink);
    rect(x + 24, y + 21, 5, 3, P.winLit);
    rect(x + 1, y + 23, 4, 5, P.ink);
    rect(x + 2, y + 24, 2, 3, P.wood);
  } else if (kind === 'lodge') {
    for (const ly of [18, 21, 24]) rect(x + 3, y + ly, 30, 1, P.woodDark);
    rect(x + 6, y + 1, 5, 6, P.ink);
    rect(x + 7, y + 2, 3, 5, P.stone);
    rect(x + 8, y + 2, 2, 1, P.white);
    rect(x + 13, y + 18, 10, 10, P.ink);
    rect(x + 14, y + 19, 8, 9, P.door);
    rect(x + 12, y + 17, 12, 2, P.woodHi);
    for (const wx of [5, 24]) {
      rect(x + wx, y + 19, 7, 5, P.ink);
      rect(x + wx + 1, y + 20, 5, 3, P.winLit);
    }
  } else {
    rect(x + 22, y + 2, 5, 5, P.ink);
    rect(x + 23, y + 3, 3, 4, P.cliff);
    rect(x + 10, y + 19, 7, 9, P.ink);
    rect(x + 11, y + 20, 5, 8, P.door);
    rect(x + 19, y + 18, 8, 6, P.ink);
    rect(x + 20, y + 19, 6, 4, P.winLit);
    rect(x + 23, y + 19, 1, 4, P.wood);
    rect(x + 19, y + 24, 8, 2, P.grassLight);
    rect(x + 20, y + 24, 1, 1, P.flRed);
    rect(x + 25, y + 24, 1, 1, P.flYel);
  }
}

function drawTopDownBoat(rect, x, y, dirX, dirY, P) {
  const bx = Math.round(x);
  const by = Math.round(y);
  if (Math.abs(dirX) >= Math.abs(dirY)) {
    // Horizontal cruising harbor boat (18x11)
    const east = dirX >= 0;
    const fx = (dx, w) => east ? bx + dx : bx + 18 - dx - w;
    rect(fx(0, 3), by + 4, 3, 3, P.foam);
    rect(fx(3, 12), by + 2, 12, 7, P.ink);
    rect(fx(14, 3), by + 3, 3, 5, P.ink);
    rect(fx(16, 2), by + 4, 2, 3, P.ink);
    rect(fx(4, 11), by + 3, 11, 5, P.boatHull);
    rect(fx(14, 3), by + 4, 3, 3, P.boatHull);
    rect(fx(5, 9), by + 4, 9, 3, P.wood);
    rect(fx(7, 5), by + 4, 5, 3, P.white);
    rect(fx(10, 2), by + 4, 2, 3, P.win);
  } else {
    // Vertical cruising harbor boat (11x18)
    rect(bx + 3, by, 5, 2, P.foam);
    rect(bx + 2, by + 3, 7, 13, P.ink);
    rect(bx + 3, by + 4, 5, 11, P.boatHull);
    rect(bx + 4, by + 5, 3, 9, P.wood);
    rect(bx + 4, by + 8, 3, 4, P.white);
    rect(bx + 4, by + 9, 3, 2, P.win);
  }
}

// ==============================================================================
// STATIC ISLAND TERRAIN & LANDMARKS CACHED LAYER (480x272 Pixel Grid)
// ==============================================================================
let islandCache = null;
const islandBase = new Image();
islandBase.src = 'thumbnail.png';

function buildIslandCache(themeName) {
  const P = ISLAND_PALETTES[themeName];
  const GW = 480;
  const GH = 272;
  const tile = document.createElement('canvas');
  tile.width = GW;
  tile.height = GH;
  const pen = tile.getContext('2d');
  const rect = (x, y, w, h, color) => {
    pen.fillStyle = color;
    pen.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };

  // Compute continuous archipelago elevation map
  const landVal = new Float32Array(GW * GH);
  const blobs = [
    [68, 52, 66, 52, 1.05],
    [66, 114, 66, 62, 1.04],
    [124, 118, 62, 54, 1.02],
    [82, 174, 72, 54, 1.02],
    [142, 196, 78, 46, 1.00],
    [218, 190, 78, 46, 1.02],
    [294, 180, 74, 44, 1.02],
    [356, 166, 54, 34, 0.94],
    [234, 48, 56, 40, 0.98],
    [304, 50, 70, 44, 1.04],
    [368, 64, 60, 44, 1.00],
    [364, 114, 48, 38, 0.94],
    [440, 132, 24, 28, 0.94],
    [400, 234, 40, 24, 0.94],
    [28, 236, 20, 15, 0.88]
  ];

  for (let y = 0; y < GH; y++) {
    const riverX = 166 + 18 * Math.min(1, Math.max(0, (y - 25) / 65)) + 5 * Math.sin(y * 0.09);
    for (let x = 0; x < GW; x++) {
      let v = 0;
      for (const [bx, by, rx, ry, amp] of blobs) {
        const d2 = ((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2;
        if (d2 < 3.5) {
          const e = amp * Math.exp(-1.38 * d2);
          if (e > v) v = e;
        }
      }
      v += (islandSmoothNoise(x * 0.045, y * 0.045, 19) - 0.5) * 0.08;

      // Central lake + islet
      const lakeD2 = ((x - 242) / 52) ** 2 + ((y - 112) / 36) ** 2;
      if (lakeD2 < 0.85) v = 0.20;
      const isletD2 = ((x - 242) / 16) ** 2 + ((y - 112) / 12) ** 2;
      if (isletD2 < 1.0) v = 0.72;

      // River & outlet
      if (y < 94 && Math.abs(x - riverX) < 7.5) v = 0.22;
      if (y > 105 && y < 117 && x > 288 && x < 330) v = 0.24;

      // Forest ponds
      if (((x - 48) / 17) ** 2 + ((y - 144) / 11) ** 2 < 1.0) v = 0.22;
      if (((x - 66) / 19) ** 2 + ((y - 204) / 12) ** 2 < 1.0) v = 0.22;

      landVal[y * GW + x] = v;
    }
  }

  // Paint base ocean, surf, foam, beaches & meadow
  rect(0, 0, GW, GH, P.seaDeep);
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      const v = landVal[y * GW + x];
      if (v <= 0.22) continue;
      let col = P.seaMid;
      if (v > 0.51) {
        const alt = ((((x >> 4) + (y >> 4)) & 1) === 0) && (((x + y) & 3) === 0);
        col = alt ? P.grassLight : P.grass;
      } else if (v > 0.495) {
        col = P.grassDark;
      } else if (v > 0.436) {
        if (v < 0.45) col = P.sandWet;
        else col = ((x * 7 + y * 13) % 29 === 0) ? P.sandHi : P.sand;
      } else if (v > 0.395) {
        col = P.foam;
      } else if (v > 0.37) {
        col = P.surf;
      } else if (v > 0.31) {
        col = P.seaLight;
      }
      rect(x, y, 1, 1, col);
    }
  }

  // South-facing coastal earth cliffs
  for (let y = 0; y < GH - 6; y++) {
    for (let x = 0; x < GW; x++) {
      if (landVal[y * GW + x] > 0.51 && landVal[(y + 5) * GW + x] <= 0.46) {
        rect(x, y + 1, 1, 1, P.cliffHi);
        rect(x, y + 2, 1, 4, x % 4 === 0 ? P.cliffShade : P.cliff);
        rect(x, y + 6, 1, 1, P.cliffDeep);
      }
    }
  }

  // Waterfall gorge
  for (let y = 0; y < 32; y++) {
    const rx = Math.round(166 + 18 * Math.min(1, Math.max(0, (y - 25) / 65)) + 5 * Math.sin(y * 0.09));
    rect(rx - 8, y, 3, 1, P.cliff);
    rect(rx + 6, y, 3, 1, P.cliffShade);
    rect(rx - 5, y, 11, 1, P.seaLight);
  }

  // Staggered, asymmetrical craggy mountain range (top-left)
  for (let x = 6; x < 156; x++) {
    const topEdge = Math.max(0, 2 + Math.round(4 * Math.sin(x * 0.09) + 3 * Math.cos(x * 0.23)));
    const botEdge = 46 + Math.round(3 * Math.sin(x * 0.07 + 1.2));
    rect(x, topEdge, 1, botEdge - topEdge, P.mtnShade);
  }
  const peaks = [
    [16, 1, 26, 34, 3], [38, 0, 34, 38, 7], [68, 2, 28, 34, 11],
    [94, 0, 36, 39, 15], [124, 1, 30, 36, 19], [146, 4, 22, 32, 23],
    [26, 10, 30, 32, 31], [56, 8, 32, 34, 37], [84, 11, 28, 30, 41],
    [110, 9, 34, 33, 43], [138, 13, 26, 29, 47],
    [18, 21, 24, 24, 53], [42, 19, 26, 26, 59], [102, 19, 28, 26, 61], [128, 22, 24, 23, 67]
  ];
  for (const [pxC, pyT, pw, ph, seed] of peaks) {
    const half = Math.floor(pw / 2);
    for (let row = 0; row < ph; row++) {
      const y = pyT + row;
      if (y >= GH) break;
      const prog = row / Math.max(1, ph - 1);
      const ridgeShift = Math.round(Math.sin(prog * 3.1 + seed) * 1.6);
      const spanL = Math.max(1, Math.round(prog * half * (0.92 + 0.14 * islandHash2(pxC, seed, 1))));
      const spanR = Math.max(1, Math.round(prog * half * (0.92 + 0.14 * islandHash2(pxC, seed, 2))));
      for (let dx = -spanL; dx <= spanR; dx++) {
        const x = pxC + dx + ridgeShift;
        if (x >= 6 && x < 156) {
          let col = P.mtnShade;
          if (dx === -spanL || dx === spanR || row === 0) col = P.mtnDeep;
          else if (dx < 0) col = ((dx + row + seed) % 5 === 0) ? P.mtn : P.mtnHi;
          else if (dx === 0) col = P.mtnHi;
          else if (dx > spanR - 2) col = P.mtnDeep;
          rect(x, y, 1, 1, col);
        }
      }
    }
  }

  // Stepped, grass-overhung cliff wall below mountains
  for (let x = 8; x < 156; x++) {
    const cTop = 44 + Math.round(2 * Math.sin(x * 0.08));
    rect(x, cTop, 1, 1, P.grassDark);
    rect(x, cTop + 1, 1, 1, P.cliffHi);
    for (let cy = cTop + 2; cy < cTop + 11; cy++) {
      rect(x, cy, 1, 1, ((x + Math.floor(cy / 3)) % 4 === 0) ? P.cliffShade : P.cliff);
    }
    rect(x, cTop + 11, 1, 1, P.cliffDeep);
  }

  // Recessed cave entrance + torches
  rect(62, 33, 20, 23, P.ink);
  rect(63, 34, 18, 21, P.cliffHi);
  rect(65, 36, 14, 19, P.cliffShade);
  rect(67, 39, 10, 16, P.cave);
  rect(64, 46, 2, 4, P.torch);
  rect(78, 46, 2, 4, P.torch);

  // Hilltop town plateau cliff & stone staircase
  for (let y = 80; y < 93; y++) {
    for (let x = 284; x < 404; x++) {
      if (x >= 334 && x <= 348) continue;
      const col = y === 80 ? P.grassHi : y === 81 ? P.grassDark : y === 82 ? P.cliffHi : y === 92 ? P.cliffDeep : (x % 4 === 0 ? P.cliffShade : P.cliff);
      rect(x, y, 1, 1, col);
    }
  }
  rect(333, 80, 17, 13, P.ink);
  for (let sy = 81; sy < 92; sy += 2) {
    rect(335, sy, 13, 1, P.stoneHi);
    rect(335, sy + 1, 13, 1, P.stone);
  }

  // Winding dirt paths
  const pathPts = [
    [72, 56], [72, 74], [112, 74], [112, 146], [186, 146], [272, 146],
    [272, 146], [272, 54], [312, 54], [341, 54], [341, 156], [272, 156],
    [272, 108], [316, 108], [316, 146]
  ];
  const isPath = new Uint8Array(GW * GH);
  for (let i = 0; i < pathPts.length - 1; i++) {
    const [x0, y0] = pathPts[i];
    const [x1, y1] = pathPts[i + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const cx = Math.round(x0 + (x1 - x0) * s / steps);
      const cy = Math.round(y0 + (y1 - y0) * s / steps);
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const d = dx * dx + dy * dy;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && landVal[ny * GW + nx] > 0.51 && d <= 25) {
            isPath[ny * GW + nx] = 1;
            rect(nx, ny, 1, 1, d <= 6 ? P.pathHi : (d <= 16 ? P.path : P.pathEdge));
          }
        }
      }
    }
  }

  // Wooden bridges & harbor pier
  rect(162, 47, 22, 9, P.ink);
  rect(163, 48, 20, 7, P.wood);
  for (let bx = 164; bx < 183; bx += 3) rect(bx, 48, 1, 7, P.woodDark);

  rect(302, 103, 10, 14, P.ink);
  rect(303, 104, 8, 12, P.wood);
  for (let by = 105; by < 116; by += 3) rect(303, by, 8, 1, P.woodDark);

  rect(294, 190, 16, 35, P.ink);
  rect(295, 190, 14, 34, P.wood);
  for (let py = 192; py < 224; py += 4) rect(295, py, 14, 1, P.woodDark);

  // Tall grass tufts & wildflowers
  for (let gy = 24; gy < 225; gy += 16) {
    for (let gx = 26; gx < 395; gx += 22) {
      if (landVal[gy * GW + gx] > 0.53 && !isPath[gy * GW + gx]) {
        if (islandHash2(gx, gy, 55) > 0.45) {
          for (let tx = gx; tx < Math.min(GW - 2, gx + 8); tx += 2) {
            rect(tx, gy, 1, 1, P.grassDark);
            rect(tx, gy - 1, 1, 1, P.grassHi);
            rect(tx + 1, gy + 2, 1, 1, P.grassDark);
          }
        } else if (islandHash2(gx, gy, 88) > 0.72) {
          rect(gx, gy, 1, 1, P.flRed);
          rect(gx + 3, gy + 2, 1, 1, P.flYel);
          rect(gx + 6, gy + 1, 1, 1, P.flBlu);
        }
      }
    }
  }

  // Y-sorted plump conifer woodlands, palms, boulders, ruins & coastal buildings
  const queue = [];
  const forestZones = [
    [184, 4, 256, 36, 10],
    [386, 8, 416, 42, 10],
    [10, 58, 52, 156, 10],
    [54, 158, 194, 202, 11],
    [312, 92, 386, 124, 10],
    [232, 94, 248, 106, 11]
  ];
  for (const [x0, y0, x1, y1, step] of forestZones) {
    for (let gy = y0; gy < y1; gy += step) {
      for (let gx = x0; gx < x1; gx += step) {
        if ((gx <= x0 + step || gx >= x1 - step || gy <= y0 + step || gy >= y1 - step) && islandHash2(gx, gy, 91) < 0.28) {
          continue;
        }
        const jx = gx + Math.round((islandHash2(gx, gy, 12) - 0.5) * 8);
        const jy = gy + Math.round((islandHash2(gx, gy, 34) - 0.5) * 6);
        const cx = Math.min(GW - 1, Math.max(0, jx + 9));
        const cy = Math.min(GH - 1, Math.max(0, jy + 18));
        if (landVal[cy * GW + cx] > 0.53 && !isPath[cy * GW + cx] && !(cy >= 80 && cy <= 93 && cx >= 284 && cx <= 404)) {
          queue.push({ sortY: jy + 20, draw: () => drawPlumpConifer(rect, jx, jy, P, (gx + gy) & 1) });
        }
      }
    }
  }

  for (const [px, py] of [[222, 190], [240, 194], [382, 212], [400, 216], [390, 226], [22, 220]]) {
    queue.push({ sortY: py + 20, draw: () => drawPalmTree(rect, px, py, P) });
  }

  // Boulders & mossy stone ruins
  const drawBoulders = (bx, by) => {
    for (const [cx, cy, rx, ry] of [[7, 11, 5.5, 5.5], [14, 12, 6.0, 6.0], [10, 13, 4.5, 4.0]]) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 22; x++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
          if (d <= 1.25 && y <= cy + 2) {
            const col = (d > 0.92 || y === cy + 2) ? P.ink : (x < cx - 1 && y < cy - 1 ? P.mtnHi : (x > cx + 2 ? P.mtnDeep : P.mtn));
            rect(bx + x, by + y, 1, 1, col);
          }
        }
      }
    }
  };
  queue.push({ sortY: 38, draw: () => drawBoulders(192, 22) });
  queue.push({ sortY: 136, draw: () => drawBoulders(152, 120) });

  queue.push({
    sortY: 178,
    draw: () => {
      const rx = 106, ry = 156;
      for (const [px, py, ph] of [[2, 4, 11], [10, 2, 13], [19, 5, 10], [26, 3, 12]]) {
        rect(rx + px, ry + py, 5, ph, P.ink);
        rect(rx + px + 1, ry + py + 1, 3, ph - 2, P.stone);
        rect(rx + px + 1, ry + py + 1, 2, 2, P.stoneHi);
        rect(rx + px + 1, ry + py + ph - 3, 3, 2, P.grassDark);
      }
      rect(rx + 5, ry + 14, 13, 6, P.ink);
      rect(rx + 6, ry + 15, 11, 4, P.stoneDark);
      rect(rx + 6, ry + 15, 11, 2, P.stone);
      rect(rx + 8, ry + 15, 4, 2, P.grassLight);
      rect(rx + 20, ry + 15, 10, 5, P.ink);
      rect(rx + 21, ry + 16, 8, 3, P.stone);
    }
  });

  const buildings = [
    ['inn', 304, 14],
    ['cottage', 262, 26],
    ['market', 346, 28],
    ['lodge', 66, 82],
    ['cottage', 258, 152],
    ['market', 302, 152]
  ];
  for (const [kind, bx, by] of buildings) {
    queue.push({ sortY: by + 28, draw: () => drawTopDownBuilding(rect, bx, by, kind, P) });
  }

  queue.sort((a, b) => a.sortY - b.sortY);
  for (const item of queue) item.draw();

  // Lighthouse on East Islet
  const lx = 432, ly = 86;
  rect(lx + 3, ly + 18, 12, 26, P.ink);
  rect(lx + 4, ly + 19, 10, 24, P.white);
  rect(lx + 11, ly + 19, 3, 24, P.wallShade);
  rect(lx + 4, ly + 24, 10, 5, P.roofRed);
  rect(lx + 4, ly + 34, 10, 5, P.roofRed);
  rect(lx + 2, ly + 15, 14, 4, P.ink);
  rect(lx + 3, ly + 16, 12, 2, P.stoneHi);
  rect(lx + 4, ly + 9, 10, 6, P.ink);
  rect(lx + 5, ly + 10, 8, 4, P.lantern);
  rect(lx + 3, ly + 5, 12, 4, P.ink);
  rect(lx + 4, ly + 6, 10, 2, P.roofRed);
  rect(lx + 8, ly + 2, 2, 3, P.ink);

  // Offshore sea rocks
  for (const [srx, sry] of [[110, 244], [170, 242], [244, 246], [420, 170], [450, 192], [348, 244]]) {
    rect(srx, sry + 8, 14, 2, P.foam);
    rect(srx + 2, sry + 4, 10, 4, P.ink);
    rect(srx + 4, sry + 2, 6, 3, P.ink);
    rect(srx + 3, sry + 5, 8, 3, P.mtnShade);
    rect(srx + 5, sry + 3, 3, 3, P.mtnHi);
  }

  return { tile, GW, GH };
}

// ==============================================================================
// MAIN FULLSCREEN WALLPAPER RENDERER (Called by city.js)
// ==============================================================================
function drawIslandBackdrop(ctx, width, height, ground, now, baseFor, drawSites) {
  const themeName = getIslandTheme();
  const P = ISLAND_PALETTES[themeName];
  if (islandBase.complete && islandBase.naturalWidth) {
    // Keep the supplied map in proportion and extend its ocean to fill wide screens.
    ctx.fillStyle = '#1269bf';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / islandBase.naturalWidth, height / islandBase.naturalHeight);
    const mapWidth = islandBase.naturalWidth * scale;
    const mapHeight = islandBase.naturalHeight * scale;
    const left = (width - mapWidth) / 2;
    const top = (height - mapHeight) / 2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(islandBase, left, top, mapWidth, mapHeight);

    // Gentle ripples extend the sea beyond the edges of the square artwork.
    ctx.fillStyle = 'rgba(89, 182, 233, 0.32)';
    for (let y = 12; y < height; y += 24) {
      for (let x = 8 + (y % 48); x < width; x += 48) {
        if (x >= left - 16 && x <= left + mapWidth) continue;
        const shift = Math.round(Math.sin(now * 0.0015 + x + y) * 3);
        ctx.fillRect(x + shift, y, 12, 2);
      }
    }
    if (typeof drawSites === 'function') {
      for (let layer = 0; layer < 3; layer++) drawSites(layer * 2);
    }
    return;
  }
  if (!islandCache || islandCache.theme !== themeName) {
    islandCache = { theme: themeName, ...buildIslandCache(themeName) };
  }

  const { tile, GW, GH } = islandCache;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, 0, 0, width, height);

  // Scale helper from 480x272 virtual RPG grid to fullscreen canvas
  const sx = width / GW;
  const sy = height / GH;
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x * sx), Math.round(y * sy), Math.max(1, Math.round(w * sx)), Math.max(1, Math.round(h * sy)));
  };

  // 1. Animated waterfall foam bars & ocean wave sparkles
  const wfShift = Math.floor(now * 0.012) % 4;
  for (let wy = 2 + wfShift; wy < 30; wy += 4) {
    const rx = Math.round(166 + 18 * Math.min(1, Math.max(0, (wy - 25) / 65)) + 5 * Math.sin(wy * 0.09));
    rect(rx - 5, wy, 11, 1, P.foam);
  }
  rect(159, 30 + (wfShift % 2), 16, 3, P.foam);

  for (let ry = 14; ry < GH - 10; ry += 22) {
    for (let rx = 14; rx < GW - 24; rx += 42) {
      const wx = rx + ((ry * 7) % 21) + Math.round(Math.sin(now * 0.0015 + ry) * 2);
      if ((wx > 180 && wx < 280 && ry < 140) || (wx > 395 && ry > 170)) {
        rect(wx, ry, 7, 1, P.seaLight);
        rect(wx + 2, ry + 1, 4, 1, P.surf);
      }
    }
  }

  // 2. Sweeping lighthouse beam at night
  if (themeName === 'night') {
    const angle = Math.sin(now * 0.00055) * 0.42;
    const lx = 436;
    const ly = 98;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 240, 153, 0.12)';
    ctx.beginPath();
    ctx.moveTo(lx * sx, ly * sy);
    ctx.lineTo((lx - 96) * sx, (ly - 28 + angle * 55) * sy);
    ctx.lineTo((lx - 96) * sx, (ly + 28 + angle * 55) * sy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Harbor boat cruising between pier and outer islands (3/4 top-down)
  const cruise = (now * 0.000045) % 2;
  const leg = cruise < 1 ? cruise : 2 - cruise;
  const boatX = 320 + leg * 66;
  const boatY = 204 - leg * 36;
  drawTopDownBoat(rect, boatX, boatY, cruise < 1 ? 1 : -1, cruise < 1 ? -0.5 : 0.5, P);

  // 4. Strolling RPG villagers along dirt roads & pier
  const villagers = [
    [336, 72, 0, 34, P.roofRed, 0.00035, 0],
    [338, 118, 0, 32, P.roofBlu, 0.00028, 1.4],
    [186, 142, 64, 0, P.roofOrg, 0.00024, 2.1],
    [300, 196, 0, 22, P.roofGrn, 0.00030, 0.8]
  ];
  for (const [bx, by, dx, dy, shirt, spd, phase] of villagers) {
    const q = 0.5 + 0.5 * Math.sin(now * spd + phase);
    const vx = Math.round(bx + dx * q);
    const vy = Math.round(by + dy * q);
    const step = Math.floor(now * 0.006 + phase) & 1;
    rect(vx, vy, 6, 11, P.ink);
    rect(vx + 1, vy + 1, 4, 2, P.woodDark);
    rect(vx + 1, vy + 3, 4, 2, P.skin);
    rect(vx + 1, vy + 5, 4, 4, shirt);
    rect(vx + 1, vy + 9 + (step ? 0 : 1), 2, 2 - (step ? 0 : 1), P.roofBluDark);
    rect(vx + 3, vy + 9 + (step ? 1 : 0), 2, 2 - (step ? 1 : 0), P.roofBluDark);
  }

  // 5. Grazing deer in western meadow
  const deerWalk = Math.sin(now * 0.00025);
  const dx = Math.round(132 + deerWalk * 12);
  const dy = 124;
  rect(dx + 1, dy + 3, 8, 4, P.ink);
  rect(dx + 2, dy + 4, 6, 2, P.wood);
  rect(dx + (deerWalk >= 0 ? 7 : 0), dy + 1, 4, 3, P.woodHi);
  rect(dx + 2, dy + 7, 1, 3, P.woodDark);
  rect(dx + 4, dy + 7, 1, 3, P.woodDark);
  rect(dx + 7, dy + 7, 1, 3, P.woodDark);
  rect(dx + 9, dy + 7, 1, 3, P.woodDark);

  // 6. Swimming ducks in central lake
  for (let i = 0; i < 2; i++) {
    const ang = now * 0.00045 + i * 3.1;
    const dux = Math.round(242 + Math.cos(ang) * (26 + i * 6));
    const duy = Math.round(112 + Math.sin(ang) * (17 + i * 4));
    rect(dux, duy + 2, 6, 2, P.white);
    rect(dux + (Math.sin(ang) < 0 ? 4 : 0), duy, 2, 2, P.roofGrn);
  }

  // 7. Gliding seagulls over the ocean
  for (let i = 0; i < 4; i++) {
    const gx = Math.round((now * (0.011 + i * 0.002) + i * 120) % (GW + 20) - 10);
    const gy = Math.round([238, 48, 224, 174][i] + Math.sin(now * 0.002 + i) * 4);
    const flap = Math.floor(now * 0.007 + i) & 1;
    rect(gx, gy + (flap ? 0 : 1), 3, 1, P.white);
    rect(gx + 3, gy + 1, 2, 1, P.white);
    rect(gx + 5, gy + (flap ? 0 : 1), 3, 1, P.white);
  }

  // 8. Forest fireflies at night
  if (themeName === 'night') {
    const flies = [[58, 124], [112, 186], [214, 32], [330, 98], [380, 122], [148, 168]];
    for (let i = 0; i < flies.length; i++) {
      const [fx, fy] = flies[i];
      if (Math.sin(now * 0.003 + i * 1.9) > -0.2) {
        rect(fx + Math.round(Math.sin(now * 0.001 + i) * 3), fy + Math.round(Math.cos(now * 0.0013 + i) * 2), 2, 2, P.lantern);
      }
    }
  }

  // Render any active construction sites from city.js
  if (typeof drawSites === 'function') {
    for (let layer = 0; layer < 3; layer++) drawSites(layer * 2);
  }
}

// ==============================================================================
// TRUE SIDE-VIEW WINDOW-TOP STRIP (Lighthouse on one side, trees/shrubs/1-2
// houses on the other, and a side-view boat cruising back and forth!)
// ==============================================================================
function drawSideViewBoat(rect, x, y, dir, P) {
  const bx = Math.round(x);
  const by = Math.round(y);
  const fx = (dx, w) => dir >= 0 ? bx + dx : bx + 29 - dx - w;
  // Mast & red pennant flag
  rect(fx(11, 2), by, 2, 11, P.ink);
  rect(fx(12, 1), by, 1, 11, P.woodDark);
  rect(fx(6, 6), by + 1, 6, 2, P.roofRed);
  // Staysail
  rect(fx(13, 2), by + 2, 2, 6, P.sail);
  rect(fx(15, 2), by + 4, 2, 4, P.sailShade);
  // Wheelhouse cabin
  rect(fx(10, 12), by + 6, 12, 5, P.ink);
  rect(fx(11, 10), by + 7, 10, 4, P.white);
  rect(fx(11, 10), by + 6, 10, 1, P.roofBlu);
  rect(fx(15, 4), by + 8, 4, 2, P.winLit);
  // Profile hull & waterline wake
  rect(fx(2, 27), by + 11, 27, 5, P.ink);
  rect(fx(3, 25), by + 12, 25, 2, P.boatHull);
  rect(fx(4, 22), by + 14, 22, 2, P.boatTrim);
  rect(bx, by + 16, 29, 1, P.foam);
}

function drawSideViewHouse(rect, cx, cy, rMain, rHi, rDark, P) {
  for (let row = 0; row < 9; row++) {
    const ins = Math.max(0, 4 - Math.floor(row / 2));
    rect(cx + 1 + ins, cy + row, 26 - ins * 2, 1, P.ink);
    rect(cx + 2 + ins, cy + row, 24 - ins * 2, 1, row < 2 ? rHi : (row >= 7 ? rDark : rMain));
  }
  rect(cx + 3, cy + 9, 22, 14, P.ink);
  rect(cx + 4, cy + 9, 20, 13, P.wall);
  rect(cx + 20, cy + 9, 4, 13, P.wallShade);
  rect(cx + 7, cy + 14, 4, 8, P.door);
  rect(cx + 14, cy + 13, 7, 5, P.ink);
  rect(cx + 15, cy + 14, 5, 3, P.winLit);
}

function drawIslandWindowTops(rect, windowList, width, height, taskbar, time) {
  const P = ISLAND_PALETTES[getIslandTheme()];
  for (let i = 0; i < windowList.length; i++) {
    const w = windowList[i];
    const [left, y, right] = w.b;
    if (w.max || y < 34 || y > height - 12) continue;

    // Find clear horizontal spans along the window top edge
    let spans = [[Math.max(4, left + 4), Math.min(width - 4, right - 4)]];
    for (let j = 0; j < i; j++) {
      const [l, t, r, b] = windowList[j].b;
      if (t >= y || b <= y - 42) continue;
      spans = spans.flatMap(([a, z]) => (r <= a || l >= z) ? [[a, z]] : [[a, l - 2], [r + 2, z]]);
    }
    if (!spans.length) continue;
    const [a, z] = spans.sort((u, v) => (v[1] - v[0]) - (u[1] - u[0]))[0];
    const spanW = z - a;
    if (spanW < 120) continue;

    // 1. Left side: Rocky outcrop + True Side-View Lighthouse (width ~ 56px)
    const lhX = a + 4;
    rect(lhX, y - 5, 50, 5, P.cliff);
    rect(lhX + 4, y - 7, 42, 3, P.cliffHi);
    rect(lhX + 8, y - 8, 34, 2, P.grass);
    rect(lhX - 3, y - 2, 4, 2, P.foam);
    rect(lhX + 49, y - 2, 4, 2, P.foam);

    const tx = lhX + 16;
    rect(tx, y - 15, 18, 7, P.ink);
    rect(tx + 1, y - 14, 16, 6, P.stone);
    rect(tx + 13, y - 14, 4, 6, P.stoneDark);
    rect(tx + 7, y - 12, 4, 4, P.door);
    rect(tx + 1, y - 20, 16, 5, P.ink);
    rect(tx + 2, y - 20, 14, 5, P.white);
    rect(tx + 12, y - 20, 4, 5, P.wallShade);
    rect(tx + 1, y - 25, 16, 5, P.ink);
    rect(tx + 2, y - 25, 14, 5, P.roofRed);
    rect(tx + 12, y - 25, 4, 5, P.roofRedDark);
    rect(tx + 2, y - 30, 14, 5, P.ink);
    rect(tx + 3, y - 30, 12, 5, P.white);
    rect(tx + 11, y - 30, 4, 5, P.wallShade);
    rect(tx + 2, y - 35, 14, 5, P.ink);
    rect(tx + 3, y - 35, 12, 5, P.roofRed);
    rect(tx + 11, y - 35, 4, 5, P.roofRedDark);
    rect(tx, y - 37, 20, 2, P.ink);
    rect(tx + 3, y - 41, 14, 4, P.lantern);
    rect(tx + 2, y - 43, 16, 2, P.roofRed);
    rect(tx + 8, y - 45, 2, 2, P.ink);

    // 2. Right side: Grassy shore with trees, flowering shrubs & 1-2 side-view houses
    const shoreW = spanW >= 240 ? Math.min(185, Math.floor(spanW * 0.48)) : Math.min(108, Math.floor(spanW * 0.44));
    const shoreX = z - shoreW - 2;
    rect(shoreX, y - 4, shoreW, 4, P.grass);
    rect(shoreX, y - 4, shoreW, 1, P.grassLight);

    drawPlumpConifer(rect, shoreX + 2, y - 24, P, 0);
    drawSideViewHouse(rect, shoreX + 22, y - 26, P.roofRed, P.roofRedHi, P.roofRedDark, P);

    // Flowering shrub
    const shX = shoreX + 52;
    rect(shX, y - 10, 14, 6, P.treeEdge);
    rect(shX + 1, y - 9, 12, 4, P.pineMid);
    rect(shX + 3, y - 9, 8, 2, P.pineLight);
    rect(shX + 4, y - 8, 1, 1, P.flRed);
    rect(shX + 9, y - 7, 1, 1, P.flYel);

    if (spanW >= 240) {
      drawSideViewHouse(rect, shoreX + 68, y - 26, P.roofBlu, P.roofBluHi, P.roofBluDark, P);
      drawPlumpConifer(rect, shoreX + 98, y - 24, P, 1);
      drawPlumpConifer(rect, shoreX + 114, y - 25, P, 0);
      if (shoreW >= 165) drawPalmTree(rect, shoreX + 136, y - 25, P);
    } else {
      drawPlumpConifer(rect, shoreX + 68, y - 24, P, 1);
      if (shoreW >= 96) drawPlumpConifer(rect, shoreX + 84, y - 25, P, 0);
    }

    // 3. Center water channel & side-view boat cruising back and forth!
    const waterStart = lhX + 52;
    const waterEnd = shoreX - 2;
    if (waterEnd > waterStart + 34) {
      rect(waterStart, y - 4, waterEnd - waterStart, 4, P.seaMid);
      rect(waterStart, y - 4, waterEnd - waterStart, 1, P.seaLight);
      for (let wx = waterStart + 6; wx < waterEnd - 10; wx += 22) {
        rect(wx, y - 2, 8, 1, P.foam);
      }
      const travelSpan = waterEnd - waterStart - 31;
      const cycle = ((time * 0.045) + i * 0.7) % 2;
      const dir = cycle < 1 ? 1 : -1;
      const q = cycle < 1 ? cycle : 2 - cycle;
      const boatX = waterStart + 1 + travelSpan * q;
      drawSideViewBoat(rect, boatX, y - 19, dir, P);
    }
  }
}

// ==============================================================================
// COMPATIBILITY ALIASES FOR city.js DROP-IN INTEGRATION
// ==============================================================================
const drawSlateBackdrop = drawIslandBackdrop;
const drawSlateConstruction = drawIslandConstruction;
const slateAirportTraffic = drawIslandWindowTops;

function drawSlateCrane(rect, x, floor, size, progress, time) {
  const P = ISLAND_PALETTES[getIslandTheme()];
  const mast = x + size * 0.12;
  const top = floor - size * 0.95;
  const reach = size * (0.32 + 0.36 * (0.5 + 0.5 * Math.sin(time * 0.00045 + x)));
  rect(mast, top, 4, floor - top, P.wood);
  rect(mast + 3, top, 1, floor - top, P.woodDark);
  rect(mast - 10, top, Math.ceil(size * 0.75), 3, P.woodHi);
  const hookX = mast + reach;
  const cable = Math.max(12, (floor - top) * 0.42);
  rect(hookX, top + 3, 1, cable, P.stoneHi);
  rect(hookX - 6, top + 3 + cable, 13, 3, P.wood);
}

function drawSlateShuttle(rect, x, y, now, dir) {
  const P = ISLAND_PALETTES[getIslandTheme()];
  // Gliding coastal pelican / gull delivering supplies
  const flap = Math.floor(now * 0.01) & 1;
  rect(x - 6, y - 6 + (flap ? -2 : 0), 5, 2, P.white);
  rect(x - 2, y - 5, 6, 3, P.white);
  rect(x + 2, y - 6 + (flap ? -2 : 0), 5, 2, P.white);
  rect(x + (dir >= 0 ? 4 : -5), y - 4, 3, 1, P.roofOrg);
}

function drawSlateTruck(rect, x, y, direction, working, time) {
  const P = ISLAND_PALETTES[getIslandTheme()];
  // Wooden supply cart with spoked wheels
  const part = (dx, dy, w, h, col) => rect(x + (direction > 0 ? dx : -dx - w), y + dy, w, h, col);
  part(-12, -8, 22, 5, P.wood);
  part(-10, -11, 14, 3, P.woodHi);
  part(-9, -3, 4, 3, P.woodDark);
  part(5, -3, 4, 3, P.woodDark);
  if (working && Math.floor(time / 250) % 2 === 0) part(6, -10, 2, 2, P.lantern);
}
