'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let colors = [],rectangles = [];
const pen = { fillStyle: '', fillRect(x,y,w,h) { colors.push(this.fillStyle);rectangles.push({x,y,w,h,color:this.fillStyle}); } };
const canvas = { getContext: () => pen };
const context = {
  document: { getElementById: () => canvas, body: { classList: { add() {} } } },
  window: {}, location: { search: '' }, URLSearchParams, requestAnimationFrame() {}, Math, Date
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../prototype/packs/highway/highway.js'), 'utf8'), context);
const spec = index => vm.runInContext(`vehicleSpec(${index})`, context);
const samples = Array.from({ length: 100 }, (_, i) => spec(i));
const emergency = samples.filter(item => item.emergency);
assert.strictEqual(emergency.length, 10);
assert(emergency.some(item => item.kind === 'police') && emergency.some(item => item.kind === 'fire'));
assert(['car', 'truck', 'bus'].every(kind => samples.some(item => item.kind === kind)));
assert(Math.min(...emergency.map(item => item.velocity)) > Math.max(...samples.filter(item => !item.emergency).map(item => item.velocity)));
assert(Math.max(...samples.filter(item => !item.emergency).map(item => item.velocity)) < 19, 'normal road traffic uses the slower speed');
colors = [];vm.runInContext('drawVehicle(100, 100, 1, vehicleSpec(9), 0)', context);const first = colors.slice();
colors = [];vm.runInContext('drawVehicle(100, 100, 1, vehicleSpec(9), .2)', context);const second = colors.slice();
assert(first.includes('#ff574d') && first.includes('#80c9f1') && first.join() !== second.join(), 'emergency lights flash');
function lightOffsets(index,dir,x){
  rectangles=[];context.vehicleX=x;context.vehicleDir=dir;context.vehicleIndex=index;
  vm.runInContext('drawVehicle(vehicleX, 100, vehicleDir, vehicleSpec(vehicleIndex), 0)',context);
  const body=rectangles.find(rect=>rect.color==='#293844');
  const front=rectangles.find(rect=>rect.color==='#fff0b0');
  const rear=rectangles.find(rect=>rect.color==='#e77b67');
  return [front.x-body.x,rear.x-body.x];
}
for(const index of [0,2,4,9,19])for(const direction of [-1,1]){
  const reference=lightOffsets(index,direction,100.1);
  for(const x of [100.49,100.51,100.9,101.2])assert.deepStrictEqual(lightOffsets(index,direction,x),reference,'headlights and tail lights stay fixed to the vehicle');
}
assert(vm.runInContext('typeof drawPlane === "function" && typeof drawHelicopter === "function"', context));
console.log('Highway traffic, aircraft and emergency-light tests passed.');
