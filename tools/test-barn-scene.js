'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const colors = new Set();
const pen = { fillStyle: '', fillRect() { colors.add(this.fillStyle); } };
const canvas = { getContext: () => pen };
const context = {
  document: { getElementById: () => canvas, body: { classList: { add() {} } } },
  window: {}, location: { search: '' }, URLSearchParams,
  matchMedia: () => ({ matches: false }), requestAnimationFrame() {}, Math, Date
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../prototype/packs/barn/barn.js'), 'utf8'), context);
const state = (animal, time) => vm.runInContext(`animalState(${JSON.stringify(animal)}, ${time})`, context);

assert(state('cow', 0).walking && !state('cow', 0).eating);
assert(state('cow', 20).eating && !state('cow', 20).walking);
assert(state('cow', 41).walking && state('cow', 41).x > state('cow', 40).x);
assert(state('pig', 27).eating && state('pig', 27).dir === -1);
assert(state('pig', 48).walking && state('pig', 48).x < state('pig', 47).x);
assert(state('goat', 20).walking && !state('goat', 20).eating);
assert(colors.has('#f1e4ce') && colors.has('#e5a5a0') && colors.has('#e5dfce'), 'cow, pig and goat render');
vm.runInContext("elapsed=20;playClick(118/480,220/270)",context);
assert.strictEqual(vm.runInContext('animalReactions.cow',context),20,'clicking the cow causes a reaction');
vm.runInContext("paused=true;elapsed=21;playClick(118/480,220/270)",context);
assert.strictEqual(vm.runInContext('animalReactions.cow',context),20,'paused animals do not react');
console.log('Barn animal movement and feeding tests passed.');
