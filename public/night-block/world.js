(() => {
  'use strict';

  // Each row reads west to east. Each screen has the same projection as the docks.
  const atlas = [
    [1, 2, 3, 4, 5],
    [6, 7, 0, 8, 9],
    [10, 11, 12, 13, 14],
    [15, 16, 17, 18, 19],
  ];
  const glyphs = {
    C:'crate', T:'tree', V:'vent', R:'rubble', v:'vine', G:'gate',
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
    ['打铁小巷','factory',[
      'V..C....V',
      'V..C..VV.',
      '......V..',
      '.VV.C.V..',
      '....R.V..',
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
  ];

  const portals = {up:{x:2,y:0},down:{x:2,y:6},left:{x:0,y:3},right:{x:8,y:3}};
  const directions = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  const opposite = {up:'down',down:'up',left:'right',right:'left'};
  const toolsFor = {rubble:'hammer',vine:'shears',gate:'fuse'};
  const permanent = new Set(['crate','tree','vent']);
  const districts = [];
  const cells = [];
  for (const [row, band] of atlas.entries()) {
    for (const [col, id] of band.entries()) {
      const [name,biome,rows] = plans[id];
      const objects = [], lookup = new Map();
      for (const [y,line] of rows.entries()) {
        for (const [x,glyph] of [...line].entries()) {
          if (glyph === '.') continue;
          const object = {x,y,kind:glyphs[glyph]};
          objects.push(object);
          lookup.set(y*9+x,object);
        }
      }
      const exits = {};
      for (const [dir,[dx,dy]] of Object.entries(directions)) {
        const other = atlas[row+dy]?.[col+dx];
        if (other !== undefined) exits[dir] = other;
      }
      districts[id] = {id,col,row,name,biome,variant:id,objects,exits};
      cells[id] = lookup;
    }
  }

  function objectAt(id,p) {
    if (!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.x>=9||p.y<0||p.y>=7) return null;
    return cells[id]?.get(p.y*9+p.x) ?? null;
  }
  function exitAt(id,player,dir) {
    const p = portals[dir];
    return p && p.x===player.x && p.y===player.y ? districts[id]?.exits[dir] ?? null : null;
  }
  function entryFor(dir) {
    return {...portals[opposite[dir]]};
  }
  function canWalk(state,p) {
    if (!districts[state.district]||!Number.isInteger(p.x)||!Number.isInteger(p.y)||
      p.x<0||p.x>=9||p.y<0||p.y>=7) return false;
    if (state.district===0 && p.x===4 && p.y!==(state.bridge==='north'?1:5) && p.y!==state.lightRow) return false;
    const object = objectAt(state.district,p);
    if (!object) return true;
    if (permanent.has(object.kind)) return false;
    return !toolsFor[object.kind] || state.cleared.includes(state.district+':'+p.x+','+p.y);
  }
  window.NightWorld = Object.freeze({districts,start:0,canWalk,exitAt,entryFor,objectAt,toolsFor});
})();
