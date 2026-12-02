(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('street');
  const dialog = byId('letter');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sample = {
    name: '天气 App · 内置样例',
    excerpt: '已完成：城市输入界面和静态天气卡片。',
    source: '内置天气 App 样例 · README.md',
  };

  function projectPacket() {
    try {
      if (location.hash === '#from-office' && window.opener) {
        const packet = window.opener.takeNightBlockPacket(window);
        if (packet && ['name', 'excerpt', 'source'].every(k => typeof packet[k] === 'string')) {
          return {name: packet.name, excerpt: packet.excerpt, source: packet.source};
        }
      }
    } catch {
      // A standalone copy or a closed office still has the bundled project.
    } finally {
      window.opener = null;
    }
    return sample;
  }

  const packet = projectPacket();
  const landmarks = [
    {x: 2, y: 3, key: 'wheel', label: '手摇机'},
    {x: 6, y: 1, key: 'press', label: '印刷亭'},
    {x: 7, y: 5, key: 'station', label: '末班站台'},
  ];
  const directions = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]};
  const state = {
    name: packet.name, player: {x: 2, y: 4}, ghost: {x: 1, y: 4}, bridge: 'south',
    lamps: [], lightRow: null, kept: false, finished: false, walk: 1,
  };
  const undoStack = [];
  let routeTimer = 0;
  let frame = 0;
  let movedAt = -Infinity;
  let lastDraw = -Infinity;
  let slip = '';
  const stepMs = 124;
  const same = (a, b) => a.x === b.x && a.y === b.y;
  const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const fixedRow = () => state.bridge === 'north' ? 1 : 5;
  const onLamp = () => state.lamps.findIndex(lamp => same(lamp, state.player));
  const isBank = p => p.x === 3 || p.x === 5;
  const canCast = () => isBank(state.player) && onLamp() !== -1 && state.lamps.length === 1;
  const site = () => landmarks.find(p => distance(p, state.player) <= 1);
  const say = text => { byId('status').textContent = text; };
  const rowName = () => state.bridge === 'north' ? '北' : '南';

  function syncLight() {
    const [a, b] = state.lamps;
    state.lightRow = a && b && a.y === b.y && isBank(a) && isBank(b) && a.x !== b.x ? a.y : null;
  }
  function canWalk(p) {
    return p.x >= 0 && p.x < 9 && p.y >= 0 && p.y < 7 &&
      (p.x !== 4 || p.y === fixedRow() || p.y === state.lightRow);
  }
  function remember() {
    undoStack.push({
      player: {...state.player}, ghost: {...state.ghost}, bridge: state.bridge,
      lamps: state.lamps.map(lamp => ({...lamp})), kept: state.kept, finished: state.finished,
    });
    if (undoStack.length > 240) undoStack.shift();
  }
  function stopRoute() {
    clearTimeout(routeTimer);
    routeTimer = 0;
  }
  function paint(now = performance.now()) {
    state.walk = motion.matches ? 1 : Math.min(1, (now - movedAt) / stepMs);
    window.NightArt.draw(canvas, state, motion.matches ? 0 : now / 1000);
  }
  function animate(now) {
    frame = 0;
    if (document.hidden || motion.matches || dialog.open) return;
    if (now - lastDraw >= 30) {
      paint(now);
      lastDraw = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (document.hidden || dialog.open) {
      stopRoute();
      return;
    }
    paint();
    if (!motion.matches) frame = requestAnimationFrame(animate);
  }
  function refresh() {
    syncLight();
    const near = site();
    const nearbyAction = {wheel: '转动街桥', press: state.kept ? '重读原文' : '查看原文', station: state.finished ? '看寄件回执' : '走近末班车'};
    byId('objective').textContent = state.finished ? '信已寄出，街上的灯由你安放。' :
      state.kept ? '把印好的这一页送到末班站台。' : '穿过断街，去印刷亭取一页项目原文。';
    const interact = byId('interact');
    interact.textContent = near ? nearbyAction[near.key] : '查看附近';
    const lamp = byId('lamp');
    lamp.textContent = canCast() ? '隔岸投灯' : onLamp() !== -1 ? '收回路灯' : '放下路灯';
    byId('lamp-count').textContent = (2 - state.lamps.length) + ' / 2';
    byId('undo').disabled = undoStack.length === 0;
    canvas.setAttribute('aria-label', '末班街区，第' + (state.player.x + 1) + '列第' + (state.player.y + 1) + '行。' +
      (near ? '附近有' + near.label + '。' : '') + '街桥在' + rowName() + '侧。');
    paint();
  }
  function moveTo(next) {
    const prevSite = site();
    if (!canWalk(next)) {
      say(next.x === 4 ? '前面的路断了。沿桥过去，或在岸边立灯，再把第二盏投到对岸。' : '路在这里转了个弯。');
      return;
    }
    remember();
    state.ghostFrom = state.ghost;
    state.from = state.player;
    state.ghost = state.player;
    state.player = next;
    movedAt = performance.now();
    const near = site();
    if (near && near !== prevSite) {
      say(({wheel:'手柄上刻着南、北两个方向。', press:'铁皮亭内还有一张留给你的印样。', station:state.finished?'末班车停在灯下。':'站台的收件窗亮着。'})[near.key]);
    } else if (isBank(next) && !isBank(state.from) && !state.lamps.length) {
      say('你站在沟边。立起路灯，再向对岸投灯，可以铺出自己的路。');
    }
    refresh();
  }
  function step(key) {
    stopRoute();
    const [dx,dy] = directions[key];
    moveTo({x: state.player.x + dx, y: state.player.y + dy});
  }
  function routeTo(goal) {
    stopRoute();
    if (same(goal, state.player)) {
      if (site()) interact();
      return;
    }
    const cellKey = p => p.y * 9 + p.x;
    const queue = [state.player];
    const parents = new Map([[cellKey(state.player), null]]);
    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      if (same(current, goal)) break;
      for (const [dx,dy] of Object.values(directions)) {
        const next = {x:current.x+dx, y:current.y+dy};
        if (canWalk(next) && !parents.has(cellKey(next))) {
          parents.set(cellKey(next), current);
          queue.push(next);
        }
      }
    }
    if (!canWalk(goal) || !parents.has(cellKey(goal))) {
      say('这里是断街。对齐两岸的灯，或者去手摇机挪动街桥。');
      return;
    }
    const path = [];
    for (let p = goal; !same(p, state.player); p = parents.get(cellKey(p))) path.push(p);
    const go = () => {
      moveTo(path.pop());
      if (path.length) routeTimer = setTimeout(go, stepMs);
      else routeTimer = 0;
    };
    go();
  }
  function toggleLamp() {
    stopRoute();
    const here = onLamp();
    if (canCast()) {
      remember();
      state.lamps.push({x: 8 - state.player.x, y: state.player.y});
      say('对岸接住了灯。两束光把断开的街面接了起来。');
    } else if (here !== -1) {
      remember();
      state.lamps.splice(here, 1);
      syncLight();
      if (!canWalk(state.ghost)) {
        state.ghost = {...state.player};
        state.ghostFrom = state.ghost;
      }
      say('路灯收回了，可以换个位置安放。');
    } else if (state.lamps.length < 2) {
      if (state.player.x === 4) { say('脚下是移动的桥，把灯放在岸上吧。'); return; }
      remember();
      state.lamps.push({...state.player});
      say(canCast() ? '灯照向对岸，可以在这里投出第二盏灯。' : '街角亮了。走回来还能把灯收起。');
    } else {
      say('两盏灯都在街上。走回灯脚可以收起一盏。');
    }
    refresh();
  }
  function openSlip(kind) {
    slip = kind;
    byId('letter-title').textContent = kind === 'press' ? '印刷亭的项目留页' : state.finished ? '末班车寄件回执' : '末班车寄件单';
    byId('excerpt').textContent = packet.excerpt;
    byId('source').textContent = packet.source;
    byId('letter-note').textContent = kind === 'press' ? '印纸边缘还带着一点余温。' :
      (state.finished ? '已寄出 · ' : '同行项目 · ') + packet.name;
    const seal = byId('seal');
    seal.hidden = kind === 'press' ? state.kept : state.finished;
    seal.textContent = kind === 'press' ? '收下这一页' : '寄出留页';
    dialog.showModal();
    visibility();
    (seal.hidden ? byId('close-letter') : seal).focus();
  }
  function interact() {
    stopRoute();
    const near = site();
    if (!near) {
      const closest = [...landmarks].sort((a, b) => distance(a,state.player)-distance(b,state.player))[0];
      say('最近的是' + closest.label + '，走到它旁边就可以互动。');
      return;
    }
    if (near.key === 'wheel') {
      remember();
      state.bridge = state.bridge === 'north' ? 'south' : 'north';
      say('手柄卡入' + rowName() + '档，整段街桥沿着裂沟滑过去了。');
      refresh();
    } else if (near.key === 'station' && !state.kept) {
      say('车还在等。先去沿街的印刷亭取回一页原文。');
    } else openSlip(near.key);
  }
  function undo() {
    stopRoute();
    const previous = undoStack.pop();
    if (!previous) return;
    Object.assign(state, previous);
    state.from = state.player;
    state.ghostFrom = state.ghost;
    movedAt = -Infinity;
    say('退回上一步了。');
    refresh();
  }
  byId('seal').addEventListener('click', () => {
    if (byId('seal').hidden) return;
    remember();
    if (slip === 'press') {
      state.kept = true;
      say('这一页已经收好。末班站台的候车灯亮了。');
    } else {
      state.finished = true;
      say('留页随末班车寄出。还能回看回执，或陪伙伴再逛一会儿。');
    }
    refresh();
    dialog.close();
  });
  byId('close-letter').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', visibility);
  byId('interact').addEventListener('click', interact);
  byId('lamp').addEventListener('click', toggleLamp);
  byId('undo').addEventListener('click', undo);
  for (const button of document.querySelectorAll('[data-move]')) {
    button.addEventListener('click', () => step(button.dataset.move));
  }
  const keys = {w:'up', arrowup:'up', s:'down', arrowdown:'down', a:'left', arrowleft:'left', d:'right', arrowright:'right'};
  document.addEventListener('keydown', event => {
    if (dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (keys[key]) { event.preventDefault(); step(keys[key]); return; }
    const action = {e:interact, l:toggleLamp, z:undo}[key];
    if (action) { event.preventDefault(); if (!event.repeat) action(); }
  });
  canvas.addEventListener('click', event => {
    const p = window.NightArt.cellAt(canvas, event.clientX, event.clientY);
    if (p) routeTo(p);
  });
  document.addEventListener('visibilitychange', visibility);
  motion.addEventListener('change', visibility);
  window.addEventListener('pagehide', () => { stopRoute(); cancelAnimationFrame(frame); });
  window.addEventListener('pageshow', visibility);
  byId('project').textContent = packet.name;
  say('伙伴在等你。点街面走动，旁边的手摇机可以移动街桥。');
  refresh();
  visibility();
})();
