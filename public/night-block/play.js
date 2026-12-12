(() => {
  'use strict';
  const world = window.NightWorld, hud = window.NightHUD, signal = window.NightSignal;
  const fishing = window.NightFishing;
  const activitySites = [...signal.stations.map(s=>({...s,kind:'signal'})), ...fishing.spots.map(s=>({...s,kind:'fish'}))];
  const canvas = document.getElementById('street'), atlas = document.getElementById('atlas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const directions = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
  const keys = {w:'up', arrowup:'up', s:'down', arrowdown:'down', a:'left', arrowleft:'left', d:'right', arrowright:'right'};
  const required = {rubble:'hammer', vine:'shears', gate:'fuse'};
  const pickups = ['hammer','shears','fuse','relic'];
  const landmarks = [{x:2,y:3,kind:'wheel'}, {x:6,y:1,kind:'press'}, {x:7,y:5,kind:'station'}];
  const stepMs = 380;
  const same = (a,b) => a.x === b.x && a.y === b.y;
  const distance = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);
  const pointKey = p => p.x + ',' + p.y;
  const objectKey = (district,p) => district + ':' + pointKey(p);
  const bank = p => p.x === 3 || p.x === 5;
  const paused = () => document.hidden || atlas.open || radioConsole.open || fishPanel.open;
  const solo = location.hash !== '#from-office';
  const saveKey = 'unfinished-night-world-v1';
  const packet = (() => {
    try {
      if (!solo && window.opener) {
        const data = window.opener.takeNightBlockPacket(window);
        if (data && ['name','source','excerpt'].every(k => typeof data[k] === 'string')) return data;
      }
    } catch { /* The office may have closed before the street loaded. */ }
    finally { window.opener = null; }
    return {name:'天气 App', source:'内置样例 · README.md', excerpt:'已完成：城市输入界面和静态天气卡片。'};
  })();

  function fresh() {
    return {district:world.start, player:{x:2,y:4}, ghost:{x:1,y:4}, facing:'down',
      bridge:'south', dockLamps:[], kept:false, finished:false,
      tools:[], visited:[world.start], cleared:[], collected:[], signals:{}, catchBook:{},souls:window.NightSouls.fresh()};
  }
  const state = Object.assign(fresh(), {name:packet.name, lamps:[], lightRow:null, walk:1});
  const fields = Object.keys(fresh());
  const history = [];
  function snapshot() {
    return structuredClone(Object.fromEntries(fields.map(k => [k,state[k]])));
  }
  function syncLamps() {
    state.lamps = state.district === 0 ? state.dockLamps : [];
    const [a,b] = state.lamps;
    state.lightRow = a && b && bank(a) && bank(b) && a.x !== b.x && a.y === b.y ? a.y : null;
  }
  function restore() {
    if (!solo) return;
    try {
      const data = JSON.parse(localStorage.getItem(saveKey));
      if (!data || !Number.isInteger(data.district) || !world.districts[data.district] ||
          !world.inside(data.district,data.player) || !world.inside(data.district,data.ghost) || !Object.hasOwn(directions,data.facing) ||
          !['north','south'].includes(data.bridge) || !Array.isArray(data.dockLamps) ||
          data.dockLamps.length > 2 || !data.dockLamps.every(p => world.inside(0,p) && p.x !== 4) ||
          typeof data.kept !== 'boolean' || typeof data.finished !== 'boolean' ||
          !Array.isArray(data.visited) || !data.visited.every(id => Number.isInteger(id) && world.districts[id]) ||
          !data.visited.includes(data.district) || !Array.isArray(data.tools) ||
          !data.tools.every(t => Object.values(required).includes(t)) ||
          ![data.cleared,data.collected].every(list => Array.isArray(list) &&
            list.every(validObjectKey))) return;
      data.signals=signal.readSave(data.signals);
      data.catchBook=fishing.readBook(data.catchBook);
      data.souls=window.NightSouls.readSave(data.souls);
      for (const k of fields) state[k] = data[k];
      syncLamps();
      if (!world.canWalk(state,state.player)) Object.assign(state,fresh());
    } catch { /* Storage can be unavailable or from an interrupted save. */ }
  }
  function validObjectKey(key) {
    if(typeof key!=='string')return false;
    const parts=/^(\d+):(\d+),(\d+)$/.exec(key);
    return !!parts && world.inside(Number(parts[1]),{x:Number(parts[2]),y:Number(parts[3])});
  }
  function save() {
    if (!solo) return;
    try { localStorage.setItem(saveKey,JSON.stringify(snapshot())); } catch { /* Storage is optional. */ }
  }
  function remember() {
    if(combat.engaged())return;
    history.push(snapshot());
    if (history.length > 240) history.shift();
  }
  restore();

  let movedAt = -Infinity, nextStep = 0, clock = 0, frame = 0, lastDraw = -Infinity;
  let planned = [], arrival = null, tapDirection = null;
  const held = new Map();
  const fishPanel=fishing.create({
    state,closed:visibility,
    caught(spot){
      remember();
      state.catchBook[spot.fish]=Math.min(Number.MAX_SAFE_INTEGER,(state.catchBook[spot.fish]||0)+1);
      save();refresh();hud.pulse('fish');
    },
  });
  const radioConsole = signal.createConsole({
    state, closed:visibility,
    turn(station,i) {
      remember();
      const values = state.signals[station.district] || [0,0,0];
      values[i]=(values[i]+1)%6;
      state.signals[station.district]=values;
      save();refresh();
      if(signal.isTuned(station,state.signals))hud.pulse('signal');
    },
    travel(station) {
      remember();cancelMovement();
      state.district=station.district;state.player={x:station.x,y:station.y};
      if(!state.visited.includes(station.district))state.visited.push(station.district);
      state.ghost={...state.player};state.from=state.player;state.ghostFrom=state.ghost;
      state.facing='down';movedAt=-Infinity;nextStep=0;
      save();refresh();hud.pulse('signal');
      hud.announce('已抵达'+world.districts[state.district].name+'电台。');
    },
  });
  const combat=window.NightSouls.create({
    state,solo,
    commit(barrier){
      if(barrier){history.length=0;document.getElementById('undo').disabled=true;}
      save();
    },
    notify(kind){
      if(kind==='hurt'||kind==='death')cancelMovement();
      hud.combatCue(kind);window.NightSound.effect(kind);
    },
    relocate(fire){
      cancelMovement();state.district=fire.district;state.player={x:fire.x,y:fire.y};state.ghost={...state.player};
      state.from=state.player;state.ghostFrom=state.ghost;state.facing='down';movedAt=-Infinity;nextStep=0;
      if(!state.visited.includes(fire.district))state.visited.push(fire.district);
      syncLamps();
    },
    onRoll(tile){
      state.from=state.player;state.ghostFrom=state.ghost;state.ghost=state.player;state.player=tile;
      movedAt=performance.now();nextStep=movedAt+460;collect();
    },
  });
  function cancelMovement() {
    held.clear(); tapDirection = null; planned = []; arrival = null;
    clearTimeout(clock); clock = 0;
  }
  function paint(now = performance.now()) {
    state.walk = reduced.matches ? 1 : Math.max(0,Math.min(1,(now-movedAt)/stepMs));
    const combatView=combat.view(),foe=combatView.enemies[0];
    const windup=foe?.phase==='windup'?Math.floor(foe.progress*10):0;
    const threatened=combatView.danger.some(p=>same(p,state.player));
    const combatKey=[combatView.hero,foe?.id,foe?.phase,foe?.hp,foe?.x,foe?.y,windup,Number(threatened)].join('/');
    if(canvas.dataset.combat!==combatKey)canvas.dataset.combat=combatKey;
    window.NightArt.draw(canvas,state,reduced.matches ? 0 : now/1000);
  }
  function animate(now) {
    frame = 0;
    if (paused()) return;
    const before=state.district+':'+pointKey(state.player);
    combat.tick(now);
    if(before!==state.district+':'+pointKey(state.player))refresh();
    if (now-lastDraw >= (reduced.matches?100:24)) { paint(now); lastDraw = now; }
    frame = requestAnimationFrame(animate);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    combat.pause();
    if (paused()) { cancelMovement(); return; }
    paint();
    frame = requestAnimationFrame(animate);
  }
  function offset(p,dir) {
    const [x,y] = directions[dir]; return {x:p.x+x,y:p.y+y};
  }
  function exitDirection(p) {
    return Object.keys(world.districts[state.district].exits).find(dir =>
      world.exitAt(state.district,p,dir) != null);
  }
  function nearbyObstacle(point) {
    const object = world.objectAt(state.district,point);
    return object && required[object.kind] && !state.cleared.includes(objectKey(state.district,object)) ? object : null;
  }
  function target() {
    const front = offset(state.player,state.facing);
    const faced = nearbyObstacle(front);
    if (faced) return faced;
    const exit = exitDirection(state.player);
    if (exit) return {kind:'exit',dir:exit};
    const site=activitySites.find(p => p.district===state.district && distance(p,state.player)<=1);
    if (site) return site;
    if (state.district === 0) {
      const landmark = landmarks.find(p => distance(p,state.player) <= 1);
      if (landmark) return landmark;
    }
    const fire=combat.fire();
    if(fire&&distance(fire,state.player)<=1)return {...fire,kind:'bonfire'};
    for (const dir of Object.keys(directions)) {
      const obstacle = nearbyObstacle(offset(state.player,dir));
      if (obstacle) return obstacle;
    }
    return null;
  }
  const lampIndex = () => state.lamps.findIndex(p => same(state.player,p));
  const canCast = () => bank(state.player) && lampIndex() >= 0 && state.lamps.length === 1;
  function refresh() {
    syncLamps();
    const hit = target();
    let action = hit?.kind || 'inspect';
    if (required[action]) action = state.tools.includes(required[action]) ? required[action] : 'blocked';
    if (action === 'station' && !state.kept) action = 'blocked';
    if ((action === 'station' && state.finished) || (action === 'press' && state.kept)) action = 'done';
    hud.update(state,{action,lamp:canCast()?'cast':lampIndex()>=0?'recall':'lamp',canUndo:!combat.engaged()&&history.length>0});
    const area = world.districts[state.district];
    canvas.setAttribute('aria-label',area.name+'，第'+(state.player.x+1)+'列第'+(state.player.y+1)+'行。同行项目：'+packet.name);
    Object.assign(canvas.dataset,{district:state.district,playerX:state.player.x,playerY:state.player.y,
      bridge:state.bridge,lightRow:state.lightRow??'',action,kept:state.kept,finished:state.finished});
    paint();
  }
  function collect() {
    const obj = world.objectAt(state.district,state.player);
    if (!obj || !pickups.includes(obj.kind)) return;
    const key = objectKey(state.district,obj);
    if (state.collected.includes(key)) return;
    state.collected.push(key);
    if (obj.kind !== 'relic' && !state.tools.includes(obj.kind)) state.tools.push(obj.kind);
    hud.pulse(obj.kind);
  }
  function attempt(dir) {
    if(combat.locked()){planned=[];arrival=null;return;}
    const here = state.player, next = offset(here,dir);
    const dest = world.exitAt(state.district,here,dir);
    nextStep = performance.now()+stepMs;
    if (dest != null) {
      remember();
      state.district = dest;
      state.player = world.entryFor(dir,dest);
      state.ghost = {...state.player};
      if (!state.visited.includes(dest)) state.visited.push(dest);
      state.from = state.player; state.ghostFrom = state.ghost; movedAt = -Infinity;
      state.facing = dir; syncLamps(); collect(); hud.pulse('exit');
    } else if (world.canWalk(state,next)&&!combat.blocks(next)) {
      remember(); state.facing=dir;
      state.ghostFrom = state.ghost; state.from = here;
      state.player = next; state.ghost = here; movedAt = performance.now();
      collect();
    } else {
      state.facing = dir; planned = []; arrival = null;
      hud.pulse('blocked'); refresh(); return;
    }
    combat.recover();save(); refresh();
  }
  function act(hit = target()) {
    if(combat.locked())return;
    if (!hit) { hud.pulse('inspect'); return; }
    if(hit.kind==='foe'){
      const foe=state.combatView.enemies.find(e=>e.id===hit.id);
      if(foe&&distance(state.player,foe)<=1){combat.attack();refresh();}
      return;
    }
    if(hit.kind==='bonfire'){combat.rest(hit);refresh();return;}
    if (hit.kind === 'exit') { tapDirection = hit.dir; pump(); return; }
    if(hit.kind === 'fish'){
      if(hit.district===state.district && distance(hit,state.player)<=1){
        cancelMovement();fishPanel.show(hit);visibility();
      }
      return;
    }
    if (hit.kind === 'signal') {
      const station=signal.stations.find(s=>s.district===state.district);
      if(station && distance(station,state.player)<=1){
        cancelMovement();radioConsole.show(station);visibility();
      }
      return;
    }
    const tool = required[hit.kind];
    if (tool) {
      if (!state.tools.includes(tool)) { hud.pulse('blocked'); return; }
      remember(); state.cleared.push(objectKey(state.district,hit)); hud.pulse(tool);
    } else if (hit.kind === 'wheel') {
      remember(); state.bridge = state.bridge === 'south'?'north':'south'; hud.pulse('wheel');
    } else if (hit.kind === 'press') {
      if (!state.kept) { remember(); state.kept = true; }
      hud.pulse('press'); hud.announce(packet.excerpt+'。'+packet.source);
    } else if (hit.kind === 'station') {
      if (!state.kept) { hud.pulse('blocked'); return; }
      if (!state.finished) { remember(); state.finished = true; }
      hud.pulse('done'); hud.announce(packet.name+'的留页已寄出。');
    }
    save(); refresh();
  }
  function pump() {
    clearTimeout(clock); clock = 0;
    if (paused()) { cancelMovement(); return; }
    const dir = tapDirection || [...held.values()].at(-1) || planned[0];
    if (!dir && !arrival) return;
    const delay = nextStep-performance.now();
    if (delay > 0) { clock = setTimeout(pump,Math.ceil(delay)); return; }
    if (dir) {
      if (!tapDirection && !held.size) planned.shift();
      tapDirection = null; attempt(dir);
      if (held.size || planned.length || arrival) clock = setTimeout(pump,stepMs);
    } else {
      const hit = arrival; arrival = null; act(hit);
    }
  }
  function press(id,dir) {
    if (paused()) return;
    planned = []; arrival = null;
    held.delete(id); held.set(id,dir); tapDirection = dir; pump();
  }
  function release(id) {
    held.delete(id);
  }
  function routeTo(goal) {
    cancelMovement();
    const obstacle = nearbyObstacle(goal);
    const foe=state.combatView?.enemies.find(e=>same(e,goal));
    const adjacent=!!(foe||obstacle);
    if (!adjacent && !world.canWalk(state,goal)) { hud.pulse('blocked'); return; }
    const queue = [state.player], previous = new Map([[pointKey(state.player),null]]);
    let end = null;
    for (let i=0;i<queue.length;i++) {
      const p = queue[i];
      if (adjacent ? distance(p,goal)===1 : same(p,goal)) { end=p; break; }
      for (const dir of Object.keys(directions)) {
        const next = offset(p,dir), key=pointKey(next);
        if (!previous.has(key) && world.canWalk(state,next)&&!combat.blocks(next)) {
          previous.set(key,{p,dir}); queue.push(next);
        }
      }
    }
    if (!end) { hud.pulse('blocked'); return; }
    for (let back=previous.get(pointKey(end)); back; back=previous.get(pointKey(back.p))) planned.unshift(back.dir);
    const exit = exitDirection(goal);
    if(foe)arrival={kind:'foe',id:foe.id};
    else if (exit) planned.push(exit);
    else {
      const site=activitySites.find(s=>s.district===state.district && same(s,goal));
      const fire=combat.fire();
      arrival = obstacle || site || (fire&&same(fire,goal)&&{...fire,kind:'bonfire'}) ||
        (state.district === 0 && landmarks.find(p => same(p,goal))) || null;
    }
    pump();
  }
  function toggleLamp() {
    if (state.district !== 0||combat.locked()) return;
    const i = lampIndex();
    if (canCast()) {
      remember(); state.dockLamps.push({x:8-state.player.x,y:state.player.y});
    } else if (i !== -1) { remember(); state.dockLamps.splice(i,1); }
    else if (state.dockLamps.length < 2 && state.player.x !== 4) { remember(); state.dockLamps.push({...state.player}); }
    else { hud.pulse('blocked'); return; }
    syncLamps();
    if (!world.canWalk(state,state.ghost)) { state.ghost={...state.player}; state.ghostFrom=state.ghost; }
    hud.pulse('lamp'); save(); refresh();
  }
  function undo() {
    if(combat.engaged()||combat.locked())return;
    const previous = history.pop();
    if (!previous) return;
    Object.assign(state,previous,{souls:state.souls});
    state.from=state.player; state.ghostFrom=state.ghost; movedAt=-Infinity;
    save(); refresh();
  }
  function action(fn) {
    if (paused()) return;
    cancelMovement(); fn();
  }
  const attack=()=>{combat.attack();refresh();},dodge=()=>{combat.dodge();refresh();},upgrade=()=>{combat.upgrade();refresh();};
  for (const [id,fn] of [['interact',act],['lamp',toggleLamp],['undo',undo],['attack',attack],['dodge',dodge],['upgrade',upgrade]]) {
    document.getElementById(id).addEventListener('click',() => action(fn));
  }
  for (const button of document.querySelectorAll('[data-move]')) {
    button.addEventListener('pointerdown',event => {
      if (event.button !== 0) return;
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      press('pointer'+event.pointerId,button.dataset.move);
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) {
      button.addEventListener(event,e => release('pointer'+e.pointerId));
    }
    button.addEventListener('click',e => {
      if (e.detail === 0 && !paused()) { cancelMovement(); tapDirection=button.dataset.move; pump(); }
    });
  }
  document.addEventListener('keydown',event => {
    if (paused() || event.altKey || event.ctrlKey || event.metaKey) return;
    const key=event.key.toLowerCase();
    if (Object.hasOwn(keys,key)) {
      event.preventDefault(); if (!event.repeat) press('key'+key,keys[key]);
    } else {
      const fn = {e:act,l:toggleLamp,z:undo,j:attack,' ':dodge,k:dodge,r:upgrade}[key];
      if (typeof fn === 'function' && !event.repeat) { event.preventDefault(); action(fn); }
    }
  });
  document.addEventListener('keyup',e => release('key'+e.key.toLowerCase()));
  canvas.addEventListener('click',e => {
    if(paused()||combat.locked())return;
    const fire=combat.fire();
    if(fire){
      const b=canvas.getBoundingClientRect(),[x,y]=window.NightArt.project(world.districts[state.district],fire.x,fire.y);
      const dx=(e.clientX-b.left)*canvas.width/b.width-x,dy=(e.clientY-b.top)*canvas.height/b.height-y;
      if(Math.abs(dx)<=9&&dy>=-17&&dy<=1){routeTo(fire);return;}
    }
    for(const site of activitySites){
      if(site.district!==state.district)continue;
      const bounds=canvas.getBoundingClientRect();
      const [x,y]=window.NightArt.project(world.districts[state.district],site.x,site.y);
      const dx=(e.clientX-bounds.left)*canvas.width/bounds.width-x;
      const dy=(e.clientY-bounds.top)*canvas.height/bounds.height-y;
      const height=site.kind==='fish'?22:33;
      if(Math.abs(dx)<=10 && dy>=-height && dy<=1){routeTo(site);return;}
    }
    const cell=window.NightArt.cellAt(canvas,e.clientX,e.clientY);
    const b=canvas.getBoundingClientRect();
    for(const foe of state.combatView.enemies){
      const [x,y]=window.NightArt.project(world.districts[state.district],foe.x,foe.y);
      const dx=(e.clientX-b.left)*canvas.width/b.width-x,dy=(e.clientY-b.top)*canvas.height/b.height-y;
      if(Math.abs(dx)<=(foe.boss?14:7)&&dy<=0&&dy>=-(foe.boss?40:22)){
        routeTo(foe);return;
      }
    }
    if (cell) routeTo(cell);
  });
  new MutationObserver(visibility).observe(atlas,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener('change',visibility);
  window.addEventListener('blur',cancelMovement);
  window.addEventListener('pagehide',() => { cancelMovement(); cancelAnimationFrame(frame); });
  window.addEventListener('pageshow',visibility);
  window.addEventListener('night-reset',() => {
    cancelMovement(); history.length=0; movedAt=-Infinity; nextStep=0;
    Object.assign(state,fresh());combat.reset();state.from=state.player; state.ghostFrom=state.ghost;
    if (solo) try { localStorage.removeItem(saveKey); } catch { /* Optional storage. */ }
    refresh();
  });
  refresh(); visibility();
})();
