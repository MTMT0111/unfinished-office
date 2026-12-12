import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const window={};
runInNewContext(readFileSync(new URL('../public/night-block/world.js',import.meta.url),'utf8'),{window});
const world=window.NightWorld;
const dirs={up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
const opposite={up:'down',down:'up',left:'right',right:'left'};
const locationKey=(id,x,y)=>id+':'+x+','+y;
const initial={district:0,bridge:'south',lightRow:null,tools:[],cleared:[],collected:[]};
const fixedKinds=['crate','tree','vent','bollard','grass','parasol','kiosk'];
const knownKinds=new Set([...fixedKinds,'vine','rubble','gate','hammer','shears','fuse','relic']);

test('the street atlas has thirty distinct layouts, ten environments and return passages',()=>{
  assert.equal(world.districts.length,30);
  assert.equal(new Set(world.districts.map(d=>d.biome)).size,10);
  assert.equal(new Set(world.districts.map(d=>JSON.stringify(d.objects))).size,30);
  for(const d of world.districts){
    const seen=new Set();
    for(const obj of d.objects){
      assert(knownKinds.has(obj.kind));
      assert.equal(world.objectAt(d.id,obj),obj);
      const key=locationKey(d.id,obj.x,obj.y);
      assert(!seen.has(key));seen.add(key);
    }
    for(const [dir,other] of Object.entries(d.exits)){
      const border=world.portalFor(d.id,dir);
      assert.equal(world.exitAt(d.id,border,dir),other);
      assert.equal(world.exitAt(other,world.entryFor(dir,other),opposite[dir]),d.id);
      assert(world.canWalk({...initial,district:d.id},border),'blocked exit at '+d.name+' '+dir);
    }
  }
});

// Search every grid cell, including entering and returning across district boundaries.
// A barrier is removable only when reachable from a neighboring square with its tool.
function explore(tools=[]){
  const queue=[{id:0,x:2,y:4}],visited=new Set(['0:2,4']),cleared=new Set();
  for(let i=0;i<queue.length;i++){
    const pos=queue[i];
    for(const [dir,[dx,dy]] of Object.entries(dirs)){
      let id=pos.id, p={x:pos.x+dx,y:pos.y+dy};
      const target=world.exitAt(id,pos,dir);
      if(target!==null){id=target;p=world.entryFor(dir,id);}
      const key=locationKey(id,p.x,p.y);
      if(visited.has(key))continue;
      const item=world.objectAt(id,p);
      if(item && tools.includes(world.toolsFor[item.kind])) cleared.add(key);
      if(!world.canWalk({...initial,district:id,cleared:[...cleared]},p))continue;
      visited.add(key);queue.push({id,...p});
    }
  }
  return visited;
}
test('the hammer, shears and fuse open successive tool caches and the sealed archive',()=>{
  const start=explore(),hammer=explore(['hammer']),shears=explore(['hammer','shears']);
  const all=explore(['hammer','shears','fuse']);
  assert(start.has('0:1,5'));
  assert(!start.has('12:7,2'));assert(hammer.has('12:7,2'));
  assert(!hammer.has('11:7,2'));assert(shears.has('11:7,2'));
  assert(!shears.has('16:7,1'));assert(all.has('16:7,1'));
  for(const d of world.districts){
    for(const o of d.objects){
      if(!fixedKinds.includes(o.kind)){
        assert(all.has(locationKey(d.id,o.x,o.y)),'unreachable '+d.name+' '+o.kind+' at '+o.x+','+o.y);
      }
    }
  }
});
test('the quay alone has a moveable crossing and lamp bridge',()=>{
  assert(!world.canWalk(initial,{x:4,y:4}));
  assert(world.canWalk({...initial,lightRow:4},{x:4,y:4}));
  assert(world.canWalk(initial,{x:4,y:5}));
  assert(!world.canWalk({...initial,bridge:'north'},{x:4,y:5}));
  assert(world.canWalk({...initial,bridge:'north'},{x:4,y:1}));
  assert.equal(world.exitAt(0,{x:7,y:3},'right'),null);
  assert(!world.canWalk(initial,{x:9,y:0}));
});

test('the seafront and fair have wider playable streets and two open radio sites',()=>{
  const all=explore();
  for (const d of world.districts.slice(20)) {
    assert.equal(d.width,13); assert.equal(d.height,9);
    assert(world.inside(d.id,{x:12,y:8}));
    assert(!world.inside(d.id,{x:13,y:8}));
    assert([...all].filter(key=>key.startsWith(d.id+':')).length>63);
  }
  for (const [id,x,y] of [[20,7,4],[29,8,4]]) {
    assert.equal(world.objectAt(id,{x,y}),null);
    assert(all.has(locationKey(id,x,y)));
  }
});

// None of the combat anchors may consume a tool cache, radio or exit. Traversal here
// uses no tools, so the first boss can always be fought before the scavenging loop.
test('fires and encounters stand on reachable empty ground with a clear boss approach',()=>{
  const visited=explore(), occupied=new Set();
  const radioAndFishing=['0:3,2','7:5,3','12:3,1','20:7,4','29:8,4','0:3,6','21:12,7','23:5,8'];
  const reserved=new Set([...radioAndFishing,'0:2,3','0:6,1','0:7,5']);
  assert.equal(new Set(world.foes.map(foe=>foe.id)).size,world.foes.length);
  for(const anchor of [...world.fires,...world.foes]){
    const key=locationKey(anchor.district,anchor.x,anchor.y);
    assert(!reserved.has(key)&&!occupied.has(key),'overlapping encounter '+key);
    occupied.add(key);
    assert.equal(world.objectAt(anchor.district,anchor),null,key);
    assert(visited.has(key),'inaccessible encounter '+key);
    for(const dir of Object.keys(dirs))assert.equal(world.exitAt(anchor.district,anchor,dir),null,key);
  }
  const bosses=world.foes.filter(foe=>foe.boss);
  assert.equal(bosses.length,1);
  const boss=bosses[0];
  assert.equal(boss.district,world.districts[0].exits.right);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    assert(world.canWalk({...initial,district:boss.district},{x:boss.x+dx,y:boss.y+dy}));
  }
  assert.equal(locationKey(world.fires[0].district,world.fires[0].x,world.fires[0].y),'0:1,4');
});
