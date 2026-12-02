(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const {districts} = window.NightWorld;
  const {paint} = window.NightIcon;
  const street = byId('street'), atlas = byId('atlas');
  const tones = {dock:'#75c8bd',market:'#eaa26f',factory:'#da9277',garden:'#a4cb83',rail:'#c8ac80',rooftop:'#c2b5db',canal:'#85cbd3',archive:'#d3b086'};
  const labels = {wheel:'转动街桥',press:'收取留页',station:'寄出留页',done:'寄件回执',hammer:'敲开碎石',shears:'剪开藤蔓',fuse:'接通电门',blocked:'缺少工具',inspect:'查看附近',exit:'进入相邻区域',lamp:'放下路灯',cast:'向对岸投灯',recall:'收回路灯',relic:'纪念物',packet:'项目留页'};
  document.querySelectorAll('[data-icon]').forEach(node=>paint(node,node.dataset.icon));
  const mini = byId('mini-map'), sectors = byId('sectors');
  const tiles = new Map(), dots = new Map(), inventory = new Map();
  const ns = 'http://www.w3.org/2000/svg';
  const links = document.createElementNS(ns,'svg');
  links.classList.add('links');
  links.setAttribute('viewBox','0 0 10 8');
  links.setAttribute('preserveAspectRatio','none');
  sectors.append(links);
  for(const district of districts){
    const tile=document.createElement('span'), dot=document.createElement('i');
    tile.className='sector';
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
      links.append(line);
    }
  }
  for(const tool of ['hammer','shears','fuse','relic','packet']){
    const slot=document.createElement('span');
    slot.setAttribute('role','img');
    paint(slot,tool);byId('satchel').append(slot);inventory.set(tool,slot);
  }
  let lastState, mapped='', position='', timer, resetArmed=false;
  function camera(state,force=false){
    const {width:w,height:h}=byId('view').getBoundingClientRect();
    const key=[w,h,state.district,state.player.x,state.player.y].join('/');
    if(key===position&&!force)return;
    const portrait=w<h*.9;
    const width=Math.round(portrait?Math.max(w,Math.min(h*1.7,w*2.12)):Math.max(w,h*640/380));
    const height=width*380/640;
    const focusX=(285+(state.player.x-state.player.y)*30)/640;
    const focusY=(111+(state.player.x+state.player.y)*14)/380;
    const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
    const left=clamp(w*.5-focusX*width,w-width,0);
    const top=height<h?(h-height)*.40:clamp(h*.51-focusY*height,h-height,0);
    street.style.transition=position&&!force&&street.dataset.cameraArea===String(state.district)&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'left .38s linear, top .38s linear':'none';
    street.style.width=width+'px';street.style.left=Math.round(left)+'px';street.style.top=Math.round(top)+'px';
    street.dataset.cameraArea=String(state.district);position=key;
  }
  function update(state,{action='inspect',lamp='lamp',canUndo=false}={}){
    lastState=state;camera(state);
    const district=districts[state.district], visited=state.visited;
    const key=state.district+'|'+visited.join(',');
    if(key!==mapped){
      for(const area of districts){
        const visitedHere=visited.includes(area.id), here=area.id===state.district;
        const tile=tiles.get(area.id), dot=dots.get(area.id);
        tile.classList.toggle('visited',visitedHere);tile.classList.toggle('here',here);
        dot.className=here?'here':visitedHere?'known':'';
        if(visitedHere)paint(tile,area.biome);else tile.replaceChildren();
      }
      sectors.setAttribute('aria-label',district.name+'，已探索 '+visited.length+' 个街区');
      mapped=key;
    }
    for(const [name,slot] of inventory){
      const owned=name==='packet'?state.kept:name==='relic'?state.collected.some(k=>{
        const [id,point]=k.split(':'), [x,y]=point.split(',').map(Number);
        return window.NightWorld.objectAt(Number(id),{x,y})?.kind==='relic';
      }):state.tools.includes(name);
      slot.classList.toggle('owned',owned);slot.setAttribute('aria-label',(labels[name]||name)+(owned?'，已获得':'，未获得'));
    }
    for(const [id,icon] of [['interact',action],['lamp',lamp]]){
      paint(byId(id),icon);byId(id).setAttribute('aria-label',labels[icon]||'互动');
    }
    byId('lamp').hidden=state.district!==0;
    byId('undo').disabled=!canUndo;
  }
  function pulse(kind){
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
    if(atlas.open){atlas.close();return;}
    armReset(false);atlas.showModal();
  }
  byId('open-atlas').addEventListener('click',toggleAtlas);
  byId('close-atlas').addEventListener('click',()=>atlas.close());
  byId('reset').addEventListener('click',()=>{
    if(!resetArmed){armReset(true);return;}
    atlas.close();window.dispatchEvent(new Event('night-reset'));
  });
  atlas.addEventListener('close',()=>street.focus({preventScroll:true}));
  document.addEventListener('keydown',event=>{
    if(event.key.toLowerCase()==='m'&&!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey){event.preventDefault();toggleAtlas();}
  });
  window.addEventListener('resize',()=>{if(lastState)camera(lastState,true);});
  window.NightHUD={update,pulse,announce:text=>{byId('status').textContent=text;}};
})();
