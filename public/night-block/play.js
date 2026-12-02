(() => {
  'use strict';
  const world = window.NightWorld, hud = window.NightHUD;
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
  const inside = p => p && Number.isInteger(p.x) && p.x >= 0 && p.x < 9 && Number.isInteger(p.y) && p.y >= 0 && p.y < 7;
  const bank = p => p.x === 3 || p.x === 5;
  const paused = () => document.hidden || atlas.open;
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
      tools:[], visited:[world.start], cleared:[], collected:[]};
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
          !inside(data.player) || !inside(data.ghost) || !Object.hasOwn(directions,data.facing) ||
          !['north','south'].includes(data.bridge) || !Array.isArray(data.dockLamps) ||
          data.dockLamps.length > 2 || !data.dockLamps.every(p => inside(p) && p.x !== 4) ||
          typeof data.kept !== 'boolean' || typeof data.finished !== 'boolean' ||
          !Array.isArray(data.visited) || !data.visited.every(id => Number.isInteger(id) && world.districts[id]) ||
          !data.visited.includes(data.district) || !Array.isArray(data.tools) ||
          !data.tools.every(t => Object.values(required).includes(t)) ||
          ![data.cleared,data.collected].every(list => Array.isArray(list) &&
            list.every(key => typeof key === 'string' && /^\d{1,2}:[0-8],[0-6]$/.test(key)))) return;
      for (const k of fields) state[k] = data[k];
      syncLamps();
      if (!world.canWalk(state,state.player)) Object.assign(state,fresh());
    } catch { /* Storage can be unavailable or from an interrupted save. */ }
  }
  function save() {
    if (!solo) return;
    try { localStorage.setItem(saveKey,JSON.stringify(snapshot())); } catch { /* Storage is optional. */ }
  }
  function remember() {
    history.push(snapshot());
    if (history.length > 240) history.shift();
  }
  restore();

  let movedAt = -Infinity, nextStep = 0, clock = 0, frame = 0, lastDraw = -Infinity;
  let planned = [], arrival = null, tapDirection = null;
  const held = new Map();
  function cancelMovement() {
    held.clear(); tapDirection = null; planned = []; arrival = null;
    clearTimeout(clock); clock = 0;
  }
  function paint(now = performance.now()) {
    state.walk = reduced.matches ? 1 : Math.max(0,Math.min(1,(now-movedAt)/stepMs));
    window.NightArt.draw(canvas,state,reduced.matches ? 0 : now/1000);
  }
  function animate(now) {
    frame = 0;
    if (paused() || reduced.matches) return;
    if (now-lastDraw >= 24) { paint(now); lastDraw = now; }
    frame = requestAnimationFrame(animate);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    if (paused()) { cancelMovement(); return; }
    paint();
    if (!reduced.matches) frame = requestAnimationFrame(animate);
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
    if (state.district === 0) {
      const landmark = landmarks.find(p => distance(p,state.player) <= 1);
      if (landmark) return landmark;
    }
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
    hud.update(state,{action,lamp:canCast()?'cast':lampIndex()>=0?'recall':'lamp',canUndo:history.length>0});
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
    const here = state.player, next = offset(here,dir);
    const dest = world.exitAt(state.district,here,dir);
    nextStep = performance.now()+stepMs;
    if (dest != null) {
      remember();
      state.district = dest;
      state.player = world.entryFor(dir);
      state.ghost = {...state.player};
      if (!state.visited.includes(dest)) state.visited.push(dest);
      state.from = state.player; state.ghostFrom = state.ghost; movedAt = -Infinity;
      state.facing = dir; syncLamps(); collect(); hud.pulse('exit');
    } else if (world.canWalk(state,next)) {
      remember(); state.facing=dir;
      state.ghostFrom = state.ghost; state.from = here;
      state.player = next; state.ghost = here; movedAt = performance.now();
      collect();
    } else {
      state.facing = dir; planned = []; arrival = null;
      hud.pulse('blocked'); refresh(); return;
    }
    save(); refresh();
  }
  function act(hit = target()) {
    if (!hit) { hud.pulse('inspect'); return; }
    if (hit.kind === 'exit') { tapDirection = hit.dir; pump(); return; }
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
    if (!obstacle && !world.canWalk(state,goal)) { hud.pulse('blocked'); return; }
    const queue = [state.player], previous = new Map([[pointKey(state.player),null]]);
    let end = null;
    for (let i=0;i<queue.length;i++) {
      const p = queue[i];
      if (obstacle ? distance(p,goal)===1 : same(p,goal)) { end=p; break; }
      for (const dir of Object.keys(directions)) {
        const next = offset(p,dir), key=pointKey(next);
        if (!previous.has(key) && world.canWalk(state,next)) {
          previous.set(key,{p,dir}); queue.push(next);
        }
      }
    }
    if (!end) { hud.pulse('blocked'); return; }
    for (let back=previous.get(pointKey(end)); back; back=previous.get(pointKey(back.p))) planned.unshift(back.dir);
    const exit = exitDirection(goal);
    if (exit) planned.push(exit);
    else arrival = obstacle || (state.district === 0 && landmarks.find(p => same(p,goal))) || null;
    pump();
  }
  function toggleLamp() {
    if (state.district !== 0) return;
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
    const previous = history.pop();
    if (!previous) return;
    Object.assign(state,previous);
    state.from=state.player; state.ghostFrom=state.ghost; movedAt=-Infinity;
    save(); refresh();
  }
  function action(fn) {
    if (paused()) return;
    cancelMovement(); fn();
  }
  for (const [id,fn] of [['interact',act],['lamp',toggleLamp],['undo',undo]]) {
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
      const fn = {e:act,l:toggleLamp,z:undo}[key];
      if (typeof fn === 'function' && !event.repeat) { event.preventDefault(); action(fn); }
    }
  });
  document.addEventListener('keyup',e => release('key'+e.key.toLowerCase()));
  canvas.addEventListener('click',e => {
    const cell=window.NightArt.cellAt(canvas,e.clientX,e.clientY);
    if (cell && !paused()) routeTo(cell);
  });
  new MutationObserver(visibility).observe(atlas,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener('change',visibility);
  window.addEventListener('blur',cancelMovement);
  window.addEventListener('pagehide',() => { cancelMovement(); cancelAnimationFrame(frame); });
  window.addEventListener('pageshow',visibility);
  window.addEventListener('night-reset',() => {
    cancelMovement(); history.length=0; movedAt=-Infinity; nextStep=0;
    Object.assign(state,fresh()); state.from=state.player; state.ghostFrom=state.ghost;
    if (solo) try { localStorage.removeItem(saveKey); } catch { /* Optional storage. */ }
    refresh();
  });
  refresh(); visibility();
})();
