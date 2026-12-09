'use strict';

// Each coordinate is one pixel in a 32x32 drawing. The renderer scales each
// pixel to 8x8 CSS pixels, producing a 256x256 building with crisp edges.
window.BUILDING_ART = [
  {
    id: 'cottage', name: 'Cottage', palette: { outline: '#483b3a', dirt: '#916342', stone: '#b8a487', wood: '#8e583d', wall: '#edd7a2', wallShade: '#cfae77', roof: '#ad4d45', roofLight: '#d16b55', glass: '#73b8c9', glassLight: '#b6e1dd', door: '#78503d', gold: '#edc96c' },
    steps: [
      [[3,28,26,2,'dirt'],[6,26,20,2,'outline'],[7,25,18,1,'stone']],
      [[7,16,18,9,'wood'],[8,15,16,10,'wallShade'],[9,16,14,9,'wall']],
      [[9,10,14,6,'wall'],[8,12,16,2,'wood'],[10,11,2,5,'wallShade'],[20,11,2,5,'wallShade']],
      [[5,14,22,2,'outline'],[7,12,18,2,'roof'],[9,10,14,2,'roofLight'],[11,8,10,2,'roof'],[13,6,6,2,'roofLight'],[15,4,2,2,'roof']],
      [[9,18,4,5,'outline'],[10,19,2,4,'door'],[18,17,4,4,'outline'],[19,18,2,2,'glassLight'],[12,18,1,1,'gold'],[19,7,2,6,'wood'],[20,6,1,2,'outline']],
      [[5,14,22,1,'roofLight'],[8,15,1,10,'outline'],[23,15,1,10,'outline'],[6,26,20,1,'gold'],[18,18,1,4,'glass'],[13,20,1,1,'gold']]
    ]
  },
  {
    id: 'workshop', name: 'Workshop', palette: { outline: '#3c4550', dirt: '#88644a', stone: '#9da9a8', steel: '#586b78', steelLight: '#82949a', wall: '#d0b46f', wallLight: '#e6ca7e', roof: '#4b6573', roofLight: '#77919a', glass: '#67b9cf', glassLight: '#b8e6e4', door: '#9a5d3d', orange: '#df7b45' },
    steps: [
      [[2,28,28,2,'dirt'],[4,26,24,2,'outline'],[5,25,22,1,'stone']],
      [[5,15,22,10,'steel'],[6,16,20,9,'wall'],[7,17,18,8,'wallLight']],
      [[5,11,3,14,'steel'],[24,11,3,14,'steel'],[8,12,16,2,'steelLight'],[9,14,2,10,'steel']],
      [[3,13,26,2,'outline'],[5,11,22,2,'roof'],[7,9,18,2,'roofLight'],[9,7,14,2,'roof'],[11,5,10,2,'roofLight'],[13,3,6,2,'roof']],
      [[8,18,7,7,'outline'],[9,19,5,6,'door'],[18,17,6,5,'outline'],[19,18,4,3,'glassLight'],[19,13,1,11,'steelLight'],[21,13,1,11,'steelLight'],[25,7,3,5,'orange']],
      [[6,11,20,1,'orange'],[8,18,1,7,'steelLight'],[14,18,1,7,'steelLight'],[18,18,6,1,'steelLight'],[5,25,22,1,'orange'],[25,5,3,2,'outline']]
    ]
  },
  {
    id: 'tower', name: 'Clock Tower', palette: { outline: '#4a3d4e', dirt: '#8b624b', stone: '#9c785b', stoneLight: '#c49b6e', stoneDark: '#705443', roof: '#495e79', roofLight: '#6686a1', glass: '#78bbd0', glassLight: '#c4e8df', gold: '#f1d276', door: '#623f3c' },
    steps: [
      [[5,28,22,2,'dirt'],[10,26,12,2,'outline'],[11,25,10,1,'stone']],
      [[12,8,8,17,'stoneDark'],[13,9,6,16,'stone'],[11,22,10,3,'stoneLight']],
      [[10,14,12,11,'stoneLight'],[11,15,10,10,'stone'],[12,11,2,14,'stoneLight'],[18,11,2,14,'stoneDark']],
      [[8,9,16,3,'outline'],[9,6,14,3,'roof'],[11,4,10,2,'roofLight'],[13,2,6,2,'roof'],[15,0,2,2,'gold']],
      [[14,16,4,4,'outline'],[15,17,2,2,'glassLight'],[15,11,2,2,'outline'],[16,12,1,1,'gold'],[15,21,2,4,'door'],[20,14,1,4,'gold'],[11,14,1,4,'gold']],
      [[12,9,8,1,'gold'],[12,24,8,1,'gold'],[13,16,1,3,'glass'],[18,16,1,3,'glass'],[15,24,2,1,'gold'],[14,5,4,1,'roofLight']]
    ]
  },
  {
    id: 'greenhouse', name: 'Greenhouse', palette: { outline: '#385a55', dirt: '#866447', stone: '#aeb29a', frame: '#4f806a', frameLight: '#83a982', glass: '#76c7c2', glassLight: '#c4e8cf', roof: '#558a7a', flower: '#edbb67', leaf: '#5b9c63' },
    steps: [
      [[2,28,28,2,'dirt'],[4,26,24,2,'outline'],[5,25,22,1,'stone']],
      [[5,17,22,8,'frame'],[6,18,20,7,'glass'],[7,19,18,6,'glassLight']],
      [[5,14,3,11,'frame'],[24,14,3,11,'frame'],[8,15,16,2,'frameLight'],[8,17,2,8,'frame']],
      [[3,16,26,2,'outline'],[5,14,22,2,'roof'],[7,12,18,2,'frameLight'],[9,10,14,2,'roof'],[11,8,10,2,'frameLight'],[13,6,6,2,'roof'],[15,4,2,2,'frameLight']],
      [[9,19,5,6,'outline'],[10,20,3,5,'frame'],[15,17,2,8,'frameLight'],[20,18,4,3,'outline'],[21,19,2,2,'flower'],[7,23,2,2,'leaf'],[23,22,2,3,'leaf']],
      [[6,17,20,1,'frameLight'],[9,10,1,14,'frame'],[22,10,1,14,'frame'],[6,23,20,1,'frameLight'],[13,18,1,7,'glassLight'],[18,18,1,6,'glassLight'],[15,3,2,2,'flower']]
    ]
  },
  {
    id: 'bakery', name: 'Bakery', palette: { outline: '#57434b', dirt: '#906246', stone: '#b2a188', wall: '#e8b6a0', wallLight: '#f4d2ae', awning: '#c65e58', awningLight: '#f4dfbc', roof: '#7b4852', glass: '#67afc2', glassLight: '#b6e0d8', door: '#75473f', gold: '#efc66c' },
    steps: [
      [[3,28,26,2,'dirt'],[5,26,22,2,'outline'],[6,25,20,1,'stone']],
      [[6,15,20,10,'wall'],[7,16,18,9,'wallLight'],[8,17,16,8,'wall']],
      [[6,12,20,3,'wallLight'],[5,14,22,2,'outline'],[7,13,18,1,'wall']],
      [[4,13,24,2,'outline'],[6,11,20,2,'roof'],[8,9,16,2,'roof'],[10,7,12,2,'roof'],[12,5,8,2,'roof'],[14,3,4,2,'roof']],
      [[5,16,22,3,'awning'],[5,16,4,3,'awningLight'],[13,16,4,3,'awningLight'],[21,16,4,3,'awningLight'],[8,20,7,5,'outline'],[9,21,5,3,'glassLight'],[18,20,4,5,'door'],[12,21,1,3,'glass'],[19,18,1,1,'gold']],
      [[6,15,20,1,'gold'],[7,19,18,1,'outline'],[8,25,16,1,'stone'],[5,14,1,5,'awningLight'],[25,14,1,5,'awningLight'],[18,21,1,3,'gold']]
    ]
  }
];

