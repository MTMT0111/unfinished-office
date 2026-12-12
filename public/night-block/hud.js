(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const {districts} = window.NightWorld;
  const bossSite = window.NightWorld.foes.find(foe=>foe.boss);
  const restAreas = new Set(window.NightWorld.fires.map(fire=>fire.district));
  const cols = 1 + Math.max(...districts.map(d => d.col));
  const rows = 1 + Math.max(...districts.map(d => d.row));
  const {paint} = window.NightIcon;
  const street = byId('street'), atlas = byId('atlas');
  const tones = {dock:'#75c8bd',market:'#eaa26f',factory:'#da9277',garden:'#a4cb83',rail:'#c8ac80',rooftop:'#c2b5db',canal:'#85cbd3',archive:'#d3b086'};
  const labels = {wheel:'转动街桥',press:'收取留页',station:'寄出留页',done:'寄件回执',hammer:'敲开碎石',shears:'剪开藤蔓',fuse:'接通电门',blocked:'缺少工具',inspect:'查看附近',exit:'进入相邻区域',lamp:'放下路灯',cast:'向对岸投灯',recall:'收回路灯',relic:'纪念物',packet:'项目留页'};
  Object.assign(tones,{coast:'#8bd8d1',fair:'#f1aaa1'});
  labels.signal='使用夜航电台';
  labels.fish='在水边垂钓';
  labels.bonfire='在篝火休息';
  document.querySelectorAll('[data-icon]').forEach(node=>paint(node,node.dataset.icon));
  const mini = byId('mini-map'), sectors = byId('sectors');
  for(const el of [mini,sectors]){
    el.style.setProperty('--cols',cols);
    el.style.setProperty('--rows',rows);
  }
  const connections = [];
  let destination = null, lastState, mapped = '';
  const searchRoute = (from, to) => {
    if(to === null || from === to) return [];
    const queue = [from], parent = new Map([[from,null]]);
    for(let i=0;i<queue.length;i++){
      for(const next of Object.values(districts[queue[i]].exits)){
        if(parent.has(next))continue;
        parent.set(next,queue[i]);
        if(next === to){
          const path = [to];
          while(path[0] !== from)path.unshift(parent.get(path[0]));
          return path;
        }
        queue.push(next);
      }
    }
    return [];
  };
  const tiles = new Map(), dots = new Map(), inventory = new Map();
  const ns = 'http://www.w3.org/2000/svg';
  const links = document.createElementNS(ns,'svg');
  links.classList.add('links');
  links.setAttribute('viewBox',`0 0 ${cols * 2} ${rows * 2}`);
  links.setAttribute('preserveAspectRatio','none');
  sectors.append(links);
  for(const district of districts){
    const tile=document.createElement('button'), dot=document.createElement('i');
    tile.className='sector';
    tile.type='button';
    tile.dataset.district=String(district.id);
    tile.addEventListener('click',()=>{
      destination = district.id === lastState.district || district.id === destination ? null : district.id;
      updateMap(lastState);
      atlas.close();
    });
    tile.style.setProperty('--tone',tones[district.biome]);
    for(const el of [dot,tile]){
      el.style.gridColumn=String(district.col+1);
      el.style.gridRow=String(district.row+1);
    }
    sectors.append(tile);mini.append(dot);
    tiles.set(district.id,tile);dots.set(district.id,dot);
    for(const neighbor of Object.values(district.exits)){
      if(neighbor<=district.id)continue;
      const next=districts[neighbor], line=document.createElementNS(ns,'line');
      line.setAttribute('x1',district.col*2+1);line.setAttribute('y1',district.row*2+1);
      line.setAttribute('x2',next.col*2+1);line.setAttribute('y2',next.row*2+1);
      line.setAttribute('stroke','#49645f');line.setAttribute('stroke-width','.05');
      connections.push({line,from:district.id,to:neighbor});
      links.append(line);
    }
  }
  for(const tool of ['hammer','shears','fuse','relic','packet']){
    const slot=document.createElement('span');
    slot.setAttribute('role','img');
    paint(slot,tool);byId('satchel').append(slot);inventory.set(tool,slot);
  }
  let position='', timer, resetArmed=false, overview=false;
  function updateMap(state){
    const district=districts[state.district], visited=state.visited;
    if(destination===district.id)destination=null;
    const stations=window.NightSignal.stations;
    const tuned=stations.filter(s=>window.NightSignal.isTuned(s,state.signals)).map(s=>s.district);
    const bossDown=state.souls?.downed.includes(bossSite.id);
    const key=[district.id,visited.join(','),destination,tuned.join(','),bossDown].join('|');
    if(key===mapped)return;
    mapped=key;
    const path=searchRoute(district.id,destination);
    const direction=Object.keys(district.exits).find(dir=>district.exits[dir]===path[1]);
    state.routeExit=direction||null;
    paint(byId('bearing'),direction||'map');
    byId('open-atlas').classList.toggle('navigating',!!direction);
    byId('unpin').disabled=destination===null;
    for(const {line,from,to} of connections){
      const index=path.indexOf(from);
      line.classList.toggle('on-route',index>=0&&(path[index-1]===to||path[index+1]===to));
    }
    for(const area of districts){
      const known=visited.includes(area.id), here=area.id===district.id;
      const tile=tiles.get(area.id), dot=dots.get(area.id);
      tile.classList.toggle('visited',known);
      tile.classList.toggle('here',here);
      tile.classList.toggle('tuned',tuned.includes(area.id));
      tile.classList.toggle('pinned',area.id===destination);
      tile.setAttribute('aria-pressed',String(area.id===destination));
      const station=stations.some(s=>s.district===area.id);
      const fishing=window.NightFishing.spots.some(s=>s.district===area.id);
      const hasBoss=area.id===bossSite.district;
      tile.classList.toggle('rest-stop',restAreas.has(area.id));
      tile.classList.toggle('warden',hasBoss&&!bossDown);
      const description=area.name+(here?'，当前位置':known?'，已探索':'，待探索')+(hasBoss?'，'+bossSite.name+(bossDown?'已击败':''):'')+(restAreas.has(area.id)?'，篝火':'')+(station?'，夜航电台':'')+(fishing?'，钓点':'');
      tile.setAttribute('aria-label',description);tile.title=description;
      dot.className=here?'here':area.id===destination?'pinned':path.includes(area.id)?'route':known?'known':'';
      paint(tile,hasBoss?(bossDown?'done':'warden'):station?'signal':fishing?'fish':area.biome);
    }
    const survey=byId('survey');
    survey.style.setProperty('--explored',visited.length/districts.length*100+'%');
    survey.setAttribute('aria-valuemax',districts.length);
    survey.setAttribute('aria-valuenow',visited.length);
    sectors.setAttribute('aria-label',district.name+'，已探索 '+visited.length+' 个街区，选择目的地');
  }
  function camera(state,force=false){
    const {width:w,height:h}=byId('view').getBoundingClientRect();
    const key=[w,h,state.district,state.player.x,state.player.y].join('/');
    if(key===position&&!force)return;
    const portrait=w<h*.9;
    const width=Math.round(overview?Math.min(w,h*640/380):portrait?Math.max(w,Math.min(h*1.7,w*2.18)):Math.max(w,h*640/380));
    const height=width*380/640;
    const [px,py]=window.NightArt.project(districts[state.district],state.player.x,state.player.y);
    const focusX=px/640, focusY=py/380;
    const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
    const left=width<w?(w-width)/2:clamp(w*.5-focusX*width,w-width,0);
    const top=height<h?(h-height)*.40:clamp(h*.51-focusY*height,h-height,0);
    street.style.transition=position&&!force&&street.dataset.cameraArea===String(state.district)&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'left .38s linear, top .38s linear':'none';
    street.style.width=width+'px';street.style.left=Math.round(left)+'px';street.style.top=Math.round(top)+'px';
    street.dataset.cameraArea=String(state.district);position=key;
  }
  function update(state,{action='inspect',lamp='lamp',canUndo=false}={}){
    lastState=state;camera(state);
    updateMap(state);
    window.NightSound.move(state,districts[state.district]);
    for(const [name,slot] of inventory){
      const owned=name==='packet'?state.kept:name==='relic'?state.collected.some(k=>{
        const [id,point]=k.split(':'), [x,y]=point.split(',').map(Number);
        return window.NightWorld.objectAt(Number(id),{x,y})?.kind==='relic';
      }):state.tools.includes(name);
      slot.classList.toggle('owned',owned);slot.setAttribute('aria-label',(labels[name]||name)+(owned?'，已获得':'，未获得'));
    }
    for(const [id,icon] of [['interact',action],['lamp',lamp]]){
      paint(byId(id),icon);byId(id).setAttribute('aria-label',labels[icon]||'互动');
      byId(id).title=(labels[icon]||'互动')+(id==='interact'?' · E':' · L');
    }
    byId('lamp').hidden=state.district!==0;
    byId('undo').disabled=!canUndo;
  }
  function pulse(kind){
    window.NightSound.effect(kind);
    const box=byId('effect'), icon=({collect:'relic',cross:'exit',enter:'exit',clear:'done',undo:'undo'})[kind]||kind;
    paint(box.firstElementChild,icon);
    box.classList.remove('on');void box.offsetWidth;box.classList.add('on');
    clearTimeout(timer);timer=setTimeout(()=>box.classList.remove('on'),1100);
  }
  function armReset(armed){
    resetArmed=armed;const button=byId('reset');
    button.classList.toggle('armed',armed);button.setAttribute('aria-label',armed?'确认从头开始':'重新开始');
    paint(button,armed?'confirm':'reset');byId('reset-question').hidden=!armed;
  }
  function toggleAtlas(){
    if(document.querySelector('dialog[open]:not(#atlas)'))return;
    if(atlas.open){atlas.close();return;}
    updateMap(lastState);armReset(false);atlas.showModal();
  }
  byId('open-atlas').addEventListener('click',toggleAtlas);
  byId('close-atlas').addEventListener('click',()=>atlas.close());
  byId('unpin').addEventListener('click',()=>{destination=null;updateMap(lastState);});
  byId('overview').addEventListener('click',()=>{
    overview=!overview;byId('overview').setAttribute('aria-pressed',String(overview));
    camera(lastState,true);atlas.close();
  });
  byId('reset').addEventListener('click',()=>{
    if(!resetArmed){armReset(true);return;}
    destination=null;atlas.close();window.dispatchEvent(new Event('night-reset'));
  });
  atlas.addEventListener('close',()=>street.focus({preventScroll:true}));
  document.addEventListener('keydown',event=>{
    if(event.key.toLowerCase()==='m'&&!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey){event.preventDefault();toggleAtlas();}
  });
  window.addEventListener('resize',()=>{if(lastState)camera(lastState,true);});
  function meter(id,value,max){
    const el=byId(id),amount=Math.round(value);
    if(el.getAttribute('aria-valuenow')===String(amount)&&el.getAttribute('aria-valuemax')===String(max))return;
    el.style.setProperty('--remaining',Math.max(0,Math.min(1,value/max)));
    el.setAttribute('aria-valuenow',amount);el.setAttribute('aria-valuemax',max);
  }
  function combat({hp,maxHp,stamina,maxStamina,embers,boss,bossHp,bossMaxHp,dead,engaged,atFire,level,upgradeCost,canUpgrade}){
    meter('life-track',hp,maxHp);meter('breath-track',stamina,maxStamina);
    const wallet=byId('ember-count');
    if(wallet.textContent!==String(embers))wallet.textContent=String(embers);
    const upgrade=byId('upgrade');upgrade.hidden=!atFire||!upgradeCost||dead;
    if(!upgrade.hidden){
      upgrade.disabled=!canUpgrade;
      byId('upgrade-cost').textContent=String(upgradeCost);
      upgrade.setAttribute('aria-label',`篝火添薪，消耗 ${upgradeCost} 余烬升至 ${level+1} 阶，增加生命上限`);
    }
    byId('vitals').classList.toggle('wounded',hp/maxHp<=.3);
    byId('vitals').classList.toggle('extinguished',dead);
    byId('boss-panel').hidden=!boss;
    if(boss){
      if(byId('boss-name').textContent!==boss)byId('boss-name').textContent=boss;
      meter('boss-track',bossHp,bossMaxHp);
    }
    window.NightSound.battle(engaged);
  }
  let cueTimer;
  function combatCue(kind){
    const glyph={death:'ember',victory:'bonfire',recover:'ember'}[kind];
    if(!glyph&&kind!=='hurt')return;
    const cue=byId('combat-cue');
    clearTimeout(cueTimer);
    if(glyph)paint(cue.firstElementChild,glyph);
    cue.className='';void cue.offsetWidth;cue.className=kind;
    cueTimer=setTimeout(()=>{cue.className='';},kind==='hurt'?340:1550);
  }
  window.NightHUD={update,pulse,combat,combatCue,announce:text=>{byId('status').textContent=text;}};
})();
