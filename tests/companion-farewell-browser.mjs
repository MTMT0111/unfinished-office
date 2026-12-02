import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/Muton/AppData/Local/Programs/unfinished-office-tools/node_modules/playwright');
const out=path.resolve(import.meta.dirname,'../output/playwright');fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
await page.addInitScript(()=>{
  const request=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);window.__pendingFrames=new Set();
  window.requestAnimationFrame=callback=>{const id=request(now=>{window.__pendingFrames.delete(id);callback(now);});window.__pendingFrames.add(id);return id;};
  window.cancelAnimationFrame=id=>{window.__pendingFrames.delete(id);cancel(id);};
});
const state=()=>page.locator('#app').getAttribute('data-state');
const frame=id=>page.locator('#'+id).evaluate(canvas=>canvas.toDataURL());
const board=()=>page.locator('#app').getAttribute('data-board');
async function visibility(hidden){await page.evaluate(hidden=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});document.dispatchEvent(new Event('visibilitychange'));},hidden);}
async function size(width){
  await page.setViewportSize({width,height:900});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page fits '+width);
  const dialog=page.locator('#farewell-ritual');if(await dialog.isVisible())assert(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth),'dialog fits '+width);
}
try{
  await page.goto(process.env.APP_URL||'http://127.0.0.1:4188/');await page.locator('#sample-weather').click();await page.locator('#start').click();
  assert.equal(await state(),'playing');const before=await board(),quiet=await frame('stage');
  await page.locator('#greet-companion').focus();await page.keyboard.press('Enter');
  assert.notEqual(await frame('stage'),quiet,'the companion visibly responds');assert.equal(await board(),before,'greeting never changes puzzle state');
  await page.locator('#greet-companion').click();assert((await page.locator('#companion-line').innerText()).includes('过水'));
  await page.waitForTimeout(1500);const settled=await frame('stage');await page.waitForTimeout(100);assert.equal(await frame('stage'),settled);assert.equal(await page.evaluate(()=>window.__pendingFrames.size),0,'reduced motion has no idle RAF');
  const ghost=JSON.parse(before).ghost,stage=await page.locator('#stage').boundingBox();
  await page.mouse.click(stage.x+(84+ghost.x*24+12)/384*stage.width,stage.y+(35+ghost.y*24+12)/240*stage.height);
  assert.equal(JSON.parse(await board()).active,'ghost','canvas tap still switches actors');
  await page.mouse.click(stage.x+(84+ghost.x*24+12)/384*stage.width,stage.y+(35+ghost.y*24+12)/240*stage.height);
  assert.equal(JSON.parse(await board()).active,'ghost','tapping the active actor keeps control');
  await page.locator('#skip').click();assert.equal(await state(),'waiting');
  const restingPortrait=await frame('companion-portrait');await page.locator('#greet-companion').click();
  await page.locator('#open-settings').click();await page.locator('#game-settings .primary').click();await page.waitForTimeout(1500);assert.equal(await frame('companion-portrait'),restingPortrait,'settings restore a resting portrait without an idle loop');
  await page.locator('#greet-companion').click();await visibility(true);await visibility(false);assert.equal(await frame('companion-portrait'),restingPortrait,'visibility restores a resting portrait');
  const empty=await frame('stage');await page.locator('.station-letter > summary').click();await page.locator('#farewell-note').fill('这一程，谢谢你。');assert.notEqual(await frame('stage'),empty,'letter appears immediately with reduced motion');
  await page.locator('#station-intent').selectOption('release');await page.locator('#greet-companion').click();
  await page.locator('#begin-ritual').click();await page.locator('#ritual-paper').focus();await page.keyboard.press('Enter');assert(await page.locator('#ritual-page-1').isVisible());
  await page.locator('#ritual-candle').click();assert(await page.locator('#ritual-lights button').first().evaluate(element=>element===document.activeElement));
  await page.locator('#ritual-lights button').last().click();await page.locator('#ritual-candle').click();await page.locator('#ritual-next').click();
  const unsigned=await frame('ritual-canvas');await page.locator('#ritual-signature').fill('小月亮');assert.notEqual(await frame('ritual-canvas'),unsigned,'signature updates the paper');
  for(const width of [320,390,1280]){
    await size(width);const stamp=page.locator('#ritual-stamp'),bounds=await stamp.boundingBox();assert(bounds.width>=44&&bounds.height>=44,'stamp target fits fingers');
    await page.screenshot({path:path.join(out,'companion-farewell-'+width+'.png'),fullPage:true});
  }
  await page.keyboard.press('Escape');await page.locator('#begin-ritual').click();assert.equal(await page.locator('#ritual-signature').inputValue(),'小月亮');
  await page.locator('#ritual-close').click();await page.locator('#open-settings').click();await page.locator('#settings-reduced').uncheck();await page.locator('#game-settings .primary').click();
  await page.locator('#begin-ritual').click();await page.locator('#ritual-stamp').click();assert.equal(await page.locator('#farewell-ritual').getAttribute('aria-busy'),'true');assert.equal(await state(),'waiting','stamp is visible before departure');
  await page.keyboard.press('Escape');assert(await page.locator('#farewell-ritual').isVisible(),'short sealing action cannot be cancelled halfway');
  await visibility(true);await page.waitForTimeout(650);assert.equal(await state(),'waiting','hidden tab never starts departure');
  await visibility(false);await page.waitForFunction(()=>document.getElementById('app').dataset.state==='fading');
  await page.locator('#skip-ceremony').click();await page.locator('[data-result-page=ritual]').click();assert((await page.locator('#ritual-receipt').innerText()).includes('小月亮'));
  await page.locator('#open-settings').click();await page.locator('#settings-reduced').check();await page.locator('#game-settings .primary').click();
  await page.locator('#replay').click();await page.locator('#skip').click();await page.locator('#begin-ritual').click();await page.locator('#ritual-paper').click();await page.locator('#ritual-lights button').last().click();await page.locator('#ritual-next').click();await page.locator('#ritual-stamp').click();assert.equal(await state(),'done','reduced motion seals and departs immediately');
  assert.deepEqual(errors,[]);console.log('Companion and farewell: keyboard/touch, board unchanged, live letter/signature, 320/390/1280px, seal cancellation/visibility and zero idle reduced RAF passed.');
}finally{await browser.close();}
