import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge'});
const soloUrl=process.env.NIGHT_BLOCK_URL || new URL('../public/night-block/index.html',import.meta.url).href;
const saveKey='unfinished-night-world-v1';
const output=fileURLToPath(new URL('../output/playwright/',import.meta.url));
mkdirSync(output,{recursive:true});
const errors=[];
async function position(page,district,x,y) {
  await page.waitForFunction(([id,col,row])=>{
    const s=document.querySelector('#street').dataset;
    return +s.district===id && +s.playerX===col && +s.playerY===row;
  },[district,x,y]);
}
async function walk(page,key,district,x,y){
  await page.keyboard.press(key);
  await position(page,district,x,y);
}
try {
  const page=await browser.newPage({viewport:{width:1024,height:720},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(soloUrl);
  await walk(page,'w',0,2,3);
  // Last release had no signal records. Loading its save must retain the position.
  await page.evaluate(key=>{
    const old=JSON.parse(localStorage.getItem(key));delete old.signals;
    localStorage.setItem(key,JSON.stringify(old));
  },saveKey);
  await page.reload();await position(page,0,2,3);
  await walk(page,'d',0,3,3);
  await page.keyboard.press('e');
  const panel=page.locator('#signal-console');
  await panel.waitFor({state:'visible'});
  await page.keyboard.press('Enter');
  await page.keyboard.press('m');
  assert.equal(await page.locator('#atlas').evaluate(d=>d.open),false);
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).signals[0],saveKey),[1,0,0]);
  await page.reload();
  await page.keyboard.press('e');
  await panel.waitFor({state:'visible'});
  assert.equal(await panel.locator('[data-dial="0"]').getAttribute('data-aligned'),'true');
  await page.screenshot({path:output+'night-radio.png'});
  for(const [index,turns] of [[1,3],[2,2]]){
    for(let n=0;n<turns;n++)await panel.locator('[data-dial="'+index+'"]').click();
  }
  assert.equal(await panel.getAttribute('data-tuned'),'true');
  assert(await panel.locator('[data-destination="12"]').isDisabled());
  await page.keyboard.press('Escape');
  await walk(page,'a',0,2,3);
  for(const y of [4,5,6])await walk(page,'s',0,2,y);
  await walk(page,'s',12,2,0);await walk(page,'d',12,3,0);
  await page.keyboard.press('e');
  await panel.waitFor({state:'visible'});
  for(const [index,turns] of [[0,2],[1,1],[2,4]]){
    for(let n=0;n<turns;n++)await panel.locator('[data-dial="'+index+'"]').click();
  }
  await panel.locator('[data-destination="0"]').click();
  await position(page,0,3,2);
  await page.keyboard.press('z');await position(page,12,3,0);
  await page.reload();await position(page,12,3,0);
  await page.keyboard.press('e');
  assert.equal(await panel.getAttribute('data-tuned'),'true');
  assert(await panel.locator('[data-destination="0"]').isEnabled());

  const phone=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.goto(soloUrl);
  const antenna=await phone.locator('#street').evaluate(canvas=>{
    const bounds=canvas.getBoundingClientRect();
    const [x,y]=window.NightArt.project(window.NightWorld.districts[0],3,2,25);
    return [bounds.left+x*bounds.width/canvas.width,bounds.top+y*bounds.height/canvas.height];
  });
  await phone.touchscreen.tap(...antenna);await position(phone,0,3,2);
  await phone.locator('[data-dial="1"]').tap();
  assert.deepEqual(await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)).signals[0],saveKey),[0,1,0]);
  const fits=await phone.locator('#signal-console').evaluate(d=>d.scrollWidth<=d.clientWidth);
  assert(fits);
  await phone.locator('.signal-close').tap();
  await phone.locator('#open-atlas').tap();await phone.locator('#reset').tap();await phone.locator('#reset').tap();
  await position(phone,0,2,4);
  assert.equal(await phone.evaluate(k=>localStorage.getItem(k),saveKey),null);
  assert.deepEqual(errors,[]);
  console.log('Old saves, partial tuning, two tuned stations, travel, undo, reset and touch controls passed.');
} finally {
  await browser.close();
}