// Civic projects share stonework, timber and copper trim.
const civicPalette={stone:'#818b91',light:'#d2d0ba',wood:'#936642',dark:'#514039',roof:'#527a72',water:'#63bacb',foam:'#c7eef0',gold:'#deb25e'};
window.CIVIC_ART=[
  {id:'warehouse',name:'Log warehouse',steps:[
    [[2,27,28,3,'stone']],[[4,16,24,11,'wood']],[[5,18,9,9,'dark'],[16,18,10,9,'dark']],
    [[2,14,28,3,'dark'],[5,11,22,4,'roof'],[8,9,16,3,'roof']],
    [[6,20,7,2,'wood'],[17,21,8,2,'wood'],[17,24,8,2,'wood']],
    [[10,15,12,3,'light'],[13,16,6,1,'wood'],[3,26,26,1,'dark']]]},
  {id:'fountain',name:'Fountain',steps:[
    [[3,26,26,4,'stone']],[[5,24,22,3,'light'],[7,24,18,2,'water']],
    [[14,16,4,9,'stone']],[[9,15,14,3,'light'],[11,15,10,1,'water']],
    [[15,9,2,7,'water'],[12,10,3,2,'foam'],[17,10,3,2,'foam']],
    [[10,12,2,3,'water'],[20,12,2,3,'water'],[8,18,2,6,'water'],[22,18,2,6,'water']]]},
  {id:'cityCenter',name:'City center',steps:[
    [[2,27,28,3,'stone']],[[4,16,24,11,'light']],[[6,18,3,8,'stone'],[23,18,3,8,'stone'],[13,20,6,7,'dark']],
    [[2,14,28,3,'roof'],[5,12,22,2,'roof']],[[12,6,8,7,'stone'],[11,5,10,2,'roof'],[15,1,2,5,'gold']],
    [[14,8,4,4,'light'],[16,8,1,3,'dark'],[10,26,12,2,'stone']]]}
].map(art=>({...art,palette:civicPalette}));

