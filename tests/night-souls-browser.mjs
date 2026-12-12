import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge'});
const url=process.env.NIGHT_URL||new URL('../public/night-block/index.html',import.meta.url).href;
const saveKey='unfinished-night-world-v1';
const output=fileURLToPath(new URL('../output/playwright/',import.meta.url));
mkdirSync(output,{recursive:true});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:1100,height:720},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2030-01-01T00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+2000));
  await page.goto(url);await page.clock.runFor(32);
  const tick=ms=>page.clock.runFor(ms);
  const step=async key=>{await page.keyboard.press(key);await tick(410);};
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
  async function strike(){await page.keyboard.press('j');await tick(430);}
  // Walk from the original spawn to the lantern bearer. All clocks and collisions remain active.
  await step('a');await step('w');
  assert.equal((await read()).player.y,3);
  await strike();await strike();
  let s=await read();
  assert.deepEqual(s.souls.fallen,['quay-hollow']);assert.equal(s.souls.embers,12);
  await page.keyboard.press('z');assert.equal((await read()).souls.embers,12);
  await step('s');await page.keyboard.press('r');await tick(80);
  s=await read();assert.equal(s.souls.level,1);assert.equal(s.souls.hp,120);
  assert.equal(s.souls.embers,0);assert.deepEqual(s.souls.fallen,[]);
  await step('w');await strike();await strike();assert.equal((await read()).souls.embers,12);
  await step('s');await page.keyboard.press('e');await tick(100);
  assert.deepEqual((await read()).souls.fallen,[]);
  await step('w');
  let death=null;
  for(let i=0;i<45;i++){
    await tick(360);s=await read();
    if(s.souls.hp===0){death=s;break;}
  }
  assert(death,'the enemy can kill an idle player');
  assert.deepEqual(death.souls.drop,{district:0,x:1,y:3,embers:12});
  await tick(1400);s=await read();assert.deepEqual(s.player,{x:1,y:4});
  assert.equal(s.souls.hp,120);assert.equal(s.souls.embers,0);
  await page.keyboard.press('z');assert.deepEqual((await read()).player,{x:1,y:4});
  await step('w');s=await read();assert.equal(s.souls.embers,12);assert.equal(s.souls.drop,null);
  // Load a journey in the bell court, then defeat its full-health boss with the same inputs.
  const checkpoint={...s,district:8,visited:[...new Set([...s.visited,8])],player:{x:5,y:3},ghost:{x:5,y:4},facing:'up'};
  await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[saveKey,checkpoint]);
  await page.reload();await tick(500);
  assert(await page.locator('#boss-panel').isVisible());
  assert.equal(await page.locator('#boss-name').innerText(),'灰炉守钟人');
  await page.screenshot({path:output+'night-ashen-bell.png'});
  const bossFrame=()=>page.locator('#street').evaluate(el=>{
    const [hero,id,phase,hp,x,y,windup,threat]=el.dataset.combat.split('/');
    return {hero,id,phase,hp:Number(hp),windup:+windup,threat:+threat,stamina:+document.querySelector('#breath-track').getAttribute('aria-valuenow'),
      gap:Math.abs(Number(el.dataset.playerX)-Number(x))+Math.abs(Number(el.dataset.playerY)-Number(y))};
  });
  const initialHp=(await read()).souls.hp;
  await tick(530);await page.keyboard.press('Space');await tick(370);
  assert.equal((await read()).souls.hp,initialHp,'timed roll avoids a thrust');
  assert((await read()).souls.stamina<100);
  let swings=0;
  // Punish the wind-up and recovery openings, waiting for the guard to approach between exchanges.
  for(let i=0;i<600;i++){
    const f=await bossFrame();
    if(!f.id)break;
    if(f.hero==='idle'&&f.phase==='windup'&&f.windup>=6&&f.threat){
      await page.keyboard.press('Space');
    }else if(f.hero==='idle'&&f.gap<=1&&f.stamina>=(f.hp<=24?22:49)&&
      (f.phase==='recover'||f.phase==='chase'||f.phase==='hurt')){
      await page.keyboard.press('j');swings++;
    }
    await tick(120);
    assert.equal((await read()).district,8,'the fighter survived the duel');
  }
  s=await read();
  assert(swings>=7);assert.deepEqual(s.souls.downed,['bell-warden']);
  assert.equal(s.souls.embers,92);
  await page.reload();await tick(200);
  assert.equal(await page.locator('#boss-panel').isVisible(),false);
  assert.equal((await bossFrame()).id,'');
  assert.deepEqual((await read()).souls.downed,['bell-warden']);
  // A later fire becomes the checkpoint. Reloading during death must use it and retain the reward.
  const transit={...s,district:12,visited:[...s.visited,12],player:{x:2,y:5},ghost:{x:2,y:4}};
  await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,transit]);
  await page.reload();await tick(100);await page.keyboard.press('e');
  const rested=await read();assert.equal(rested.souls.checkpoint,12);assert.equal(rested.souls.hp,120);
  const dying={...rested,district:0,player:{x:1,y:3},ghost:{x:1,y:4},souls:{...rested.souls,hp:20}};
  await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[saveKey,dying]);
  await page.reload();await tick(1550);assert.equal((await read()).souls.hp,0);
  await page.reload();await tick(100);const respawn=await read();
  assert.equal(respawn.district,12);assert.deepEqual(respawn.player,{x:2,y:5});
  assert.deepEqual(respawn.souls.downed,['bell-warden']);assert.equal(respawn.souls.drop.embers,92);

  const phone=await browser.newPage({viewport:{width:390,height:790},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.goto(url);
  await phone.locator('[data-move="left"]').tap();
  await phone.locator('[data-move="up"]').tap();
  await phone.waitForFunction(()=>document.querySelector('#street').dataset.playerY==='3');
  await phone.locator('#attack').tap();
  await phone.waitForFunction(()=>document.querySelector('#street').dataset.combat.split('/')[3]==='24');
  await phone.waitForFunction(()=>document.querySelector('#street').dataset.combat.startsWith('idle/'));
  await phone.locator('#attack').tap();
  await phone.waitForFunction(()=>document.querySelector('#ember-count').textContent==='12');
  await phone.waitForFunction(()=>document.querySelector('#street').dataset.combat.startsWith('idle/'));
  await phone.locator('#dodge').tap();
  assert.match(await phone.locator('#street').getAttribute('data-combat'),/^roll\//);
  assert.deepEqual(errors,[]);
  console.log('Melee, dodge, stamina, death, fire, recoverable embers, permanent upgrades and boss victory passed.');
}finally{await browser.close();}
