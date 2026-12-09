'use strict';

const SLATE_THEMES = {
  day: {
    sky: ['#d9dfe6', '#d1d8e3', '#c5cfdf'],
    rearRoad: '#737d90',
    body: ['#a6b3c9', '#7484a3', '#48536e'],
    bodyLight: ['#b0bcd1', '#7e8ead', '#525e7a'],
    shade: ['#96a5bf', '#63738f', '#383f58'],
    deep: ['#8a99b3', '#566580', '#2f364c'],
    trim: ['#b9c4d6', '#8a98b3', '#616d87'],
    lit: ['#dfe4eb', '#d5dbe6', '#aeb9ce'],
    litWarm: ['#e2e1d8', '#d7d6cb', '#c4c2b6'],
    glass: ['#b1bdd1', '#8190ad', '#586480'],
    roadBase: ['#777f92', '#606b82', '#424b61'],
    roadWear: ['#70788a', '#59647a', '#3c4459'],
    roadCurb: '#929bab',
    roadRail: '#7d889c',
    roadLine: '#b9b8b2',
    pillar: '#5c697d',
    pillarLight: '#69768a',
    pillarShade: '#4e5a6e',
    deck: '#48566c',
    deckLight: '#5c6a80',
    deckShadow: '#3b4659',
    truss: '#445066',
    lampPole: '#556178',
    lampGlow: '#e8e0c5',
    clouds: ['#b7c0d0', '#d1d8e2', '#eaedea', '#f5f6f2'],
    beacon: '#b85c5c',
    amber: '#bfa26b',
    approach: '#8eb3ab',
    headlight: '#ded7be',
    taillight: '#9e6262',
    sp: {
      foundation: '#343c4f',
      shadow: '#3e475e',
      wall: '#55617a',
      wallLight: '#697691',
      slateMid: '#7c8aa6',
      glass: '#7e8da8',
      glassLight: '#9cabbf',
      glassDark: '#4e5b73',
      lit: '#d9d6c5',
      trim: '#a9b3c4',
      sand: '#9e937d',
      sandDark: '#786f5e',
      cargo: '#bec6d4',
      cargoShade: '#919bad',
      white: '#e2e6ed',
      tire: '#2c3342',
      hub: '#737d90',
      asphalt: '#485266',
      asphaltDark: '#3a4254',
      // Muted road vehicle coats
      vSlate: '#7c889e',
      vSlateDark: '#626d82',
      vMist: '#9ea8b8',
      vMistDark: '#808a9c',
      vTaupe: '#9e9588',
      vTaupeDark: '#80786c',
      vCargo: '#adb5c2',
      vCargoTop: '#bfc6d1',
      vCargoShade: '#8c95a6',
      vBus: '#6e7a91',
      vBusTop: '#8793a8',
      vBusStripe: '#9c927d',
      vGlass: '#58647a',
      vGlassHi: '#7c8aa3',
      vWinLit: '#c9c6b7',
      vChassis: '#384052'
    }
  },
  night: {
    sky: ['#1d2330', '#232a3a', '#2b3447'],
    rearRoad: '#252c3b',
    body: ['#3a4459', '#2e374a', '#222938'],
    bodyLight: ['#424d63', '#364054', '#2a3245'],
    shade: ['#313a4d', '#262e3f', '#1b212e'],
    deep: ['#283040', '#1e2533', '#151a24'],
    trim: ['#4b5770', '#3e4961', '#343e52'],
    lit: ['#9fa396', '#b8b59e', '#ccc6a8'],
    litWarm: ['#ada992', '#c2bc9d', '#d4cca8'],
    glass: ['#445069', '#374259', '#2b3447'],
    roadBase: ['#2b3242', '#232938', '#1a1f2b'],
    roadWear: ['#262d3b', '#1f2533', '#161b26'],
    roadCurb: '#3d4659',
    roadRail: '#4a556b',
    roadLine: '#5c6475',
    pillar: '#262d3d',
    pillarLight: '#30384a',
    pillarShade: '#1d2330',
    deck: '#1c222e',
    deckLight: '#293142',
    deckShadow: '#141924',
    truss: '#191f2b',
    lampPole: '#384154',
    lampGlow: '#e6d59e',
    clouds: ['#283042', '#313b50', '#3b465e', '#45516b'],
    beacon: '#c45656',
    amber: '#b89454',
    approach: '#6e998f',
    headlight: '#cfc599',
    taillight: '#9c4c4c',
    sp: {
      foundation: '#181d29',
      shadow: '#202636',
      wall: '#2f384d',
      wallLight: '#3d4861',
      slateMid: '#4b5873',
      glass: '#495875',
      glassLight: '#627494',
      glassDark: '#2c364d',
      lit: '#c9c3a5',
      trim: '#6e7a91',
      sand: '#877d69',
      sandDark: '#5e5749',
      cargo: '#7b8496',
      cargoShade: '#586173',
      white: '#9ba4b5',
      tire: '#141821',
      hub: '#4d5669',
      asphalt: '#252c3b',
      asphaltDark: '#1a202c',
      vSlate: '#3b4459',
      vSlateDark: '#2c3345',
      vMist: '#4a5469',
      vMistDark: '#384052',
      vTaupe: '#4f4c49',
      vTaupeDark: '#3b3937',
      vCargo: '#535d70',
      vCargoTop: '#626d82',
      vCargoShade: '#3e4657',
      vBus: '#364054',
      vBusTop: '#465169',
      vBusStripe: '#736b5c',
      vGlass: '#232a38',
      vGlassHi: '#39455c',
      vWinLit: '#9e9982',
      vChassis: '#1b202b'
    }
  }
};

