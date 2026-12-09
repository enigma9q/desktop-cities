'use strict';

// Render the pack's existing pixel-art helpers into native-overlay sprite data.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const sandbox = { window: {}, Image: class {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'prototype/packs/green_island/green_island.js'), 'utf8'), sandbox);
const data = vm.runInContext(`(()=>{
  const result={};
  for(const name of ['day','night']){
    const P=ISLAND_PALETTES[name],sprites={};
    function capture(name,draw){const pixels=[];draw((x,y,w,h,color)=>pixels.push([x,y,w,h,color]));sprites[name]=pixels;}
    capture('tree0',rect=>drawPlumpConifer(rect,0,0,P,0));
    capture('tree1',rect=>drawPlumpConifer(rect,0,0,P,1));
    capture('palm',rect=>drawPalmTree(rect,0,0,P));
    capture('houseRed',rect=>drawSideViewHouse(rect,0,0,P.roofRed,P.roofRedHi,P.roofRedDark,P));
    capture('houseBlue',rect=>drawSideViewHouse(rect,0,0,P.roofBlu,P.roofBluHi,P.roofBluDark,P));
    capture('boatEast',rect=>drawSideViewBoat(rect,0,0,1,P));
    capture('boatWest',rect=>drawSideViewBoat(rect,0,0,-1,P));
    result[name]={palette:P,sprites};
  }
  return result;
})()`, sandbox);
fs.writeFileSync(path.join(root, 'prototype/packs/green_island/window-art.json'), JSON.stringify(data));