// Small finishing details mark the final construction stage.
const civicFinishes={
  warehouse:[[6,22,1,1,'gold'],[17,22,1,1,'gold'],[18,25,1,1,'gold'],[23,25,1,1,'gold']],
  fountain:[[15,7,2,1,'foam'],[9,20,2,1,'foam'],[21,21,2,1,'foam'],[5,26,22,1,'light']],
  cityCenter:[[6,19,2,4,'water'],[24,19,2,4,'water'],[12,26,8,1,'gold'],[17,2,5,2,'roof']]
};
for(const art of window.CIVIC_ART)art.steps[5].push(...civicFinishes[art.id]);

// Distinct neighborhood shops with half-pixel trim on the original sprite grid.
for (const [id,name,roof,wall,sign] of [
  ['bakery','Bakery','#b8694f','#edc38f','#e7a847'],
  ['greenhouse','Greenhouse','#48795b','#9dc6a4','#c2e470'],
  ['watchtower','Watchtower','#645789','#c0b7b2','#e6bb78'],
  ['bookshop','Bookshop','#456480','#d2a8bc','#e6c782']
]) {
  const tower=id==='watchtower';
  const top=tower?9:15;
  window.BUILDING_ART.push({id,name,palette:{roof,wall,sign,shadow:'#514543',glass:'#90cbd0',trim:'#f2e4cc'},
    steps:[
      [[3,27,26,3,'shadow'],[5,27,22,1,'trim']],
      [[6,top,20,12+(15-top),'wall'],[7,top+1,1,25-top,'trim']],
      [[8,19,6,5,'shadow'],[9,20,4,3,'glass'],[18,19,6,8,'shadow']],
      [[3,top-2,26,3,'shadow'],[5,top-4,22,3,'roof'],[9,top-7,14,3,'roof'],[13,top-8,6,1,'trim']],
      [[8,top+2,16,3,'sign'],[10,top+3,12,1,'trim'],[19,22,4,5,'roof']],
      [[10.5,20,0.5,3,'trim'],[9,21.5,4,.5,'trim'],[22,24,1,1,'sign'],[5,25,8,1,'roof'],[6,24,2,1,'sign']]
    ]});
}

