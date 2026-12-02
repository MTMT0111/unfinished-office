import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({channel:'msedge'});
const output=fileURLToPath(new URL('../output/playwright/',import.meta.url));
fs.mkdirSync(output,{recursive:true});
const errors=[];
const position=(p,x,y)=>p.waitForFunction(([x,y])=>{
  const s=document.querySelector('#street').dataset;
  return Number(s.playerX)===x&&Number(s.playerY)===y;
},[x,y]);
async function clickCell(page,x,y){
  const b=await page.locator('#street').boundingBox();
  await page.mouse.click(b.x+b.width*(285+(x-y)*30)/640,b.y+b.height*(111+(x+y)*14)/380);
}
try{
  const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
  const office=await context.newPage();
  await office.goto(process.env.APP_URL||'http://127.0.0.1:4188/');
  await office.locator('#source-manual').click();
  await office.locator('#project-name').fill('渡口手记');
  await office.locator('#description').fill('用途：记下沿街窗户熄灯的时间。');
  await office.locator('#arrange').click();
  const opened=office.waitForEvent('popup');
  await office.locator('#open-night-block').click();
  const page=await opened, street=page.locator('#street');
  await position(page,2,4);
  assert.match(await street.getAttribute('aria-label'),/渡口手记/);
  assert(await page.evaluate(()=>window.opener===null));
  await page.screenshot({path:output+'night-block-desktop.png'});
  await page.keyboard.press('e');assert.equal(await street.getAttribute('data-bridge'),'north');
  await page.keyboard.press('z');assert.equal(await street.getAttribute('data-bridge'),'south');
  await page.keyboard.press('d');await position(page,3,4);
  await page.keyboard.press('l');await page.keyboard.press('l');
  assert.equal(await street.getAttribute('data-light-row'),'4');
  await page.keyboard.press('d');await position(page,4,4);
  await clickCell(page,6,1);await page.waitForFunction(()=>document.querySelector('#street').dataset.kept==='true');
  assert.match(await page.locator('#status').textContent(),/记下沿街窗户熄灯的时间/);
  await clickCell(page,7,5);await page.waitForFunction(()=>document.querySelector('#street').dataset.finished==='true');
  assert.equal(await page.evaluate(()=>localStorage.getItem('unfinished-night-world-v1')),null);
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.goto(new URL('../public/night-block/index.html',import.meta.url).href);
  await position(mobile,2,4);
  await mobile.screenshot({path:output+'night-block-mobile.png'});
  await mobile.locator('[data-move=left]').tap();
  await mobile.locator('[data-move=down]').tap();
  await position(mobile,1,5);
  assert.equal(await mobile.locator('#satchel .owned').count(),1);
  await clickCell(mobile,2,6);
  await mobile.waitForFunction(()=>document.querySelector('#street').dataset.district==='12');
  await mobile.reload();await mobile.waitForFunction(()=>document.querySelector('#street').dataset.district==='12');
  await mobile.locator('#open-atlas').tap();
  assert.equal(await mobile.locator('.sector').count(),20);
  assert.equal(await mobile.locator('.sector.visited').count(),2);
  await mobile.screenshot({path:output+'night-world-map.png'});
  await mobile.locator('#reset').tap();await mobile.locator('#reset').tap();
  await position(mobile,2,4);
  assert.equal(await mobile.locator('#satchel .owned').count(),0);
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('District movement, light crossing, contactless project handoff, tools, atlas, touch and saved exploration passed.');
}finally{await browser.close();}
