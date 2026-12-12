(() => {
  'use strict';
  const world=window.NightWorld;
  const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  const advance=(p,dir,n=1)=>({x:p.x+dirs[dir][0]*n,y:p.y+dirs[dir][1]*n});
  const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  const heading=(a,b,fallback='down')=>{
    if(distance(a,b)===0)return fallback;
    if(Math.abs(b.x-a.x)>=Math.abs(b.y-a.y))return b.x<a.x?'left':'right';
    return b.y<a.y?'up':'down';
  };
  const cap=foe=>foe.boss?168:48;
  const integer=(n,min,max,fallback)=>Number.isSafeInteger(n)&&n>=min&&n<=max?n:fallback;
  function fresh(){
    return {hp:100,stamina:100,embers:0,level:0,checkpoint:0,fallen:[],downed:[],drop:null,enemyHp:{},positions:{}};
  }
  function readSave(raw){
    const s=fresh();if(!raw||typeof raw!=='object')return s;
    s.level=integer(raw.level,0,3,0);s.hp=integer(raw.hp,0,100+s.level*20,100);s.stamina=integer(Math.floor(raw.stamina),0,100,100);
    s.embers=integer(raw.embers,0,Number.MAX_SAFE_INTEGER,0);
    if(world.fires.some(f=>f.district===raw.checkpoint))s.checkpoint=raw.checkpoint;
    for(const foe of world.foes){
      const list=foe.boss?'downed':'fallen';
      if(Array.isArray(raw[list])&&raw[list].includes(foe.id)){s[list].push(foe.id);continue;}
      const hp=integer(raw.enemyHp?.[foe.id],1,cap(foe),0);
      if(hp)s.enemyHp[foe.id]=hp;
      const p=raw.positions?.[foe.id];if(world.inside(foe.district,p))s.positions[foe.id]={x:p.x,y:p.y};
    }
    const d=raw.drop;
    if(d&&world.inside(d.district,d)&&integer(d.embers,1,Number.MAX_SAFE_INTEGER,0))s.drop={district:d.district,x:d.x,y:d.y,embers:d.embers};
    return s;
  }
  function create({state,solo,commit,notify,relocate,onRoll}){
    let area=-1, enemies=[], now=0, lastTick=null, hero='idle',heroAt=0,heroFor=0;
    let regenAt=0,nextSave=0,dirty=false,armed=solo,lastHUD='',selected=null;
    const data=()=>state.souls;
    const fire=()=>world.fires.find(f=>f.district===state.district);
    const engaged=()=>enemies.some(e=>e.hp>0&&e.alert);
    function sync(){
      if(area===state.district)return;
      area=state.district;selected=null;
      const s=data();
      enemies=world.foes.filter(f=>f.district===area&&!s.fallen.includes(f.id)&&!s.downed.includes(f.id)).map(f=>{
        const saved=s.positions[f.id],p=saved&&world.canWalk(state,saved)?saved:f;
        return {...f,x:p.x,y:p.y,fromX:p.x,fromY:p.y,moved:-1000,hp:s.enemyHp[f.id]||cap(f),maxHp:cap(f),
          phase:'idle',since:now,duration:0,ready:now+360,alert:false,counter:0,facing:'down',
          style:'thrust',aim:{...state.player},cells:[]};
      });
    }
    function persist(barrier=true){
      dirty=false;nextSave=now+450;commit(barrier);
    }
    function setHero(kind,duration){hero=kind;heroAt=now;heroFor=duration;}
    function phase(e,kind,duration){e.phase=kind;e.since=now;e.duration=duration;}
    function resetFoes(){
      data().fallen=[];data().enemyHp={};data().positions={};
      area=-1;sync();
    }
    function respawn(){
      const s=data(),site=world.fires.find(f=>f.district===s.checkpoint)||world.fires[0];
      s.hp=100+s.level*20;s.stamina=100;setHero('idle',0);regenAt=now;
      relocate(site);resetFoes();persist();
    }
    function recover(){
      const s=data(),drop=s.drop;
      if(s.hp>0&&drop?.district===state.district&&distance(drop,state.player)===0){
        s.embers=Math.min(Number.MAX_SAFE_INTEGER,s.embers+drop.embers);s.drop=null;
        notify('recover');persist();
      }
    }
    function damage(amount){
      if(hero==='roll'||hero==='dead'||hero==='hurt')return;
      const s=data();s.hp=Math.max(0,s.hp-amount);
      if(!s.hp){
        s.drop=s.embers?{district:state.district,...state.player,embers:s.embers}:null;
        s.embers=0;setHero('dead',1150);notify('death');
      }else{setHero('hurt',280);notify('hurt');}
      persist();
    }
    const block=(p,except)=>enemies.some(e=>e!==except&&e.hp>0&&distance(e,p)===0);
    function chase(e){
      const queue=[{x:e.x,y:e.y,first:null}],seen=new Set([e.x+','+e.y]);
      for(let i=0;i<queue.length;i++){
        const p=queue[i];
        if(distance(p,state.player)<=1&&p.first){
          e.fromX=e.x;e.fromY=e.y;e.x=p.first.x;e.y=p.first.y;e.moved=now;
          e.facing=heading({x:e.fromX,y:e.fromY},e);
          data().positions[e.id]={x:e.x,y:e.y};dirty=true;return;
        }
        for(const dir of Object.keys(dirs)){
          const n=advance(p,dir),key=n.x+','+n.y;
          if(seen.has(key)||!world.canWalk(state,n)||block(n,e)||!distance(n,state.player))continue;
          seen.add(key);queue.push({...n,first:p.first||n});
        }
      }
    }
    function windup(e){
      e.counter++;e.facing=heading(e,state.player,e.facing);
      e.style=e.boss&&e.counter%2===0?'sweep':'thrust';
      e.aim={...state.player};
      e.cells=e.style==='sweep'?
        [-1,0,1].flatMap(dx=>[-1,0,1].map(dy=>({x:e.x+dx,y:e.y+dy}))):
        [1,2,3].slice(0,e.boss?3:1).map(n=>advance(e,e.facing,n));
      e.cells=e.cells.filter(p=>world.canWalk(state,p));
      const low=e.boss&&e.hp<=e.maxHp/2;
      phase(e,'windup',e.style==='sweep'?(low?810:1040):e.boss?(low?650:850):950);
    }
    function updateEnemy(e){
      if(e.hp<=0||!armed||hero==='dead')return;
      const haven=fire();
      if(haven&&distance(haven,state.player)===0&&!e.alert&&hero==='idle')return;
      const gap=distance(e,state.player);
      if(!e.alert){
        const reach=e.boss?4:e.id==='quay-hollow'?1:2;
        if(gap>reach)return;
        e.alert=true;e.ready=now+360;phase(e,'chase',0);persist();
      }
      if(e.phase==='windup'){
        if(now-e.since<e.duration)return;
        phase(e,'strike',170);
        if(e.cells.some(p=>distance(p,state.player)===0))damage(e.boss?(e.style==='sweep'?44:37):28);
      }else if(e.phase==='strike'){
        if(now-e.since>=e.duration)phase(e,'recover',e.boss?940:780);
      }else if(e.phase==='recover'||e.phase==='hurt'){
        if(now-e.since>=e.duration){phase(e,'chase',0);e.ready=now+220;}
      }else if(now>=e.ready){
        const aligned=e.x===state.player.x||e.y===state.player.y;
        if(gap<=1||(e.boss&&e.counter%2===0&&aligned&&gap<=3))windup(e);
        else {chase(e);e.ready=now+(e.boss?610:750);}
      }
    }
    function hit(e){
      if(!e||e.hp<=0||distance(e,state.player)>1)return;
      e.hp=Math.max(0,e.hp-24);e.alert=true;
      const s=data();
      if(e.hp){
        s.enemyHp[e.id]=e.hp;
        if(e.phase!=='windup'&&e.phase!=='strike'&&e.phase!=='recover')phase(e,'hurt',180);
      }else{
        s[e.boss?'downed':'fallen'].push(e.id);
        delete s.enemyHp[e.id];delete s.positions[e.id];
        s.embers=Math.min(Number.MAX_SAFE_INTEGER,s.embers+(e.boss?80:12));notify(e.boss?'victory':'slain');
      }
      persist();
    }
    function spend(cost,kind,duration){
      if(hero!=='idle'||data().stamina<cost||data().hp<=0)return false;
      data().stamina-=cost;regenAt=now+640;setHero(kind,duration);
      armed=true;notify(kind==='roll'?'roll':'attack');persist();return true;
    }
    function attack(){
      sync();
      if(!spend(22,'attack',405))return;
      const front=advance(state.player,state.facing);
      const near=enemies.filter(e=>e.hp>0&&distance(e,state.player)<=1);
      selected=near.find(e=>!distance(e,front))||near[0]||null;
      if(selected){state.facing=heading(state.player,selected,state.facing);selected.alert=true;}
    }
    function dodge(){
      sync();if(!spend(27,'roll',460))return;
      let end=state.player;
      for(let i=1;i<=2;i++){
        const tile=advance(state.player,state.facing,i);
        if(!world.canWalk(state,tile))break;
        if(!block(tile))end=tile;
      }
      if(end!==state.player){onRoll(end);recover();persist();}
    }
    function rest(site){
      if(hero==='dead'||distance(site,state.player)>1)return;
      const s=data();s.hp=100+s.level*20;s.stamina=100;s.checkpoint=site.district;setHero('idle',0);selected=null;
      resetFoes();persist();notify('bonfire');
    }
    function upgrade(){
      const site=fire(),s=data(),cost=12*(s.level+1);
      if(!site||distance(site,state.player)>1||s.hp<=0||s.level>=3||s.embers<cost)return;
      s.embers-=cost;s.level++;rest(site);
    }
    function view(){
      sync();const s=data(),f=fire();
      const living=enemies.filter(e=>e.hp>0);
      const boss=living.find(e=>e.boss&&e.alert);
      state.combatView={fire:f,drop:s.drop?.district===area?s.drop:null,hero,
        heroProgress:heroFor?Math.min(1,(now-heroAt)/heroFor):0,
        danger:living.filter(e=>e.phase==='windup'||e.phase==='strike').flatMap(e=>e.cells),
        enemies:living.map(e=>({...e,walk:Math.min(1,(now-e.moved)/320),
          progress:e.duration?Math.min(1,(now-e.since)/e.duration):0}))};
      const atFire=!!f&&distance(f,state.player)<=1,upgradeCost=s.level>=3?0:12*(s.level+1);
      const stat={hp:s.hp,maxHp:100+s.level*20,stamina:Math.floor(s.stamina),maxStamina:100,embers:s.embers,
        atFire,level:s.level,upgradeCost,canUpgrade:atFire&&upgradeCost>0&&s.embers>=upgradeCost&&s.hp>0,
        boss:boss?.name||'',bossHp:boss?.hp||0,bossMaxHp:boss?.maxHp||0,dead:hero==='dead',engaged:engaged()};
      const stamp=Object.values(stat).join('|');
      if(stamp!==lastHUD){window.NightHUD.combat(stat);lastHUD=stamp;}
      return state.combatView;
    }
    function tick(stamp){
      const dt=lastTick===null?0:Math.min(100,Math.max(0,stamp-lastTick));lastTick=stamp;now+=dt;
      sync();const s=data();
      if(s.hp===0&&hero!=='dead'){respawn();return true;}
      if(hero==='attack'&&now-heroAt>=130&&selected){const foe=selected;selected=null;hit(foe);}
      if(hero!=='idle'&&now-heroAt>=heroFor){
        if(hero==='dead'){respawn();return true;}
        setHero('idle',0);selected=null;
      }
      if(s.stamina<100&&now>=regenAt&&hero!=='dead'){
        s.stamina=Math.min(100,s.stamina+dt*.034);dirty=true;
      }
      for(const e of enemies)updateEnemy(e);
      if(dirty&&now>=nextSave)persist(false);
      return hero!=='idle'||engaged()||s.stamina<100;
    }
    function reset(){area=-1;selected=null;setHero('idle',0);lastTick=null;regenAt=now;dirty=false;armed=solo;lastHUD='';sync();}
    return {attack,dodge,tick,view,reset,rest,upgrade,recover,engaged,
      fire,locked:()=>hero!=='idle'||data().hp===0,
      blocks:p=>armed&&block(p),pause:()=>{lastTick=null;}};
  }
  window.NightSouls=Object.freeze({fresh,readSave,create});
})();
