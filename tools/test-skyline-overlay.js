'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../prototype/packs/skyline_v2/skyline.js'), 'utf8'), context);

// Cover the center of a back-window element, then reverse focus. The visible
// pieces must follow the front-to-back order without losing uncovered parts.
function clipped(foreground) {
  const pieces = [];
  context.collect = (x, y, w, h) => pieces.push({ x, y, w, h });
  context.foreground = foreground;
  vm.runInContext('slateClippedOverlay(collect, foreground)(10, 10, 100, 100, "#123456")', context);
  return pieces;
}
const front = { id: 'front', b: [40, 30, 80, 90] };
const behind = clipped([front]);
assert(behind.length > 0);
assert(behind.every(p => p.x + p.w <= 40 || p.x >= 80 || p.y + p.h <= 30 || p.y >= 90));
assert.strictEqual(behind.reduce((sum, p) => sum + p.w * p.h, 0), 10000 - 40 * 60);
assert.deepStrictEqual(clipped([]), [{ x: 10, y: 10, w: 100, h: 100 }]);
assert.deepStrictEqual(clipped([{ b: [0, 0, 200, 200] }]), []);

// Exercise the real airport draw path with two overlapping windows. After
// focus changes, the previous back window's overlay must be clipped as well.
vm.runInContext(`{
  const original = slateClippedOverlay;
  slateClippedOverlay = (rect, foreground) => original((...args) => {
    clipDepth = foreground.length;
    rect(...args);
  }, foreground);
}`, context);
function drawWindows(windows) {
  const pieces = [];
  context.windowsForTest = windows;
  context.collect = (x, y, w, h) => pieces.push({ x, y, w, h, depth: context.clipDepth });
  vm.runInContext('slateAirportTraffic(()=>{}, windowsForTest, 1200, 800, 760, 0, ()=>true, undefined, 0, collect)', context);
  return pieces;
}
const a = { id: 'a', b: [0, 80, 900, 700] };
const b = { id: 'b', b: [200, 300, 800, 600] };
for (const order of [[a, b], [b, a]]) {
  const [l, t, r, bottom] = order[0].b;
  const pieces = drawWindows(order);
  assert(pieces.length > 0);
  const backPieces = pieces.filter(p => p.depth > 0);
  assert(backPieces.length > 0);
  assert(backPieces.every(p => p.x + p.w <= l || p.x >= r || p.y + p.h <= t || p.y >= bottom),
    'a back-window airport was drawn over the focused window');
}
const c = { id: 'c', b: [950, 120, 1150, 620] };
context.windowsForTest = [a, b, c];
vm.runInContext('slateAirportTraffic(()=>{}, windowsForTest, 1200, 800, 760, 1, ()=>true, undefined, 0, ()=>{})', context);
assert.deepStrictEqual(Array.from(vm.runInContext('slateRooftopLife.keys()', context)).sort(), ['a', 'b']);
console.log('Skyline overlay clipping and focus-order tests passed.');
