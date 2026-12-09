'use strict';

// Export the original Slate Skyline artwork for its native window overlay.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const sandbox = { window: { matchMedia: () => ({ matches: false }) } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'prototype/packs/skyline/skyline.js'), 'utf8'), sandbox);
const data = { buildings: sandbox.window.SLATE_ART, helicopters: {} };
for (const [theme, dark] of [['day', false], ['night', true]]) {
  sandbox.window.matchMedia = () => ({ matches: dark });
  for (const [direction, dir] of [['east', 1], ['west', -1]]) {
    const parts = [];
    sandbox.capture = (x, y, w, h, color) => parts.push([x, y, w, h, color]);
    sandbox.direction = dir;
    vm.runInContext('drawSlateShuttle(capture, 24, 22, 0, direction)', sandbox);
    data.helicopters[theme + '/' + direction] = parts;
  }
}
fs.writeFileSync(path.join(root, 'prototype/packs/skyline/window-art.json'), JSON.stringify(data));