window.SLATE_ART = [{"id":"switchyard","name":"Switchyard offices","steps":[[[17,61,30,2,"deep"],[18,57,28,4,"shade"],[18,57,2,4,"body"],[43,57,3,4,"deep"],[30,58,4,3,"lit"],[18,56,28,1,"trim"]],[[18,45,28,11,"body"],[18,45,2,11,"light"],[43,45,3,11,"shade"],[23,45,1,11,"light"],[28,45,1,11,"light"],[33,45,1,11,"light"],[38,45,1,11,"light"],[21,54,1,1,"lit"],[24,54,1,1,"litWarm"],[27,54,1,1,"glass"],[30,54,1,1,"shade"],[33,54,1,1,"litWarm"],[36,54,1,1,"lit"],[24,51,1,1,"lit"],[27,51,1,1,"shade"],[30,51,1,1,"shade"],[33,51,1,1,"glass"],[36,51,1,1,"litWarm"],[39,51,1,1,"glass"],[21,48,1,1,"glass"],[24,48,1,1,"glass"],[39,48,1,1,"shade"]],[[18,33,28,12,"body"],[18,33,2,12,"light"],[43,33,3,12,"shade"],[23,33,1,12,"light"],[28,33,1,12,"light"],[33,33,1,12,"light"],[38,33,1,12,"light"],[21,43,1,1,"shade"],[30,43,1,1,"glass"],[36,43,1,1,"glass"],[39,43,1,1,"glass"],[21,40,1,1,"glass"],[24,40,1,1,"lit"],[30,40,1,1,"shade"],[33,40,1,1,"lit"],[36,40,1,1,"shade"],[30,37,1,1,"shade"],[39,37,1,1,"shade"],[21,34,1,1,"litWarm"],[27,34,1,1,"lit"],[33,34,1,1,"shade"],[36,34,1,1,"litWarm"]],[[18,22,28,11,"body"],[18,22,2,11,"light"],[43,22,3,11,"shade"],[23,22,1,11,"light"],[28,22,1,11,"light"],[33,22,1,11,"light"],[38,22,1,11,"light"],[24,31,1,1,"lit"],[30,31,1,1,"glass"],[39,31,1,1,"glass"],[21,28,1,1,"litWarm"],[24,28,1,1,"glass"],[27,28,1,1,"glass"],[30,28,1,1,"lit"],[21,25,1,1,"glass"],[24,25,1,1,"lit"],[33,25,1,1,"shade"],[36,25,1,1,"shade"],[39,25,1,1,"glass"]],[[18,10,28,12,"body"],[18,10,2,12,"light"],[43,10,3,12,"shade"],[23,10,1,12,"light"],[28,10,1,12,"light"],[33,10,1,12,"light"],[38,10,1,12,"light"],[24,20,1,1,"lit"],[30,20,1,1,"litWarm"],[33,20,1,1,"glass"],[36,20,1,1,"shade"],[39,20,1,1,"glass"],[21,17,1,1,"glass"],[24,17,1,1,"glass"],[27,17,1,1,"shade"],[30,17,1,1,"shade"],[33,17,1,1,"glass"],[36,17,1,1,"shade"],[39,17,1,1,"glass"],[21,14,1,1,"glass"],[24,14,1,1,"lit"],[27,14,1,1,"shade"],[30,14,1,1,"shade"],[33,14,1,1,"shade"],[36,14,1,1,"lit"],[39,14,1,1,"litWarm"],[21,11,1,1,"lit"],[27,11,1,1,"glass"],[30,11,1,1,"shade"],[33,11,1,1,"glass"],[36,11,1,1,"lit"],[39,11,1,1,"lit"]],[[17,10,30,1,"trim"],[21,7,10,3,"shade"],[21,7,2,3,"body"],[37,8,5,2,"body"],[39,5,1,3,"trim"]]]},{"id":"cascade","name":"Cascade tower","steps":[[[18,61,28,2,"deep"],[19,57,26,4,"shade"],[19,57,2,4,"body"],[42,57,3,4,"deep"],[30,58,4,3,"lit"],[19,56,26,1,"trim"]],[[19,44,26,12,"body"],[19,44,2,12,"light"],[42,44,3,12,"shade"],[22,54,1,2,"glass"],[25,54,1,2,"glass"],[28,54,1,2,"shade"],[31,54,1,2,"glass"],[37,54,1,2,"glass"],[40,54,1,2,"shade"],[37,51,1,2,"lit"],[40,51,1,2,"shade"],[25,48,1,2,"glass"],[31,48,1,2,"litWarm"],[34,48,1,2,"glass"],[37,48,1,2,"shade"],[40,48,1,2,"lit"],[22,45,1,2,"shade"],[25,45,1,2,"glass"],[28,45,1,2,"glass"],[31,45,1,2,"lit"],[37,45,1,2,"litWarm"],[40,45,1,2,"glass"]],[[19,32,26,12,"body"],[19,32,2,12,"light"],[42,32,3,12,"shade"],[22,42,1,2,"litWarm"],[25,42,1,2,"glass"],[31,42,1,2,"shade"],[34,42,1,2,"lit"],[37,42,1,2,"shade"],[22,39,1,2,"lit"],[31,39,1,2,"litWarm"],[37,39,1,2,"glass"],[40,39,1,2,"litWarm"],[22,36,1,2,"lit"],[25,36,1,2,"lit"],[28,36,1,2,"shade"],[34,36,1,2,"shade"],[40,36,1,2,"glass"],[28,33,1,2,"lit"],[34,33,1,2,"lit"],[40,33,1,2,"shade"]],[[20,20,24,12,"body"],[20,20,2,12,"light"],[41,20,3,12,"shade"],[19,31,26,1,"trim"],[29,30,1,2,"lit"],[32,30,1,2,"lit"],[38,30,1,2,"shade"],[23,27,1,2,"glass"],[26,27,1,2,"glass"],[35,27,1,2,"shade"],[38,27,1,2,"shade"],[23,24,1,2,"glass"],[26,24,1,2,"litWarm"],[29,24,1,2,"lit"],[32,24,1,2,"shade"],[38,24,1,2,"shade"],[26,21,1,2,"lit"],[29,21,1,2,"lit"],[32,21,1,2,"lit"],[35,21,1,2,"lit"],[38,21,1,2,"litWarm"]],[[22,8,20,12,"body"],[22,8,2,12,"light"],[39,8,3,12,"shade"],[21,19,22,1,"trim"],[25,18,1,2,"shade"],[28,18,1,2,"glass"],[31,18,1,2,"glass"],[34,18,1,2,"litWarm"],[31,15,1,2,"shade"],[34,15,1,2,"glass"],[37,15,1,2,"shade"],[25,12,1,2,"glass"],[28,12,1,2,"shade"],[31,12,1,2,"lit"],[34,12,1,2,"glass"],[25,9,1,2,"glass"],[28,9,1,2,"glass"],[31,9,1,2,"shade"],[34,9,1,2,"shade"],[37,9,1,2,"litWarm"]],[[21,8,22,1,"trim"],[24,5,16,3,"body"],[24,5,1,3,"light"],[38,5,2,3,"shade"],[27,3,10,2,"trim"],[32,-3,1,6,"trim"]]]},{"id":"junction","name":"Junction apartments","steps":[[[15,61,34,2,"deep"],[16,57,32,4,"shade"],[16,57,2,4,"body"],[45,57,3,4,"deep"],[30,58,4,3,"lit"],[16,56,32,1,"trim"]],[[16,46,32,10,"body"],[16,46,2,10,"light"],[45,46,3,10,"shade"],[19,54,1,1,"glass"],[31,54,1,1,"shade"],[34,54,1,1,"shade"],[40,54,1,1,"glass"],[19,50,1,1,"glass"],[22,50,1,1,"glass"],[25,50,1,1,"lit"],[28,50,1,1,"lit"],[34,50,1,1,"shade"],[37,50,1,1,"shade"],[43,50,1,1,"shade"]],[[16,36,32,10,"body"],[16,36,2,10,"light"],[45,36,3,10,"shade"],[19,44,1,1,"lit"],[22,44,1,1,"shade"],[25,44,1,1,"shade"],[28,44,1,1,"shade"],[31,44,1,1,"shade"],[34,44,1,1,"shade"],[37,44,1,1,"glass"],[40,44,1,1,"glass"],[43,44,1,1,"glass"],[19,40,1,1,"shade"],[25,40,1,1,"litWarm"],[28,40,1,1,"glass"],[31,40,1,1,"shade"],[34,40,1,1,"shade"],[37,40,1,1,"glass"],[43,40,1,1,"glass"]],[[16,26,32,10,"body"],[16,26,2,10,"light"],[45,26,3,10,"shade"],[19,34,1,1,"glass"],[22,34,1,1,"litWarm"],[25,34,1,1,"shade"],[28,34,1,1,"glass"],[34,34,1,1,"lit"],[37,34,1,1,"glass"],[40,34,1,1,"lit"],[19,30,1,1,"lit"],[22,30,1,1,"glass"],[28,30,1,1,"lit"],[31,30,1,1,"glass"],[40,30,1,1,"lit"]],[[16,15,32,11,"body"],[16,15,2,11,"light"],[45,15,3,11,"shade"],[19,24,1,1,"glass"],[25,24,1,1,"shade"],[28,24,1,1,"litWarm"],[31,24,1,1,"lit"],[34,24,1,1,"shade"],[37,24,1,1,"glass"],[40,24,1,1,"shade"],[43,24,1,1,"glass"],[22,20,1,1,"glass"],[25,20,1,1,"litWarm"],[28,20,1,1,"lit"],[43,20,1,1,"shade"],[34,16,1,1,"lit"],[37,16,1,1,"lit"]],[[15,15,34,1,"trim"],[19,12,7,3,"shade"],[39,13,1,2,"deep"],[42,13,1,2,"deep"],[38,10,6,3,"shade"],[38,10,2,3,"body"],[39,9,4,1,"trim"]]]},{"id":"spindle","name":"Spindle tower","steps":[[[21,61,22,2,"deep"],[22,57,20,4,"shade"],[22,57,2,4,"body"],[39,57,3,4,"deep"],[30,58,4,3,"lit"],[22,56,20,1,"trim"]],[[22,44,20,12,"body"],[22,44,2,12,"light"],[39,44,3,12,"shade"],[25,54,1,1,"shade"],[28,54,1,1,"glass"],[31,54,1,1,"litWarm"],[37,54,1,1,"lit"],[25,51,1,1,"glass"],[28,51,1,1,"shade"],[31,51,1,1,"glass"],[34,51,1,1,"glass"],[37,51,1,1,"lit"],[25,48,1,1,"litWarm"],[28,48,1,1,"shade"],[31,48,1,1,"lit"],[34,48,1,1,"glass"],[37,48,1,1,"lit"],[25,45,1,1,"lit"],[31,45,1,1,"litWarm"],[34,45,1,1,"shade"],[37,45,1,1,"litWarm"]],[[22,32,20,12,"body"],[22,32,2,12,"light"],[39,32,3,12,"shade"],[31,42,1,1,"litWarm"],[34,42,1,1,"lit"],[37,42,1,1,"shade"],[25,39,1,1,"shade"],[28,39,1,1,"shade"],[34,39,1,1,"glass"],[37,39,1,1,"litWarm"],[25,36,1,1,"lit"],[28,36,1,1,"lit"],[31,36,1,1,"glass"],[34,36,1,1,"lit"],[37,36,1,1,"glass"],[25,33,1,1,"glass"],[28,33,1,1,"shade"],[31,33,1,1,"lit"],[34,33,1,1,"glass"],[37,33,1,1,"glass"]],[[22,20,20,12,"body"],[22,20,2,12,"light"],[39,20,3,12,"shade"],[24,25,16,3,"deep"],[22,28,20,1,"trim"],[26,26,12,2,"glass"],[25,30,1,1,"shade"],[28,30,1,1,"shade"],[31,30,1,1,"shade"],[34,30,1,1,"shade"],[37,30,1,1,"shade"],[28,21,1,1,"glass"],[31,21,1,1,"glass"],[34,21,1,1,"glass"]],[[22,7,20,13,"body"],[22,7,2,13,"light"],[39,7,3,13,"shade"],[25,18,1,1,"lit"],[25,15,1,1,"shade"],[28,15,1,1,"lit"],[25,12,1,1,"shade"],[28,12,1,1,"shade"],[37,12,1,1,"glass"],[31,9,1,1,"lit"],[34,9,1,1,"glass"],[37,9,1,1,"lit"]],[[22,5,15,2,"body"],[22,3,10,2,"light"],[22,1,5,2,"trim"],[25,-3,1,4,"trim"],[28,-1,1,2,"shade"]]]},{"id":"slateworks","name":"Slateworks twin HQ","steps":[[[15,61,34,2,"deep"],[16,57,32,4,"shade"],[16,57,2,4,"body"],[45,57,3,4,"deep"],[30,58,4,3,"lit"],[16,56,32,1,"trim"]],[[16,44,13,12,"body"],[16,44,1,12,"light"],[27,44,2,12,"shade"],[35,44,13,12,"body"],[35,44,1,12,"light"],[46,44,2,12,"shade"],[18,54,1,1,"shade"],[24,54,1,1,"shade"],[21,51,1,1,"lit"],[18,48,1,1,"lit"],[21,48,1,1,"litWarm"],[24,48,1,1,"lit"],[21,45,1,1,"shade"],[37,54,1,1,"lit"],[40,54,1,1,"litWarm"],[37,51,1,1,"lit"],[43,51,1,1,"shade"],[37,48,1,1,"shade"],[40,48,1,1,"shade"],[43,48,1,1,"shade"],[37,45,1,1,"lit"],[40,45,1,1,"shade"],[43,45,1,1,"shade"]],[[16,32,13,12,"body"],[16,32,1,12,"light"],[27,32,2,12,"shade"],[35,32,13,12,"body"],[35,32,1,12,"light"],[46,32,2,12,"shade"],[18,42,1,1,"lit"],[18,39,1,1,"shade"],[21,39,1,1,"lit"],[18,36,1,1,"litWarm"],[21,36,1,1,"shade"],[24,36,1,1,"shade"],[21,33,1,1,"shade"],[37,42,1,1,"lit"],[40,42,1,1,"shade"],[37,39,1,1,"lit"],[40,39,1,1,"shade"],[43,39,1,1,"lit"],[37,36,1,1,"shade"],[43,36,1,1,"lit"],[37,33,1,1,"shade"],[40,33,1,1,"shade"]],[[16,20,13,12,"body"],[16,20,1,12,"light"],[27,20,2,12,"shade"],[35,20,13,12,"body"],[35,20,1,12,"light"],[46,20,2,12,"shade"],[29,24,6,4,"shade"],[29,24,6,1,"trim"],[30,25,1,2,"lit"],[33,25,1,2,"lit"],[18,30,1,1,"lit"],[21,30,1,1,"shade"],[24,30,1,1,"lit"],[21,27,1,1,"litWarm"],[18,24,1,1,"shade"],[21,24,1,1,"shade"],[24,24,1,1,"shade"],[18,21,1,1,"lit"],[21,21,1,1,"lit"],[24,21,1,1,"shade"],[37,30,1,1,"lit"],[40,30,1,1,"lit"],[43,30,1,1,"shade"],[37,27,1,1,"shade"],[40,27,1,1,"shade"],[37,24,1,1,"lit"],[40,24,1,1,"shade"],[43,24,1,1,"shade"],[37,21,1,1,"shade"],[40,21,1,1,"shade"],[43,21,1,1,"shade"]],[[16,12,13,8,"body"],[16,12,1,8,"light"],[27,12,2,8,"shade"],[35,7,13,13,"body"],[35,7,1,13,"light"],[46,7,2,13,"shade"],[18,18,1,1,"shade"],[24,18,1,1,"lit"],[18,15,1,1,"lit"],[21,15,1,1,"lit"],[24,15,1,1,"litWarm"],[40,15,1,1,"lit"],[37,12,1,1,"shade"],[43,12,1,1,"shade"],[40,9,1,1,"shade"],[43,9,1,1,"shade"]],[[15,12,15,1,"trim"],[18,10,9,2,"shade"],[34,7,15,1,"trim"],[37,5,9,2,"body"],[44,1,1,4,"trim"]]]},{"id":"meridian","name":"Meridian plaza","steps":[[[19,61,26,2,"deep"],[20,57,24,4,"shade"],[20,57,2,4,"body"],[41,57,3,4,"deep"],[30,58,4,3,"lit"],[20,56,24,1,"trim"]],[[20,45,24,11,"body"],[20,45,2,11,"light"],[41,45,3,11,"shade"],[23,54,1,1,"litWarm"],[26,54,1,1,"shade"],[32,54,1,1,"shade"],[38,54,1,1,"shade"],[26,51,1,1,"glass"],[29,51,1,1,"glass"],[32,51,1,1,"lit"],[38,51,1,1,"lit"],[23,48,1,1,"lit"],[26,48,1,1,"glass"],[29,48,1,1,"lit"],[32,48,1,1,"shade"],[35,48,1,1,"litWarm"],[38,48,1,1,"shade"]],[[20,33,24,12,"body"],[20,33,2,12,"light"],[41,33,3,12,"shade"],[26,43,1,1,"shade"],[32,43,1,1,"lit"],[35,43,1,1,"glass"],[38,43,1,1,"glass"],[29,40,1,1,"lit"],[35,40,1,1,"lit"],[23,37,1,1,"shade"],[26,37,1,1,"shade"],[29,37,1,1,"glass"],[35,37,1,1,"glass"],[23,34,1,1,"lit"],[29,34,1,1,"shade"],[32,34,1,1,"lit"],[38,34,1,1,"glass"]],[[20,21,24,12,"body"],[20,21,2,12,"light"],[41,21,3,12,"shade"],[21,27,22,2,"deep"],[20,27,24,1,"trim"],[26,31,1,1,"litWarm"],[29,31,1,1,"lit"],[35,31,1,1,"lit"],[38,31,1,1,"litWarm"],[23,22,1,1,"lit"],[29,22,1,1,"shade"],[32,22,1,1,"lit"],[35,22,1,1,"glass"]],[[20,9,24,12,"body"],[20,9,2,12,"light"],[41,9,3,12,"shade"],[23,19,1,1,"litWarm"],[26,19,1,1,"litWarm"],[29,19,1,1,"glass"],[35,19,1,1,"shade"],[38,19,1,1,"glass"],[23,16,1,1,"glass"],[26,16,1,1,"glass"],[29,16,1,1,"lit"],[32,16,1,1,"shade"],[35,16,1,1,"glass"],[38,16,1,1,"lit"],[26,13,1,1,"litWarm"],[29,13,1,1,"glass"],[35,13,1,1,"lit"],[26,10,1,1,"shade"],[32,10,1,1,"shade"],[38,10,1,1,"shade"]],[[19,9,26,1,"trim"],[24,6,16,3,"body"],[24,6,2,3,"light"],[27,1,1,5,"trim"],[36,3,1,3,"shade"]]]},{"id":"overlook","name":"Overlook spire","steps":[[[20,61,24,2,"deep"],[21,57,22,4,"shade"],[21,57,2,4,"body"],[40,57,3,4,"deep"],[30,58,4,3,"lit"],[21,56,22,1,"trim"]],[[21,45,22,11,"body"],[21,45,2,11,"light"],[40,45,3,11,"shade"],[24,54,1,2,"glass"],[27,54,1,2,"glass"],[33,54,1,2,"glass"],[36,54,1,2,"shade"],[27,51,1,2,"lit"],[30,51,1,2,"glass"],[33,51,1,2,"shade"],[24,48,1,2,"glass"],[27,48,1,2,"litWarm"],[30,48,1,2,"lit"],[33,48,1,2,"glass"],[36,48,1,2,"shade"]],[[21,33,22,12,"body"],[21,33,2,12,"light"],[40,33,3,12,"shade"],[24,43,1,2,"shade"],[27,43,1,2,"glass"],[30,43,1,2,"litWarm"],[36,43,1,2,"lit"],[24,40,1,2,"glass"],[27,40,1,2,"lit"],[33,40,1,2,"glass"],[36,40,1,2,"lit"],[24,37,1,2,"lit"],[30,37,1,2,"lit"],[33,37,1,2,"lit"],[36,37,1,2,"lit"],[24,34,1,2,"glass"],[27,34,1,2,"shade"],[30,34,1,2,"glass"],[33,34,1,2,"shade"],[36,34,1,2,"shade"]],[[21,21,22,12,"body"],[21,21,2,12,"light"],[40,21,3,12,"shade"],[20,32,24,1,"trim"],[24,31,1,2,"shade"],[30,31,1,2,"glass"],[36,31,1,2,"glass"],[24,28,1,2,"glass"],[27,28,1,2,"lit"],[30,28,1,2,"shade"],[33,28,1,2,"glass"],[24,25,1,2,"lit"],[27,25,1,2,"lit"],[33,25,1,2,"glass"],[36,25,1,2,"lit"],[24,22,1,2,"glass"],[27,22,1,2,"litWarm"],[33,22,1,2,"shade"]],[[23,9,18,12,"body"],[23,9,2,12,"light"],[38,9,3,12,"shade"],[22,20,20,1,"trim"],[26,19,1,2,"shade"],[29,19,1,2,"shade"],[35,19,1,2,"litWarm"],[26,16,1,2,"shade"],[29,16,1,2,"shade"],[32,16,1,2,"litWarm"],[35,16,1,2,"glass"],[26,13,1,2,"lit"],[32,13,1,2,"litWarm"],[35,13,1,2,"glass"],[26,10,1,2,"lit"],[35,10,1,2,"glass"]],[[22,9,20,1,"trim"],[25,7,14,2,"glass"],[24,6,16,1,"trim"],[32,0,1,6,"trim"]]]},{"id":"cantilever","name":"Cantilever exchange","steps":[[[17,61,30,2,"deep"],[18,57,28,4,"shade"],[18,57,2,4,"body"],[43,57,3,4,"deep"],[30,58,4,3,"lit"],[18,56,28,1,"trim"]],[[18,45,28,11,"body"],[18,45,2,11,"light"],[43,45,3,11,"shade"],[21,54,1,1,"shade"],[30,54,1,1,"glass"],[33,54,1,1,"shade"],[36,54,1,1,"lit"],[39,54,1,1,"glass"],[21,51,1,1,"shade"],[24,51,1,1,"litWarm"],[27,51,1,1,"glass"],[33,51,1,1,"litWarm"],[39,51,1,1,"glass"],[21,48,1,1,"glass"],[24,48,1,1,"shade"],[27,48,1,1,"lit"],[30,48,1,1,"shade"],[33,48,1,1,"shade"],[39,48,1,1,"glass"]],[[18,34,28,11,"body"],[18,34,2,11,"light"],[43,34,3,11,"shade"],[21,43,1,1,"litWarm"],[30,43,1,1,"glass"],[33,43,1,1,"shade"],[36,43,1,1,"glass"],[39,43,1,1,"shade"],[24,40,1,1,"litWarm"],[30,40,1,1,"glass"],[36,40,1,1,"shade"],[39,40,1,1,"shade"],[24,37,1,1,"shade"],[27,37,1,1,"glass"],[30,37,1,1,"shade"]],[[18,23,28,11,"body"],[18,23,2,11,"light"],[43,23,3,11,"shade"],[45,23,2,11,"shade"],[21,32,1,1,"lit"],[24,32,1,1,"lit"],[27,32,1,1,"shade"],[30,32,1,1,"shade"],[33,32,1,1,"shade"],[21,29,1,1,"litWarm"],[30,29,1,1,"glass"],[33,29,1,1,"lit"],[36,29,1,1,"glass"],[39,29,1,1,"lit"],[21,26,1,1,"glass"],[24,26,1,1,"lit"],[27,26,1,1,"lit"],[30,26,1,1,"glass"],[33,26,1,1,"shade"]],[[18,11,28,12,"body"],[18,11,2,12,"light"],[43,11,3,12,"shade"],[45,11,2,12,"shade"],[21,21,1,1,"lit"],[24,21,1,1,"glass"],[27,21,1,1,"shade"],[30,21,1,1,"lit"],[33,21,1,1,"shade"],[36,21,1,1,"lit"],[24,18,1,1,"litWarm"],[27,18,1,1,"lit"],[30,18,1,1,"glass"],[33,18,1,1,"shade"],[36,18,1,1,"glass"],[39,18,1,1,"lit"],[21,15,1,1,"lit"],[24,15,1,1,"glass"],[27,15,1,1,"shade"],[30,15,1,1,"shade"],[33,15,1,1,"glass"],[39,15,1,1,"glass"],[21,12,1,1,"glass"],[24,12,1,1,"lit"],[27,12,1,1,"shade"],[30,12,1,1,"shade"],[36,12,1,1,"shade"]],[[17,11,31,1,"trim"],[20,8,10,3,"body"],[20,8,2,3,"light"],[40,5,1,6,"trim"]]]}].map(b => ({
  ...b,
  palette: {
    body: SLATE_THEMES.day.body[2],
    light: SLATE_THEMES.day.bodyLight[2],
    shade: SLATE_THEMES.day.shade[2],
    deep: SLATE_THEMES.day.deep[2],
    trim: SLATE_THEMES.day.trim[2],
    lit: SLATE_THEMES.day.lit[2],
    litWarm: SLATE_THEMES.day.litWarm[2],
    glass: SLATE_THEMES.day.glass[2]
  }
}));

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

