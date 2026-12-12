import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge'});
const url=process.env.NIGHT_BLOCK_URL || new URL('../public/night-block/index.html',import.meta.url).href;
const key='unfinished-night-world-v1';
const output=fileURLToPath(new URL('../output/playwright/',import.meta.url));
mkdirSync(output,{recursive:true});
async function phase(page,value){
  await page.waitForFunction(s=>document.querySelector('#tide-pool').dataset.phase===s,value);
}
try {
  const page=await browser.newPage({viewport:{width:1024,height:700},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  const rod=await page.locator('#street').evaluate(c=>{
    const b=c.getBoundingClientRect(),[x,y]=window.NightArt.project(window.NightWorld.districts[0],3,6,12);
    return [b.x+x*b.width/c.width,b.y+y*b.height/c.height];
  });
  await page.mouse.click(...rod);
  const dialog=page.locator('#tide-pool');
  await dialog.waitFor({state:'visible'});
  await page.keyboard.press('e');await phase(page,'wait');
  await page.keyboard.press('e');await phase(page,'escaped');
  await page.keyboard.press('e');await phase(page,'bite');await phase(page,'escaped');
  await page.keyboard.press('e');await phase(page,'bite');
  await page.keyboard.press('e');await phase(page,'caught');
  assert(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).catchBook.sprat===1,key));
  await page.screenshot({path:output+'night-fishing.png'});
  await page.reload();await page.keyboard.press('e');await dialog.waitFor({state:'visible'});
  assert.equal(await dialog.locator('.tide-catches [aria-label^="银鲱"]').getAttribute('aria-label'),'银鲱，已钓到 1 尾');
  await page.keyboard.press('Escape');
  const oldSave=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  delete oldSave.catchBook;

  const phone=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.goto(url);
  for(const [district,x,y,species] of [[21,12,7,'mackerel'],[23,5,8,'ray']]){
    const position={x,y};
    const checkpoint={...oldSave,district,player:position,ghost:position,visited:[0,district]};
    await phone.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,checkpoint]);
    await phone.reload();
    await phone.locator('#interact').tap();await phone.locator('#tide-pool').waitFor({state:'visible'});
    await phone.locator('.tide-action').tap();await phase(phone,'bite');
    await phone.locator('.tide-water').tap();await phase(phone,'caught');
    assert.deepEqual(await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)).catchBook,key),{[species]:1});
    await phone.locator('.tide-close').tap();await phone.locator('#undo').tap();
    assert.deepEqual(await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)).catchBook,key),{});
  }
  assert.deepEqual(errors,[]);
  console.log('Three fishing sites, early and late misses, retry, catches, old saves, reload, touch and undo passed.');
}finally{await browser.close();}
