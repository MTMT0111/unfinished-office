(() => {
  'use strict';

  // Each row reads west to east. The original twenty IDs are stable so old journeys resume in place.
  const atlas = [
    [1, 2, 3, 4, 5, 20],
    [6, 7, 0, 8, 9, 21],
    [10, 11, 12, 13, 14, 22],
    [15, 16, 17, 18, 19, 23],
    [24, 25, 26, 27, 28, 29],
  ];
  const glyphs = {
    C:'crate', T:'tree', V:'vent', R:'rubble', v:'vine', G:'gate',
    B:'bollard', g:'grass', U:'parasol', K:'kiosk',
    h:'hammer', s:'shears', f:'fuse', '*':'relic',
  };
  const plans = [
    ['末班码头','dock',[
      'C.......V',
      '.........',
      '.........',
      '.........',
      '.........',
      '.h.......',
      'C......C.',
    ]],
    ['高架苗圃','garden',[
      'T..TT..T.',
      'T..v..TTT',
      '...TT.T*T',
      '.T..T..v.',
      '.T..v...T',
      '.T..T.T..',
      'T.....TT.',
    ]],
    ['铅字塔楼','archive',[
      'C..CCC...',
      'C....G...',
      '....CC..C',
      '.CC....C.',
      '....C..C.',
      'C...C*...',
      'C...CCC..',
    ]],
    ['无线电屋顶','rooftop',[
      '.V...V.V.',
      '.V...G...',
      '....VV.V.',
      '...V.....',
      '.V...V.V.',
      '.*.RVV...',
      'VV...VV..',
    ]],
    ['玻璃花房','garden',[
      'TT...T..T',
      '...T.v...',
      '.T.T.TTT.',
      '.T.T.T*..',
      '.T.v.TTT.',
      '...T.....',
      'T....TT.T',
    ]],
    ['雨线天台','rooftop',[
      'V...V....',
      'V.C...VV.',
      'V.C.C.V*V',
      '....C..G.',
      '.VV......',
      '....VC..V',
      '.....VC..',
    ]],
    ['驳船船坞','dock',[
      'C..C..C..',
      'C..C..C..',
      '..R...R..',
      '....C....',
      '..C.C.C..',
      'C.C...C*.',
      'C...CCC..',
    ]],
    ['篷布夜市','market',[
      'C...CC...',
      'C.C...CC.',
      '....C....',
      '.CC...C..',
      '....C.C..',
      '.C..R..*C',
      '.C..CC..C',
    ]],
    ['熄钟铸庭','factory',[
      'V..C....V',
      'V......V.',
      '.........',
      '.V.......',
      '....R....',
      'C..VC.*..',
      'C...V...V',
    ]],
    ['潮汐泵房','canal',[
      'V..V...V.',
      '.....CC..',
      '.VVV....V',
      '.....V...',
      '..V..VVV.',
      'C.V..G*..',
      'C...VVV..',
    ]],
    ['吊臂堆场','factory',[
      'CC..VV.C.',
      'C....R.C.',
      '...CC..C.',
      '..CC.R...',
      '..V..CC..',
      'C..V..C*.',
      'C.....CC.',
    ]],
    ['地下书库','archive',[
      'C..C...CC',
      'C.....CCC',
      '..C...CfC',
      '.CC....v.',
      '....C.CCC',
      '.*C.C....',
      'C...C..CC',
    ]],
    ['电车维修棚','rail',[
      'C...V....',
      '....V.VV.',
      'C...V.VsV',
      '.V.....R.',
      '.V..C.VV.',
      '....C...*',
      'VV..C....',
    ]],
    ['拱桥运河','canal',[
      'V...TT..V',
      '....v...V',
      '..CC.CC..',
      '...R.....',
      '..CC.CC..',
      '.T....*..',
      '.T..V..V.',
    ]],
    ['玻璃货廊','market',[
      '.C..C..C.',
      '.C..C..C.',
      '...R.....',
      '.C..C.C..',
      '.C..C.C..',
      '...v..*..',
      'C...C.C..',
    ]],
    ['废线站场','rail',[
      '.C.....C.',
      '.C.VVV.C.',
      '...C.....',
      '...R..C..',
      '.C.C..C..',
      '.C....*..',
      'C..VVV.C.',
    ]],
    ['断片档案室','archive',[
      'C..CC.CCC',
      'C.....C*C',
      '.CCC..CGC',
      '.........',
      '.C.CCC.C.',
      '.C.....C.',
      'C...CC...',
    ]],
    ['南钟总站','rail',[
      'CC....V..',
      'C..C..V..',
      '...V..G..',
      '.C.V.....',
      '.C.VV.C..',
      '......C*.',
      '.C..V..C.',
    ]],
    ['气象坡顶','rooftop',[
      'V..V....V',
      '...V..V..',
      '.VVV..V..',
      '....G....',
      '.V.V..V..',
      '...V.V.*.',
      'V....V..V',
    ]],
    ['月汀花园','garden',[
      'TT..T..TT',
      '.T.....T.',
      '..vTT.v..',
      '....T....',
      '.TT...TT.',
      '.T..*..T.',
      'TT..T..TT',
    ]],
    ['遗灰测潮台','coast',[
      'B....gg...B..',
      '.g...g...B..g',
      '..BB....Bg..g',
      '.....g.......',
      'g....g.....BB',
      'BB......gg...',
      '....B.g..v.*g',
      '.B..B...ggggg',
      'gg.....BB...g',
    ]],
    ['盲灯塔堤岸','coast',[
      'gg...B......g',
      '...g.B..B.gg.',
      'g..g....B.*g.',
      '.....Bg......',
      '.gg..B....g..',
      '......gBB.g.g',
      '.B..g.R...g.g',
      '.B..g..BB....',
      'g.....gg..BB.',
    ]],
    ['葬帆泊地','coast',[
      'B..B...BB....',
      'B..B.B....B..',
      '.....B..g.B.g',
      '.......Bg....',
      'B.BB...B..BB.',
      '.....g.....*.',
      '.Bg..g.BB..B.',
      '.B...v....g..',
      '...gg....gg..',
    ]],
    ['白骨盐滩','coast',[
      'g..gg....g..B',
      '....B.gg...g.',
      '.g....g.B.g..',
      '....g........',
      '.g..g..B.g..g',
      '.gg..........',
      '.....Bg.*.Bg.',
      '.g.g..g...gg.',
      '.g.B.....g..g',
    ]],
    ['雾门检票亭','fair',[
      'K....U...K..K',
      'K..K...K.K..K',
      '...K.U...K..*',
      '.....U.......',
      'K.K....KKK.U.',
      'K....K....U..',
      '....KK.U.....',
      '.U...R...K..K',
      '.....K....U.K',
    ]],
    ['覆布暗房','fair',[
      'U..U..K...U..',
      '.U....K.U..U.',
      '....U.K....K.',
      '......U......',
      '.K.U.....K.U.',
      '.K....U..K...',
      '...K....U..*.',
      'U....U....U.K',
      '...K....K...K',
    ]],
    ['朽马广场','fair',[
      'K..U....KK..U',
      '.U...K.....U.',
      '....U....U...',
      '......K......',
      '.U..U...U..U.',
      '......K...K..',
      'U.K.G...U.*.K',
      '....K.K....U.',
      '.U......KK...',
    ]],
    ['残幕露天影院','fair',[
      'K..K.....K..K',
      '.....U.K....K',
      'K....K.....U.',
      '.............',
      '.KK.KK..KK.K.',
      '.............',
      '.KK.KK..KK.K.',
      '...U...v...*.',
      'K.....K...U..',
    ]],
    ['熄灯鱼廊','fair',[
      'K..U..U..U..K',
      '.U..U..U..U..',
      '...K....K..*.',
      '.............',
      'U..K.U..K.U..',
      '.U....U....K.',
      '....K....K...',
      '.K....U....U.',
      '...U....U...K',
    ]],
    ['断轮朝圣地','fair',[
      'K....U..K..U.',
      '..U.....K....',
      'K...U.......K',
      '......K......',
      '..K.......U..',
      'U....U.K....K',
      '..U.....U....',
      '.K..U.....*.U',
      '...K...K....K',
    ]],
  ];

  const directions = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  const opposite = {up:'down',down:'up',left:'right',right:'left'};
  const toolsFor = {rubble:'hammer',vine:'shears',gate:'fuse'};
  const permanent = new Set(['crate','tree','vent','bollard','grass','parasol','kiosk']);
  const districts = [];
  const cells = [];
  for (const [row, band] of atlas.entries()) {
    for (const [col, id] of band.entries()) {
      const [name,biome,rows] = plans[id];
      const width = rows[0].length, height = rows.length;
      const objects = [], lookup = new Map();
      for (const [y,line] of rows.entries()) {
        for (const [x,glyph] of [...line].entries()) {
          if (glyph === '.') continue;
          const object = {x,y,kind:glyphs[glyph]};
          objects.push(object);
          lookup.set(y*width+x,object);
        }
      }
      const exits = {};
      for (const [dir,[dx,dy]] of Object.entries(directions)) {
        const other = atlas[row+dy]?.[col+dx];
        if (other !== undefined) exits[dir] = other;
      }
      districts[id] = {id,col,row,name,biome,width,height,variant:id,objects,exits};
      cells[id] = lookup;
    }
  }

  function inside(id,p) {
    const district=districts[id];
    return !!district && !!p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
      p.x>=0 && p.x<district.width && p.y>=0 && p.y<district.height;
  }
  function objectAt(id,p) {
    return inside(id,p) ? cells[id].get(p.y*districts[id].width+p.x) ?? null : null;
  }
  function portalFor(id,dir) {
    const d=districts[id];
    if (!d) return null;
    switch(dir) {
      case 'up': return {x:2,y:0};
      case 'down': return {x:2,y:d.height-1};
      case 'left': return {x:0,y:3};
      case 'right': return {x:d.width-1,y:3};
      default: return null;
    }
  }
  function exitAt(id,player,dir) {
    const p = portalFor(id,dir);
    return p && p.x===player.x && p.y===player.y ? districts[id].exits[dir] ?? null : null;
  }
  function entryFor(dir,destinationId=0) {
    return portalFor(destinationId,opposite[dir]);
  }
  function canWalk(state,p) {
    if (!inside(state.district,p)) return false;
    if (state.district===0 && p.x===4 && p.y!==(state.bridge==='north'?1:5) && p.y!==state.lightRow) return false;
    const object = objectAt(state.district,p);
    if (!object) return true;
    if (permanent.has(object.kind)) return false;
    return !toolsFor[object.kind] || state.cleared.includes(state.district+':'+p.x+','+p.y);
  }
  // All these anchors occupy ordinary ground so old saves and reversible obstacles stay valid.
  const fires = [
    {district:0,x:1,y:4,name:'沉钟渡火'},
    {district:3,x:3,y:1,name:'天线余火'},
    {district:12,x:2,y:5,name:'枕木余火'},
    {district:13,x:1,y:1,name:'拱桥余火'},
    {district:20,x:3,y:4,name:'潮尺余火'},
    {district:24,x:4,y:4,name:'雾门余火'},
    {district:29,x:6,y:1,name:'断轮余火'},
  ];
  const foes = [
    {id:'quay-hollow',district:0,x:1,y:2,name:'失灯摆渡人'},
    {id:'type-keeper',district:2,x:7,y:1,name:'沉铅抄录者'},
    {id:'hull-keeper',district:6,x:7,y:3,name:'朽舷卫兵'},
    {id:'bell-warden',district:8,x:5,y:2,name:'灰炉守钟人',boss:true},
    {id:'yard-hollow',district:10,x:2,y:1,name:'断索工役'},
    {id:'vault-keeper',district:11,x:5,y:3,name:'无字典守'},
    {id:'glass-hollow',district:14,x:5,y:2,name:'玻璃巡卫'},
    {id:'rail-keeper',district:17,x:5,y:3,name:'铁轨守夜人'},
    {id:'gauge-hollow',district:20,x:10,y:3,name:'锈潮哨兵'},
    {id:'sail-keeper',district:22,x:9,y:5,name:'葬帆水手'},
    {id:'salt-hollow',district:23,x:9,y:7,name:'盐蚀行徒'},
    {id:'darkroom-keeper',district:25,x:4,y:7,name:'失影巡礼者'},
    {id:'carousel-hollow',district:26,x:6,y:6,name:'朽木骑手'},
    {id:'screen-keeper',district:27,x:9,y:7,name:'残幕看守'},
    {id:'wheel-hollow',district:29,x:9,y:7,name:'断轮守卫'},
  ];
  window.NightWorld = Object.freeze({districts,fires,foes,start:0,inside,canWalk,portalFor,exitAt,entryFor,objectAt,toolsFor});
})();