function drawSlateConstruction(rect, art, x, floor, tile, lane, stage, progress) {
  const theme = SLATE_THEMES[getSlateTheme()];
  const depth = Math.max(0, Math.min(2, Math.round(lane / 2)));
  const palette = {
    body: theme.body[depth],
    light: theme.bodyLight[depth],
    shade: theme.shade[depth],
    deep: theme.deep[depth],
    trim: theme.trim[depth],
    lit: theme.lit[depth],
    litWarm: theme.litWarm[depth],
    glass: theme.glass[depth]
  };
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
        rect(left, upper, right - left, lower - upper, palette[color] || palette.body);
      }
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

      // Open sightlines: wider spacing & deliberate gaps in mid/front layers so distant towers stay visible
      const pitch = [68, 104, 152][layer];
      const skipChance = [0.08, 0.26, 0.36][layer];
      const maxH = [height * 0.65, height * 0.48, height * 0.36][layer];
      const minH = [105, 88, 72][layer];
      const base = baseFor(layer);
      const shW = [5, 7, 9][layer];
      const hlW = [1, 2, 2][layer];

      for (let i = -1; i < Math.ceil(width / pitch) + 1; i++) {
        const seed = 113 + layer * 7901;
        if (slateHash(i, seed + 503) < skipChance) continue;

        const x = i * pitch + Math.floor(slateHash(i, seed) * pitch * 0.22);
        const w = Math.round(pitch * (0.46 + 0.28 * slateHash(i, seed + 91)));
        const h = Math.round(Math.min(maxH, minH + height * (0.14 + 0.24 * slateHash(i, seed + 37))));
        const top = Math.round(Math.max(height * 0.12, base - h));
        const body = T.body[layer];
        const light = T.bodyLight[layer];
        const shade = T.shade[layer];
        const deep = T.deep[layer];
        const trim = T.trim[layer];
        const glass = T.glass[layer];

        // Main tower shaft with subtle left highlight & right shadow
        rect(x, top, w, base - top, body);
        rect(x, top, hlW, base - top, light);
        rect(x + w - shW, top, shW, base - top, shade);

        // Recessed mid-height mechanical floor on tall towers
        const hasMech = h >= 145;
        const mechY = top + Math.round(h * 0.45);
        if (hasMech) {
          rect(x + 1, mechY, w - 2, 4, deep);
          rect(x, mechY, w, 1, trim);
          rect(x, mechY + 4, w, 1, trim);
        }

        // 4 architectural roofline archetypes
        const roofType = Math.floor(slateHash(i, seed + 311) * 4);
        if (roofType === 0) {
          // Brutalist cornice + louvered mechanical penthouse
          rect(x - 1, top, w + 2, 2, trim);
          const pw = Math.round(w * 0.52);
          rect(x + 4, top - 6, pw, 6, body);
          rect(x + 4, top - 6, 2, 6, light);
          rect(x + 4 + pw - 3, top - 6, 3, 6, shade);
          if (pw > 14) {
            rect(x + 7, top - 4, pw - 11, 1, deep);
            rect(x + 7, top - 2, pw - 11, 1, deep);
          }
          if (w > 40) {
            rect(x + w - shW - 9, top - 4, 7, 4, shade);
            rect(x + w - shW - 8, top - 5, 5, 1, trim);
          }
        } else if (roofType === 1) {
          // Stepped Art-Deco setback + spire + aviation beacon
          rect(x - 1, top, w + 2, 2, trim);
          const sw = Math.round(w * 0.62);
          const sx = x + Math.round((w - sw) / 2);
          rect(sx, top - 7, sw, 7, body);
          rect(sx, top - 7, 2, 7, light);
          rect(sx + sw - 4, top - 7, 4, 7, shade);
          rect(sx - 1, top - 7, sw + 2, 1, trim);
          const spireX = Math.round(x + w * 0.5);
          rect(spireX, top - 19, 2, 12, shade);
          beacons[layer].push([spireX, top - 21, i]);
        } else if (roofType === 2) {
          // Modern slanted glass crown + twin antennas
          rect(x + 1, top - 3, Math.round(w * 0.76), 3, body);
          rect(x + 1, top - 6, Math.round(w * 0.48), 3, light);
          rect(x + 1 + Math.round(w * 0.48), top - 3, Math.round(w * 0.28), 3, glass);
          rect(x + 4, top - 12, 1, 6, trim);
          rect(x + 7, top - 10, 1, 4, shade);
        } else {
          // Classic parapet + bulkhead + rooftop water tower
          rect(x - 1, top, w + 2, 2, trim);
          rect(x + 4, top - 5, Math.min(12, Math.round(w * 0.28)), 5, shade);
          if (w > 34) {
            const wx = x + w - shW - 11;
            rect(wx + 1, top - 3, 1, 3, deep);
            rect(wx + 5, top - 3, 1, 3, deep);
            rect(wx, top - 8, 7, 5, shade);
            rect(wx, top - 8, 2, 5, body);
            rect(wx - 1, top - 9, 9, 1, trim);
          }
          if (h > maxH * 0.82) beacons[layer].push([Math.round(x + 6), top - 6, i]);
        }

        const stride = [9, 11, 15][layer];
        const winW = layer === 2 ? 4 : 3;
        const winH = layer === 2 ? 5 : 3;
        for (let y = top + 9; y < base - 7; y += stride) {
          if (hasMech && Math.abs(y - mechY) <= 5) continue;
          for (let j = 0; j < Math.floor((w - shW - 6) / stride); j++) {
            const r = slateHash(i * 101 + y + j * 19, seed + 721);
            if (r < 0.25) continue;
            const wx = x + 5 + j * stride;
            const isLit = r > (themeName === 'night' ? 0.60 : 0.74);
            const col = isLit ? (r > 0.86 ? T.litWarm[layer] : T.lit[layer]) : (r > 0.50 ? glass : shade);
            rect(wx, y, winW, winH, col);
            if (layer === 2) rect(wx, y + winH, winW, 1, deep);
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

    for (const [wx, wy, ww, wh, id] of slateBackdrop.twinkles[layer]) {
      const state = slateHash(id, windowBucket * 97 + layer * 13);
      rect(wx, wy, ww, wh, state > 0.5 ? T.lit[layer] : T.shade[layer]);
    }

    for (const [bx, by, id] of slateBackdrop.beacons[layer]) {
      const pulse = Math.sin(now * 0.0020 + id * 1.7 + layer);
      if (pulse > 0.35) {
        rect(bx, by, 2, 2, T.beacon);
      }
    }

    drawSites(layer * 2);
    drawSlateRoad(rect, width, baseFor(layer), layer, now, T, themeName === 'night');
    drawSlateAir(rect, width, height, now, layer, T);
  }
}

// Helper for mirrored pixel-art sprites with optional uniform scale
function drawSlateSprite(rect, x, y, dir, scale, parts, palette) {
  for (const [dx, dy, w, h, c] of parts) {
    const px = x + (dir >= 0 ? dx : -dx - w) * scale;
    const py = y + dy * scale;
    const pw = Math.max(1, Math.round(w * scale));
    const ph = Math.max(1, Math.round(h * scale));
    rect(px, py, pw, ph, palette[c] || c);
  }
}

function drawSlateRoad(rect, width, y, layer, now, T = SLATE_THEMES[getSlateTheme()], isNight = getSlateTheme() === 'night') {
  const depth = layer + 4;
  const roadY = y + depth + 2;
  const roadH = depth * 2 + 6;
  const deckY = roadY + roadH;

  // Subtle parapet streetlights on Layers 1 & 2
  if (layer >= 1) {
    const lampStep = layer === 1 ? 148 : 196;
    const poleH = layer === 1 ? 10 : 13;
    for (let lx = 44 + layer * 22; lx < width - 20; lx += lampStep) {
      rect(lx, y - poleH, 2, poleH, T.lampPole);
      rect(lx + 1, y - poleH - 1, 5, 1, T.lampPole);
      rect(lx + 4, y - poleH, 3, 1, T.lampGlow);
      if (isNight) {
        rect(lx + 3, y - poleH + 1, 5, 1, '#4c493b');
      }
    }
  }

  // Posted safety parapet along upper curb
  rect(0, y - 1, width, 1, T.roadRail);
  for (let px = 6; px < width; px += 22) {
    rect(px, y - 2, 2, 2, T.roadRail);
  }

  // Curb & asphalt roadway with subtle tire-track wear bands
  rect(0, y, width, depth + 2, T.roadCurb);
  rect(0, roadY, width, roadH, T.roadBase[layer]);
  rect(0, roadY + 2, width, 2, T.roadWear[layer]);
  rect(0, roadY + roadH - 4, width, 2, T.roadWear[layer]);
  for (let x = 12; x < width; x += 32) {
    rect(x, y + depth * 2 + 4, 11, 1, T.roadLine);
  }

  // Elevated viaduct girder, under-deck lattice truss & sculpted piers (Layers 0 & 1)
  if (layer < 2) {
    rect(0, deckY, width, 2, T.deckLight);
    rect(0, deckY + 2, width, 3, T.deck);
    rect(0, deckY + 5, width, 1, T.deckShadow);
    // Subtle steel lattice truss under girder
    const trussY = deckY + 6;
    rect(0, trussY + 2, width, 1, T.truss);
    for (let tx = 4; tx < width; tx += 12) {
      rect(tx, trussY, 1, 2, T.truss);
      rect(tx + 4, trussY + 1, 3, 1, T.truss);
    }
    // Sculpted concrete piers with flared capitals
    for (let x = 35; x < width; x += 126) {
      rect(x - 2, deckY + 5, 13, 3, T.pillar);
      rect(x - 2, deckY + 5, 2, 3, T.pillarLight);
      rect(x + 8, deckY + 5, 3, 3, T.pillarShade);
      rect(x, deckY + 8, 9, 31, T.pillar);
      rect(x, deckY + 8, 2, 31, T.pillarLight);
      rect(x + 6, deckY + 8, 3, 31, T.pillarShade);
      rect(x, deckY + 8, 9, 2, T.deckShadow);
    }
  }

  // Toned-down, slimmer vehicles matching road lane proportions
  const sp = T.sp;
  const count = Math.max(3, Math.ceil(width / 175));
  const scale = 0.85 + layer * 0.12;
  const sedanCoats = [
    [sp.vSlate, sp.vSlateDark],
    [sp.vMist, sp.vMistDark],
    [sp.vTaupe, sp.vTaupeDark]
  ];

  for (let i = 0; i < count; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const kind = (i + layer) % 5; // 0: box truck, 1: city bus, 2-4: sedan
    const speedBase = 0.044 + layer * 0.017 + (dir < 0 ? 0.006 : 0);
    const speed = kind === 0 ? speedBase * 0.82 : speedBase;
    const span = width + 68;
    const travel = (now * speed + (i * 181 + layer * 73)) % span;
    const x = dir > 0 ? travel - 34 : width - travel + 34;
    const wheelY = y + depth + 9 + (dir < 0 ? depth + 2 : 0);
    const [coat, coatDark] = sedanCoats[i % sedanCoats.length];
    const p = { ...sp, body: coat, bodyDark: coatDark, vHead: T.headlight, vTail: T.taillight };

    if (kind === 0) {
      // Muted Box Truck (28x11, centered at x, bottom at wheelY)
      const parts = [
        [-13, -10, 18, 7, 'vCargo'],
        [-13, -10, 18, 1, 'vCargoTop'],
        [-13, -5, 18, 2, 'vCargoShade'],
        [-8, -9, 1, 4, 'vCargoShade'],
        [-2, -9, 1, 4, 'vCargoShade'],
        [-13, -3, 26, 1, 'vChassis'],
        [6, -8, 7, 5, 'vTaupe'],
        [6, -5, 7, 2, 'vTaupeDark'],
        [9, -7, 3, 2, 'vGlassHi'],
        [12, -5, 2, 1, 'vHead'],
        [-14, -4, 1, 1, 'vTail'],
        [-11, -3, 3, 2, 'tire'], [-10, -2, 1, 1, 'hub'],
        [-6, -3, 3, 2, 'tire'], [-5, -2, 1, 1, 'hub'],
        [7, -3, 3, 2, 'tire'], [8, -2, 1, 1, 'hub']
      ];
      drawSlateSprite(rect, x, wheelY, dir, scale, parts, p);
    } else if (kind === 1) {
      // Muted City Bus (26x10)
      const parts = [
        [-11, -9, 22, 1, 'vBusTop'],
        [-12, -8, 24, 6, 'vBus'],
        [-12, -4, 24, 2, 'vChassis'],
        [-12, -5, 24, 1, 'vBusStripe'],
        [-10, -7, 3, 2, 'vGlass'],
        [-6, -7, 3, 2, 'vWinLit'],
        [-2, -7, 3, 2, 'vGlass'],
        [2, -7, 3, 2, 'vWinLit'],
        [7, -7, 4, 2, 'vGlassHi'],
        [11, -4, 2, 1, 'vHead'],
        [-13, -4, 1, 1, 'vTail'],
        [-9, -3, 3, 2, 'tire'], [-8, -2, 1, 1, 'hub'],
        [5, -3, 3, 2, 'tire'], [6, -2, 1, 1, 'hub']
      ];
      drawSlateSprite(rect, x, wheelY, dir, scale, parts, p);
    } else {
      // Muted Sedan (20x9)
      const parts = [
        [-5, -8, 8, 2, 'body'],
        [-4, -8, 3, 2, 'vGlassHi'],
        [0, -8, 3, 2, 'vGlass'],
        [-9, -6, 18, 4, 'body'],
        [-9, -4, 18, 2, 'bodyDark'],
        [8, -5, 2, 1, 'vHead'],
        [-10, -5, 1, 1, 'vTail'],
        [-7, -3, 3, 2, 'tire'], [-6, -2, 1, 1, 'hub'],
        [4, -3, 3, 2, 'tire'], [5, -2, 1, 1, 'hub']
      ];
      drawSlateSprite(rect, x, wheelY, dir, scale, parts, p);
    }
  }
}

function drawSlateAir(rect, width, height, now, layer, T = SLATE_THEMES[getSlateTheme()]) {
  if (layer === 2) return;
  const sp = T.sp;

  // 3 distinct 4-tone layered pixel-art cloud archetypes
  const cloud = (x, y, scale, variant) => {
    const [c0, c1, c2, c3] = T.clouds;
    const shapes = [
      // 0: Wide stratocumulus
      [[2, 11, 46, 3, c0], [0, 12, 50, 2, c0], [5, 8, 40, 4, c1], [3, 10, 44, 2, c1],
       [9, 4, 18, 6, c2], [24, 5, 16, 5, c2], [6, 8, 36, 2, c2],
       [12, 2, 10, 3, c3], [10, 4, 14, 2, c3], [27, 4, 9, 2, c3]],
      // 1: Tall puffy cumulus
      [[3, 12, 34, 3, c0], [0, 13, 40, 2, c0], [4, 9, 32, 4, c1], [2, 11, 36, 2, c1],
       [7, 5, 24, 6, c2], [11, 2, 14, 5, c2], [25, 7, 9, 4, c2],
       [13, 1, 9, 3, c3], [10, 3, 13, 3, c3], [26, 6, 5, 2, c3]],
      // 2: Wispy high-altitude cirrus
      [[0, 6, 48, 2, c0], [8, 8, 28, 1, c0], [4, 4, 38, 3, c1],
       [14, 2, 24, 3, c2], [6, 4, 12, 2, c2], [18, 1, 14, 2, c3]]
    ];
    for (const [dx, dy, w, h, c] of shapes[variant % 3]) {
      rect(x + dx * scale, y + dy * scale, w * scale, h * scale, c);
    }
  };
  for (let i = 0; i < 3; i++) {
    const span = width + 200;
    const x = (now * (0.007 + i * 0.002) + span * (i + 0.5 + layer * 0.27) / 3) % span - 140;
    const variant = (i + layer + 3) % 3;
    cloud(x, height * ([0.15, 0.27, 0.39][i] + (layer + 1) * 0.045), i === 1 ? 1.8 : 1.35, variant);
  }

  // High-altitude airliner (bounces east/west cleanly per skyline_v2 logic & flips heading)
  if (layer === -1) {
    const leg = (now * 0.052 / width + 0.55) % 2;
    const east = leg < 1;
    const x = 24 + (width - 48) * (east ? leg : 2 - leg);
    const y = height * 0.09;
    const p = { ...sp, beacon: T.beacon };
    const airlinerParts = [
      [-17, -6, 3, 1, 'trim'],
      [-17, -5, 1, 4, 'shadow'],
      [-16, -5, 2, 4, 'wallLight'],
      [-14, -4, 1, 3, 'slateMid'],
      [-14, -5, 1, 1, 'sand'],
      [-13, -4, 1, 1, 'sand'],
      [-12, -3, 2, 2, 'sand'],
      [-15, -1, 28, 4, 'cargo'],
      [-13, -2, 23, 1, 'white'],
      [-14, 2, 26, 1, 'cargoShade'],
      [13, 0, 3, 2, 'cargo'],
      [10, -1, 3, 2, 'glassDark'],
      [-9, 0, 16, 1, 'glassDark'],
      [-5, 2, 10, 2, 'wallLight'],
      [-7, 4, 7, 1, 'shadow'],
      [-1, 4, 4, 2, 'foundation'],
      [14, 1, 1, 1, 'beacon']
    ];
    drawSlateSprite(rect, x, y, east ? 1 : -1, 1, airlinerParts, p);
    return;
  }

  // Mid-sky background helicopter (skyline_v2 bouncing leg logic)
  const leg = (now * (0.023 + layer * 0.006) / width + 0.68 - layer * 0.32) % 2;
  const east = leg < 1;
  const x = 22 + (width - 44) * (east ? leg : 2 - leg);
  const y = height * (0.36 + layer * 0.11) + Math.sin(now * 0.001 + layer) * 24;
  const rotor = 8 + Math.round(Math.abs(Math.sin(now * 0.026)) * 12);
  rect(x - rotor / 2, y - 6, rotor, 1, sp.wallLight);
  const bgHeliParts = [
    [0, -6, 1, 3, 'shadow'],
    [-12, -2, 7, 2, 'wall'],
    [-13, -4, 2, 4, 'wallLight'],
    [-13, -5, 1, 1, 'beacon'],
    [-6, -3, 13, 6, 'wall'],
    [-5, -2, 11, 2, 'wallLight'],
    [-5, 1, 11, 1, 'sand'],
    [2, -2, 4, 2, 'glassLight'],
    [-3, -2, 3, 2, 'lit'],
    [-4, 4, 10, 1, 'foundation']
  ];
  drawSlateSprite(rect, x, y, east ? 1 : -1, 1, bgHeliParts, { ...sp, beacon: T.beacon });
}

function drawSlateCrane(rect, x, floor, size, progress, time) {
  const T = SLATE_THEMES[getSlateTheme()];
  const sp = T.sp;
  const mast = x + size * 0.09;
  const top = floor - size * 1.05;
  // Toned-down, calm trolley sweep and gentle hoist cycle
  const reach = size * (0.30 + 0.42 * (0.5 + 0.5 * Math.sin(time * 0.00042 + x)));
  const hoistWave = 0.5 + 0.5 * Math.sin(time * 0.00028 + x * 0.3);
  const maxCable = Math.max(16, (floor - top) * (1 - progress * 0.72));
  const cable = Math.max(12, maxCable * (0.55 + 0.45 * hoistWave));
  const jibLen = Math.ceil(size * 0.86);

  // Lattice mast with left highlight, right shadow & cross-bracing
  rect(mast, top, 5, floor - top, sp.wall);
  rect(mast, top, 1, floor - top, sp.trim);
  rect(mast + 4, top, 1, floor - top, sp.shadow);
  for (let y = top + 6; y < floor - 4; y += 8) {
    rect(mast + 1, y, 3, 1, sp.sand);
    rect(mast + 2, y + 3, 1, 1, sp.foundation);
  }

  // Operator cab
  rect(mast + 5, top + 3, 6, 6, sp.wallLight);
  rect(mast + 7, top + 4, 3, 2, sp.lit);
  rect(mast + 5, top + 8, 6, 1, sp.shadow);

  // Mast apex + slow-pulsing soft aviation beacon
  rect(mast + 1, top - 5, 3, 5, sp.sand);
  if (Math.sin(time * 0.0020 + x) > 0.3) {
    rect(mast + 2, top - 7, 2, 2, T.beacon);
  }

  // Tie-rods from apex to jib
  rect(mast + 4, top - 3, Math.min(16, jibLen * 0.25), 1, sp.trim);
  rect(mast + 18, top - 2, Math.min(20, jibLen * 0.32), 1, sp.trim);
  rect(mast - 13, top - 2, 14, 1, sp.trim);

  // Main horizontal jib (boom)
  rect(mast - 15, top, jibLen, 3, sp.sand);
  rect(mast - 15, top, jibLen, 1, sp.trim);
  rect(mast - 15, top + 2, jibLen, 1, sp.sandDark);
  for (let bx = mast - 11; bx < mast - 15 + jibLen - 4; bx += 6) {
    rect(bx, top + 1, 2, 1, sp.shadow);
  }

  // Concrete counterweight blocks
  rect(mast - 15, top + 3, 9, 6, sp.cargoShade);
  rect(mast - 15, top + 3, 9, 1, sp.trim);
  rect(mast - 12, top + 3, 1, 6, sp.shadow);

  // Trolley, cable, hook, sling & muted steel I-beam payload
  const hookX = mast + reach;
  const hookY = top + 4 + cable;
  rect(hookX - 2, top + 3, 5, 2, sp.shadow);
  rect(hookX, top + 5, 1, cable, sp.trim);
  rect(hookX - 2, hookY, 5, 2, sp.sandDark);
  rect(hookX - 5, hookY + 2, 11, 1, sp.trim);
  rect(hookX - 9, hookY + 3, 19, 3, sp.sand);
  rect(hookX - 9, hookY + 3, 19, 1, sp.lit);
  rect(hookX - 9, hookY + 5, 19, 1, sp.sandDark);
}

function drawSlateShuttle(rect, x, y, now, dir) {
  const T = SLATE_THEMES[getSlateTheme()];
  const sp = T.sp;
  const size = 0.68;
  const p = { ...sp, beacon: T.beacon };

  const rotor = 18 + Math.round(Math.abs(Math.sin(now * 0.027)) * 26);
  rect(x - (rotor * size) / 2, y - 26 * size, Math.max(1, Math.round(rotor * size)), Math.max(1, Math.round(size)), sp.wallLight);
  rect(x - (rotor * size) / 3, y - 27 * size, Math.max(1, Math.round(rotor * size * 0.65)), 1, sp.trim);

  const parts = [
    [-1, -25, 3, 4, 'shadow'],
    [-3, -22, 7, 2, 'wallLight'],
    [-19, -16, 15, 3, 'wall'],
    [-19, -16, 15, 1, 'wallLight'],
    [-21, -21, 4, 9, 'wallLight'],
    [-22, -20, 2, 6, 'sand'],
    [-20, -21, 1, 5, 'trim'],
    [-21, -22, 2, 1, 'beacon'],
    [-7, -20, 23, 10, 'wall'],
    [-5, -21, 17, 2, 'wallLight'],
    [14, -17, 5, 6, 'wall'],
    [16, -15, 4, 3, 'wallLight'],
    [-6, -12, 23, 2, 'shadow'],
    [-6, -14, 24, 2, 'sand'],
    [8, -19, 8, 4, 'glassLight'],
    [10, -18, 4, 2, 'white'],
    [-2, -18, 4, 3, 'lit'],
    [3, -18, 4, 3, 'glass'],
    [-2, -10, 2, 4, 'foundation'],
    [9, -10, 2, 4, 'foundation'],
    [-7, -6, 23, 2, 'foundation'],
    [15, -7, 2, 1, 'foundation']
  ];
  drawSlateSprite(rect, x, y, dir, size, parts, p);
}

// Share one visit schedule across all rooftops (exact skyline_v2 schedule & logic).
const SLATE_AIRPORT_INTERVAL = 40;
const SLATE_APPROACH_SECONDS = 22;
const SLATE_DEPARTURE_SECONDS = 22;
const SLATE_TOUCHDOWN_SECONDS = 4;
const SLATE_PARKED_SECONDS = 4;
let nextAirportVisit = 0, slateVisitCount = 0, slateHelicopterCount = 0;
const slateFlights = [];

function drawSlateAirportPlane(rect, x, y, dir) {
  const T = SLATE_THEMES[getSlateTheme()];
  const p = { ...T.sp, beacon: T.beacon, amber: T.amber };
  const parts = [
    // Swept multi-tone tail fin (v2)
    [-22, -16, 4, 1, 'trim'],
    [-22, -15, 1, 5, 'shadow'],
    [-21, -15, 3, 5, 'wallLight'],
    [-20, -14, 2, 4, 'slateMid'],
    [-19, -15, 1, 1, 'sand'],
    [-18, -14, 1, 1, 'sand'],
    [-17, -13, 1, 1, 'sand'],
    [-16, -12, 2, 2, 'sand'],
    [-18, -13, 2, 3, 'wallLight'],
    [-21, -12, 5, 1, 'trim'],
    // Fuselage
    [-19, -10, 34, 6, 'cargo'],
    [-17, -11, 29, 1, 'white'],
    [-18, -5, 32, 1, 'cargoShade'],
    [15, -9, 5, 4, 'cargo'],
    [20, -7, 2, 2, 'cargoShade'],
    [15, -9, 3, 1, 'white'],
    // Muted sand livery stripe
    [-18, -7, 34, 1, 'sand'],
    // Cockpit & passenger windows
    [12, -10, 5, 2, 'glassDark'],
    [14, -10, 2, 1, 'glassLight'],
    [-13, -9, 2, 2, 'lit'],
    [-9, -9, 2, 2, 'glassDark'],
    [-5, -9, 2, 2, 'lit'],
    [-1, -9, 2, 2, 'lit'],
    [3, -9, 2, 2, 'glassDark'],
    [7, -9, 2, 2, 'lit'],
    // Swept wing & engine nacelle
    [-7, -6, 14, 2, 'wallLight'],
    [-10, -4, 11, 1, 'shadow'],
    [-1, -4, 5, 2, 'foundation'],
    [3, -4, 1, 2, 'trim'],
    // Landing gear
    [-9, -4, 1, 2, 'trim'], [-10, -2, 3, 2, 'tire'],
    [11, -4, 1, 2, 'trim'], [10, -2, 3, 2, 'tire'],
    // Beacons
    [-21, -17, 2, 1, 'beacon'],
    [18, -6, 1, 1, 'amber']
  ];
  drawSlateSprite(rect, x, y, dir, 1, parts, p);
}

function slateAirportBounds(w, width, height, foreground) {
  const [left, y, right] = w.b;
  if (w.max || y < 24 || y > height - 12) return null;
  let spans = [[Math.max(4, left + 4), Math.min(width - 4, right - 4)]];
  for (const { b: [l, t, r, b] } of foreground) {
    if (t >= y || b <= y - 36) continue;
    spans = spans.flatMap(([a, z]) => r <= a || l >= z ? [[a, z]] : [[a, l - 2], [r + 2, z]]);
  }
  const [a, z] = spans.sort((u, v) => (v[1] - v[0]) - (u[1] - u[0]))[0];
  if (z - a < 54) return null;
  const mid = (a + z) / 2;
  const runway = z - a >= 176;
  const stripMid = mid - 10;
  const stripWidth = Math.min(192, Math.floor((z - a) / 2));
  const pad = runway ? stripMid + stripWidth / 2 + 36 : mid;
  return { id: w.id, left: a, right: z, y, mid, stripMid, stripWidth, pad, key: [a, y, z].join(','), win: w, runway };
}

function slateHelicopterRoutes(airport, width, floor, visible, front) {
  const pad = { x: airport.pad, y: airport.y };
  const hover = { x: pad.x, y: Math.max(22, pad.y - 28) };
  const high = Math.max(28, pad.y - 112);
  const low = floor - 4;
  const paths = [
    { x: 22, y: high },
    { x: width - 22, y: high },
    { x: Math.max(22, Math.min(width - 22, pad.x - 75)), y: 28 },
    { x: Math.max(22, Math.min(width - 22, pad.x + 75)), y: low }
  ];
  const usable = paths.filter(point => front || Array.from({ length: 13 }, (_, i) => {
    const q = i / 12, x = hover.x + (point.x - hover.x) * q, y = hover.y + (point.y - hover.y) * q;
    return visible(x - 18, y - 22, x + 18, y, undefined);
  }).every(Boolean));
  if (usable.length === 0) return null;
  const arrival = usable.splice(Math.floor(Math.random() * usable.length), 1)[0];
  const departure = usable.length ? usable[Math.floor(Math.random() * usable.length)] : arrival;
  return { pad, hover, arrival, departure };
}

function drawSlateHelipad(rect, x, y) {
  const T = SLATE_THEMES[getSlateTheme()];
  const sp = T.sp;
  rect(x - 12, y - 3, 2, 3, sp.foundation);
  rect(x + 10, y - 3, 2, 3, sp.foundation);
  rect(x - 14, y - 7, 28, 4, sp.asphalt);
  rect(x - 14, y - 7, 28, 1, sp.sand);
  rect(x - 14, y - 4, 28, 1, sp.shadow);
  rect(x - 5, y - 6, 2, 3, sp.lit);
  rect(x + 3, y - 6, 2, 3, sp.lit);
  rect(x - 3, y - 5, 6, 1, sp.lit);
  rect(x - 13, y - 8, 2, 1, T.approach);
  rect(x + 11, y - 8, 2, 1, T.approach);
}

function slateAirportTraffic(rect, windowList, width, height, taskbar, time, visible, foregroundFlight, liftTime = time) {
  const T = SLATE_THEMES[getSlateTheme()];
  const sp = T.sp;
  const rooftops = windowList.map((w, i) => slateAirportBounds(w, width, height, windowList.slice(0, i))).filter(Boolean);

  for (let i = slateFlights.length - 1; i >= 0; i--) {
    const flight = slateFlights[i];
    if (time - flight.started >= flight.departureAt + SLATE_DEPARTURE_SECONDS || !rooftops.some(a => a.id === flight.id && a.key === flight.key)) {
      if (flight.nativeLeg) foregroundFlight?.();
      slateFlights.splice(i, 1);
    }
  }
  if (time >= nextAirportVisit && rooftops.length) {
    nextAirportVisit = time + SLATE_AIRPORT_INTERVAL;
    const roofChoices = rooftops.filter(a => !slateFlights.some(f => f.id === a.id && time - f.started >= SLATE_APPROACH_SECONDS && time - f.started < f.departureAt));
    const choices = roofChoices.length ? roofChoices : rooftops;
    const runways = choices.filter(a => a.runway);
    const plane = runways.length > 0 && slateVisitCount++ % 2 === 0;
    const destinations = plane ? runways : choices;
    const airport = destinations[Math.floor(Math.random() * destinations.length)];
    const front = !plane && ++slateHelicopterCount % 3 === 0 && !!foregroundFlight;
    const routes = plane ? null : slateHelicopterRoutes(airport, width, taskbar, visible, front);
    if (plane || routes) {
      const hoverSeconds = plane ? 0 : 8 + Math.random() * 2;
      const touchdownAt = SLATE_APPROACH_SECONDS + hoverSeconds;
      const departureAt = touchdownAt + SLATE_TOUCHDOWN_SECONDS + SLATE_PARKED_SECONDS;
      slateFlights.push({
        id: airport.id, key: airport.key, started: time, plane, front, routes,
        direction: Math.random() < 0.5 ? 1 : -1, touchdownAt, departureAt
      });
    }
  }

  for (const a of rooftops) {
    const { y, stripWidth: runwayWidth, stripMid, pad } = a;
    const left = stripMid - runwayWidth / 2, right = stripMid + runwayWidth / 2;

    if (a.runway) {
      // Runway strip with piano-key thresholds, centerline & west approach lights
      rect(left, y - 8, runwayWidth, 8, sp.asphalt);
      rect(left, y - 8, runwayWidth, 1, sp.trim);
      rect(left, y - 1, runwayWidth, 1, sp.asphaltDark);
      for (const dy of [-6, -4, -2]) {
        rect(left + 3, y + dy, 4, 1, sp.white);
        rect(right - 7, y + dy, 4, 1, sp.white);
      }
      for (let x = left + 12; x < right - 14; x += 12) {
        rect(x, y - 4, 6, 1, sp.lit);
      }
      for (let i = 0; i < 3; i++) {
        rect(left + 1 + i * 3, y - 7, 2, 1, T.approach);
      }

      // Main Terminal Building
      const terminal = left - 34;
      if (terminal >= a.left) {
        rect(terminal, y - 18, 30, 18, sp.wall);
        rect(terminal, y - 18, 2, 18, sp.wallLight);
        rect(terminal + 26, y - 18, 4, 18, sp.shadow);
        rect(terminal - 2, y - 20, 34, 2, sp.trim);
        rect(terminal - 1, y - 18, 32, 1, sp.shadow);
        rect(terminal, y - 16, 30, 1, sp.sand);
        rect(terminal + 3, y - 13, 6, 6, sp.glassLight);
        rect(terminal + 11, y - 13, 8, 6, sp.lit);
        rect(terminal + 12, y - 12, 6, 4, sp.glass);
        rect(terminal + 21, y - 13, 5, 6, sp.glassLight);
        rect(terminal + 12, y - 5, 6, 5, sp.foundation);
        rect(terminal + 13, y - 4, 4, 4, sp.lit);
        rect(terminal + 5, y - 23, 8, 3, sp.wallLight);
        rect(terminal + 11, y - 23, 2, 3, sp.shadow);
      }

      // Air Traffic Control (ATC) Tower
      const cx = right + 8;
      if (cx + 12 <= a.right) {
        rect(cx, y - 22, 10, 22, sp.wall);
        rect(cx, y - 22, 2, 22, sp.wallLight);
        rect(cx + 7, y - 22, 3, 22, sp.shadow);
        rect(cx + 3, y - 16, 2, 3, sp.lit);
        rect(cx + 3, y - 10, 2, 3, sp.glass);
        rect(cx - 3, y - 24, 16, 2, sp.trim);
        rect(cx - 4, y - 29, 18, 5, sp.wallLight);
        rect(cx - 3, y - 28, 16, 3, sp.glassLight);
        rect(cx + 1, y - 28, 4, 3, sp.lit);
        rect(cx + 9, y - 28, 2, 3, sp.glassDark);
        rect(cx - 2, y - 31, 14, 2, sp.wall);
        rect(cx + 1, y - 34, 4, 3, sp.trim);
        rect(cx + 8, y - 36, 1, 5, sp.trim);
        if (Math.sin(time * 2.2 + a.left) > -0.1) {
          rect(cx + 7, y - 38, 2, 2, T.beacon);
        }
      }

      // Hangars & Annexes
      const annexes = [
        { x: terminal - 26, w: 22, h: 14 },
        { x: terminal - 46, w: 16, h: 17 },
        { x: pad + 18, w: 22, h: 13 },
        { x: pad + 44, w: 16, h: 10 }
      ];
      for (const { x, w, h } of annexes) {
        if (x < a.left || x + w > a.right) continue;
        rect(x, y - h, w, h, sp.wall);
        rect(x, y - h, 2, h, sp.wallLight);
        rect(x + w - 3, y - h, 3, h, sp.shadow);
        rect(x - 1, y - h - 2, w + 2, 2, sp.trim);
        rect(x + 2, y - h - 4, w - 4, 2, sp.wallLight);
        const doorW = Math.max(6, w - 10);
        rect(x + 4, y - 7, doorW, 7, sp.foundation);
        rect(x + 5, y - 6, doorW - 2, 6, sp.asphalt);
        rect(x + 5, y - 4, doorW - 2, 1, sp.shadow);
        rect(x + 5, y - 2, doorW - 2, 1, sp.shadow);
        for (let wx = x + 3; wx < x + w - 6; wx += 6) {
          rect(wx, y - h + 3, 4, 2, (wx + h) % 2 === 0 ? sp.lit : sp.glass);
        }
      }
    }

    drawSlateHelipad(rect, pad, y);

    // Exterior Window Lift / Elevator
    const liftX = [a.win.b[2] + 6, a.win.b[0] - 19].find(x =>
      x >= 4 && x + 17 <= width && visible(x - 2, y, x + 14, taskbar, a.id));
    if (liftX !== undefined && taskbar > y + 20) {
      const station = taskbar - 2;
      rect(liftX - 3, y - 5, 20, 5, sp.wallLight);
      rect(liftX - 3, y - 5, 20, 1, sp.trim);
      rect(liftX + 13, y - 5, 4, 5, sp.shadow);
      rect(liftX + 1, y - 3, 5, 2, sp.sand);
      rect(liftX, y, 2, station - y, sp.wall);
      rect(liftX + 12, y, 2, station - y, sp.wallLight);
      for (let ty = y + 5; ty < station - 3; ty += 8) {
        rect(liftX + 2, ty, 10, 1, sp.shadow);
      }
      rect(liftX - 4, station, 22, 3, sp.foundation);
      rect(liftX - 4, station, 22, 1, sp.sand);
      const cabinFloor = Math.round(y + 16 + (station - y - 16) * (0.5 - 0.5 * Math.cos(liftTime * 0.12 + a.left * 0.02)));
      const cy = cabinFloor - 16;
      if (cy > y) rect(liftX + 6, y, 1, cy - y, sp.trim);
      rect(liftX - 2, cy, 18, 2, sp.trim);
      rect(liftX - 2, cy + 2, 18, 12, sp.wall);
      rect(liftX + 13, cy + 2, 3, 12, sp.shadow);
      rect(liftX, cy + 3, 12, 8, sp.glassLight);
      rect(liftX + 1, cy + 4, 10, 6, sp.lit);
      rect(liftX + 1, cy + 4, 4, 6, sp.glass);
      rect(liftX - 2, cy + 14, 18, 2, sp.sand);
      rect(liftX - 2, cy + 15, 18, 1, sp.sandDark);
      rect(liftX + 11, cy + 1, 2, 1, T.amber);
    }
  }

  for (const f of slateFlights) {
    const a = rooftops.find(airport => airport.id === f.id);
    if (!a) continue;
    const age = time - f.started, dir = f.direction;
    const edge = dir > 0 ? 24 : width - 24, opposite = width - edge;
    const lerp = (start, end, q) => start + (end - start) * Math.max(0, Math.min(1, q));
    const cruise = Math.max(22, a.y - 72);
    let x, y;
    if (f.plane) {
      const roll = a.stripWidth * 0.24 * dir;
      const approach = a.stripMid - roll;
      const departure = a.stripMid + roll;
      if (age < SLATE_APPROACH_SECONDS) {
        x = lerp(edge, approach, age / SLATE_APPROACH_SECONDS);
        y = lerp(cruise, a.y - 4, age / SLATE_APPROACH_SECONDS);
      } else if (age < f.departureAt - SLATE_PARKED_SECONDS) {
        x = lerp(approach, a.stripMid, (age - SLATE_APPROACH_SECONDS) / SLATE_TOUCHDOWN_SECONDS);
        y = a.y - 4;
      } else if (age < f.departureAt) {
        x = a.stripMid; y = a.y - 4;
      } else {
        const progress = (age - f.departureAt) / SLATE_DEPARTURE_SECONDS;
        x = lerp(a.stripMid, opposite, progress);
        y = lerp(a.y - 4, cruise, Math.max(0, (x - departure) * dir) / Math.max(1, (opposite - departure) * dir));
      }
      drawSlateAirportPlane(rect, x, y, dir);
      continue;
    }
    const { pad, hover, arrival, departure } = f.routes;
    const arriving = age < SLATE_APPROACH_SECONDS;
    const leaving = age >= f.departureAt;
    const leg = arriving ? 'arrival' : leaving ? 'departure' : null;
    const from = arriving ? arrival : pad;
    const to = arriving ? hover : departure;
    const heading = leaving ? (departure.x >= pad.x ? 1 : -1) : (hover.x >= arrival.x ? 1 : -1);
    const remaining = arriving ? SLATE_APPROACH_SECONDS - age : f.departureAt + SLATE_DEPARTURE_SECONDS - age;
    const progress = 1 - remaining / (arriving ? SLATE_APPROACH_SECONDS : SLATE_DEPARTURE_SECONDS);
    x = leg ? lerp(from.x, to.x, progress) : pad.x;
    y = leg ? lerp(from.y, to.y, progress) :
      lerp(hover.y, pad.y, (age - f.touchdownAt) / SLATE_TOUCHDOWN_SECONDS);
    if (leg && f.front && foregroundFlight && f.nativeLeg !== leg && remaining > 0.1) {
      f.nativeLeg = leg;
      foregroundFlight(x, y, to.x, to.y, remaining, heading);
    }
    if (leg && f.nativeLeg === leg) continue;
    if (!leg) f.nativeLeg = null;
    drawSlateShuttle(rect, x, y, time * 375, heading);
  }
}

function drawSlateTruck(rect, x, y, direction, working, time) {
  const T = SLATE_THEMES[getSlateTheme()];
  const p = { ...T.sp, vHead: T.headlight, vTail: T.taillight, vAmber: T.amber };
  // Muted Site Construction Truck (28x12)
  const parts = [
    [-12, -9, 14, 2, 'vBusStripe'],
    [-11, -7, 12, 1, 'vCargoShade'],
    [-13, -6, 16, 3, 'vSlateDark'],
    [-13, -6, 16, 1, 'vSlate'],
    [4, -9, 8, 6, 'vSlate'],
    [4, -5, 8, 2, 'vSlateDark'],
    [11, -7, 2, 4, 'vSlate'],
    [7, -8, 4, 2, 'vGlassHi'],
    [4, -6, 9, 1, 'vBusStripe'],
    [12, -6, 2, 1, 'vHead'],
    [-14, -5, 1, 1, 'vTail'],
    [-13, -4, 26, 2, 'vChassis'],
    [-11, -4, 4, 3, 'tire'], [-10, -3, 2, 1, 'hub'],
    [-4, -4, 4, 3, 'tire'], [-3, -3, 2, 1, 'hub'],
    [6, -4, 4, 3, 'tire'], [7, -3, 2, 1, 'hub']
  ];
  if (working && Math.floor(time / 210) % 2 === 0) {
    parts.push([6, -11, 2, 2, 'vAmber']);
  }
  drawSlateSprite(rect, x, y, direction, 1, parts, p);
}
