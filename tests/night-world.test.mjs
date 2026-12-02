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
const knownKinds=new Set(['crate','tree','vent','vine','rubble','gate','hammer','shears','fuse','relic']);

test('the street atlas has twenty distinct layouts, eight environments and return passages',()=>{
  assert.equal(world.districts.length,20);
  assert.equal(new Set(world.districts.map(d=>d.biome)).size,8);
  assert.equal(new Set(world.districts.map(d=>JSON.stringify(d.objects))).size,20);
  for(const d of world.districts){
    const seen=new Set();
    for(const obj of d.objects){
      assert(knownKinds.has(obj.kind));
      assert.equal(world.objectAt(d.id,obj),obj);
      const key=locationKey(d.id,obj.x,obj.y);
      assert(!seen.has(key));seen.add(key);
    }
    for(const [dir,other] of Object.entries(d.exits)){
      const border=world.entryFor(opposite[dir]);
      assert.equal(world.exitAt(d.id,border,dir),other);
      assert.equal(world.exitAt(other,world.entryFor(dir),opposite[dir]),d.id);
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
      if(target!==null){id=target;p=world.entryFor(dir);}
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
      if(!['tree','crate','vent'].includes(o.kind)){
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