// Draw construction layers on a 64-pixel grid at the same physical size.
for(const art of [...window.BUILDING_ART,...window.CIVIC_ART]){
  art.steps=art.steps.map(layer=>layer.flatMap(([x,y,w,h,key])=>{
    const rect=[x*2,y*2,w*2,h*2,key];
    if(w<4||h<2)return [rect];
    const color=art.palette[key];
    if(!/^#[0-9a-f]{6}$/i.test(color))return [rect];
    const highlight=key+'Detail';
    art.palette[highlight]='#'+color.slice(1).match(/../g).map(part=>
      Math.min(255,parseInt(part,16)+12).toString(16).padStart(2,'0')).join('');
    const detail=[];
    for(let i=2;i<w*2-2;i+=7)detail.push([x*2+i,y*2+1,2,1,highlight]);
    return [rect,...detail];
  }));
}

window.SHOP_IDS=['bakery','greenhouse','bookshop','grocer','tailor'];
for(const [id,name,base,roof] of [['grocer','Grocer','bakery','#56865b'],['tailor','Tailor','bookshop','#965b89']]){
  const art=window.BUILDING_ART.find(item=>item.id===base);
  window.BUILDING_ART.push({...art,id,name,palette:{...art.palette,roof}});
}
window.FIELD_ART={id:'field',name:'Farm field'};

// Medieval blueprints are authored on a 128-pixel grid. Each row adds
// timber, stone courses or roof tiles at the stage that builds that surface.
const medievalPalette={stone:'#898779',light:'#beb59a',shade:'#5c5850',plaster:'#e0c498',beam:'#684536',
  roof:'#944c4b',tile:'#bd6860',glass:'#7fa0a6',gold:'#e4bc73',leaf:'#678758'};
const medievalNames=['Timber cottage','Guildhall','Stone manor','Gatehouse','Herbalist','Baker','Glasshouse','Guard tower','Scribe','Market stall','Clothier'];
window.MEDIEVAL_ART=window.BUILDING_ART.map((source,i)=>{
  const width=[76,96,84,88][i%4],left=(128-width)/2,right=left+width,top=i===3||i===7?38:64;
  const roof=i%3===0?16:i%3===1?24:10;
  const palette={...medievalPalette,roof:['#944c4b','#5e7482','#877a53'][i%3],tile:['#bd6860','#8298a7','#ac9a63'][i%3]};
  const stonework=[],timber=[],tiles=[],finish=[];
  for(let y=111;y>=top+4;y-=7)for(let x=left+3+(y%2)*4;x<right-5;x+=14){
    stonework.push([x,y,Math.min(10,right-x-2),1,(x+y)%3?'light':'shade']);
  }
  for(let x=left+8;x<right-4;x+=16)timber.push([x,top+1,3,22,'beam']);
  for(let y=top-roof;y<top;y+=4){
    const inset=Math.floor((top-y)*.65);
    tiles.push([left+inset-5,y,width-2*inset+10,4,'roof']);
    for(let x=left+inset-2;x<right-inset;x+=8)tiles.push([x,y,5,1,'tile']);
  }
  for(let x=left+9;x<right-12;x+=19){
    finish.push([x,top+26,10,13,'shade'],[x+2,top+28,6,9,'glass'],[x+4,top+28,1,9,'gold']);
  }
  return {id:source.id,name:medievalNames[i]||source.name,palette,steps:[
    [[left-4,115,width+8,5,'shade'],[left,112,width,4,'light']],
    [[left,96,width,17,'stone'],...stonework.filter(r=>r[1]>=96)],
    [[left,top+22,width,74-top,'stone'],...stonework.filter(r=>r[1]<96)],
    [[left,top,width,23,'plaster'],...timber,[left,top+20,width,3,'beam']],
    tiles,
    [...finish,[59,97,12,18,'beam'],[67,105,2,2,'gold'],[left+4,114,13,3,'leaf']]
  ]};
});
window.MEDIEVAL_CIVIC=window.CIVIC_ART.map(source=>{
  const steps=source.steps.map(layer=>layer.map(([x,y,w,h,key])=>[x*2,y*2,w*2,h*2,key]));
  steps[5].push([18,111,4,2,'light'],[31,112,3,2,'light'],[84,111,4,2,'light'],[101,111,5,2,'light']);
  return {...source,palette:{...source.palette,roof:'#89594e',stone:'#827c72'},steps};
});

// A broad timber barn with masonry buttresses, visible roof courses and log bays.
const medievalBarn=window.MEDIEVAL_CIVIC.find(art=>art.id==='warehouse');
medievalBarn.name='Timber storehouse';
medievalBarn.palette={...medievalPalette,wood:'#a47751',bark:'#795139',grain:'#deb480'};
const barnStone=[],barnTiles=[],barnLogs=[];
for(let y=94;y<114;y+=5)for(let x=13+(y%2)*6;x<111;x+=12)
  barnStone.push([x,y,8,1,'light']);
for(let y=31;y<64;y+=4){
  const inset=Math.floor((64-y)*.55);
  for(let x=9+inset;x<117-inset;x+=8)barnTiles.push([x,y,5,1,'tile']);
}
for(let row=0;row<3;row++)for(let col=0;col<4;col++){
  const x=76+col*8+row%2*3,y=108-row*6;
  barnLogs.push([x,y,7,5,'bark'],[x+1,y+1,4,3,'grain'],[x+2,y+2,1,1,'wood']);
}
medievalBarn.steps=[
  [[7,113,114,7,'shade'],[10,110,108,4,'light']],
  [[11,92,106,21,'stone'],...barnStone,[11,90,106,3,'beam']],
  [[12,62,103,30,'plaster'],[17,62,5,29,'beam'],[58,62,5,30,'beam'],[106,62,5,30,'beam'],
   [18,74,88,4,'beam'],[29,67,8,11,'shade'],[31,69,4,6,'glass']],
  [[6,61,116,6,'shade'],[12,55,104,7,'roof'],[19,44,90,13,'roof'],
   [28,34,72,12,'roof'],[34,29,60,6,'tile'],...barnTiles],
  [[24,82,76,5,'beam'],[24,87,36,26,'shade'],[72,87,34,26,'shade'],
   [22,86,4,27,'wood'],[60,86,4,27,'wood'],[69,86,4,27,'wood'],[106,86,4,27,'wood']],
  [...barnLogs,[62,69,23,8,'shade'],[64,71,19,4,'gold'],[4,103,7,10,'stone'],[117,103,7,10,'stone']]
];

// Stepped stone towers with crenellations and recessed archways.
for(const art of window.MEDIEVAL_ART.filter(item=>item.name==='Gatehouse'||item.name==='Guard tower')){
  const towers=art.name==='Gatehouse'?[19,83]:[49];
  art.steps[4]=towers.flatMap(x=>[[x-3,34,34,7,'shade'],[x,28,28,8,'stone'],
    [x,21,6,9,'light'],[x+11,21,6,9,'light'],[x+22,21,6,9,'light']]);
  art.steps[5].push(...towers.flatMap(x=>[[x+12,46,4,12,'shade'],[x+13,45,2,11,'glass']]));
}

// Fine shadows and glints travel with each construction layer.
for(const [catalog,unit] of [[window.BUILDING_ART,1],[window.CIVIC_ART,1],[window.MEDIEVAL_ART,2],[window.MEDIEVAL_CIVIC,2]]){
  for(const art of catalog){
    art.palette={...art.palette};
    art.steps=art.steps.map(layer=>layer.flatMap(([x,y,w,h,key],index)=>{
      const rect=[x,y,w,h,key];
      const color=art.palette[key];
      if(w<6*unit||h<4*unit||!/^#[0-9a-f]{6}$/i.test(color))return [rect];
      const shadow=key+'FineShade',glint=key+'FineGlint';
      if(!art.palette[shadow]){
        const tones=color.slice(1).match(/../g).map(value=>parseInt(value,16));
        art.palette[shadow]='#'+tones.map(n=>Math.max(0,n-13).toString(16).padStart(2,'0')).join('');
        art.palette[glint]='#'+tones.map(n=>Math.min(255,n+16).toString(16).padStart(2,'0')).join('');
      }
      const offset=(index%3+1)*unit;
      return [rect,[x+unit,y+h-unit,w-2*unit,unit,shadow],[x+offset,y+unit,2*unit,unit,glint]];
    }));
  }
}
