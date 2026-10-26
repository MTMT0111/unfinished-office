import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {levels,solve} from '../src/game.ts';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/Muton/AppData/Local/Programs/unfinished-office-tools/node_modules/playwright');
const out=path.resolve(import.meta.dirname,'../output/playwright');fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce',acceptDownloads:true});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
const state=()=>page.locator('#app').getAttribute('data-state');
const shot=name=>page.screenshot({path:path.join(out,name+'.png'),fullPage:true});
async function completeStation(index){
  const board=JSON.parse(await page.locator('#app').getAttribute('data-board')),route=await solve(levels[index],board);assert(route);
  await page.locator('#stage').focus();
  for(const action of route)await page.keyboard.press({up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',switch:'x'}[action]);
  assert.equal(await state(),'cleared');await page.locator('#next-level').click();assert.equal(await state(),'memory');
}
async function writeNote(note){
  if(!await page.locator('#memory-write').getAttribute('open'))await page.locator('#memory-write summary').click();
  await page.locator('#memory-note').fill(note);
}
async function selectSource(label){
  const value=await page.locator('#echo-material option').evaluateAll((options,label)=>options.find(option=>option.textContent.includes(label))?.value,label);assert.notEqual(value,undefined,`Source ${label} is available`);
  await page.locator('#echo-material').selectOption(value);
}
async function assertFits(){
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert(await page.locator('#echo-dialog').evaluate(dialog=>dialog.scrollWidth<=dialog.clientWidth));
  for(const id of ['echo-close','echo-update','echo-remove']){
    await page.locator('#'+id).scrollIntoViewIfNeeded();
    const box=await page.locator('#'+id).boundingBox();assert(box&&box.x>=0&&box.x+box.width<=await page.evaluate(()=>innerWidth));
  }
}
try{
  await page.goto(process.env.APP_URL||'http://127.0.0.1:4188');await page.locator('#sample-weather').click();await page.locator('#start').click();await completeStation(0);
  const note='第一次把城市天气画成一张卡片。';
  await writeNote(note);await page.locator('#memory-echo').click();await selectSource('个人留言');
  assert.equal(await page.locator('#echo-text').innerText(),note,'Unsaved memory note becomes an explicit source');
  await page.locator('[name=echo-kind][value=carry]').check();await page.locator('#echo-reflection').fill('带走画出原型的勇气');await page.locator('#echo-keep').click();
  assert(await page.locator('#echo-another').isVisible());await page.locator('#echo-another').click();
  assert(await page.locator('#echo-keep').isVisible());assert.equal(await page.locator('#echo-reflection').inputValue(),'','New material starts with a fresh reflection');
  assert(!(await page.locator('#echo-material').innerText()).includes('个人留言'),'Collected material cannot be selected twice');
  await selectSource('文件原文');const fileText=await page.locator('#echo-text').innerText();
  await page.locator('[name=echo-kind][value=kept]').check();await page.locator('#echo-reflection').fill('这是留下的真实原件');await page.locator('#echo-keep').click();
  await page.locator('#echo-another').click();await selectSource('已确认资料');const factText=await page.locator('#echo-text').innerText();
  await page.locator('[name=echo-kind][value=unresolved]').check();await page.locator('#echo-reflection').fill('还想继续核对的方向');await page.locator('#echo-keep').click();
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:740});await assertFits();if(width===390)await shot('echo-collection-dialog-mobile');}
  await page.locator('#echo-close').click();await page.locator('#memory-continue').click();await page.locator('#lamp').click();await page.locator('#echo-tab').click();
  const stars=page.locator('#result-echo-stars button');assert.equal(await stars.count(),3);assert((await stars.first().innerText()).includes('带走画出原型的勇气'));
  const fileStar=stars.filter({hasText:'这是留下的真实原件'});
  await fileStar.click();assert.equal(await page.locator('#echo-text').innerText(),fileText);await page.locator('#echo-remove').click();assert.equal(await stars.count(),2);
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:740});const bounds=await page.locator('#echo-feedback').boundingBox();
    assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width&&bounds.height<=100&&bounds.y+bounds.height<=740);
    if(width===390)await shot('echo-collection-undo-mobile');
  }
  await page.waitForFunction(()=>document.activeElement?.id==='echo-undo-remove');await page.locator('#echo-undo-remove').click();assert.equal(await stars.count(),3);assert(await page.locator('#echo-feedback').isHidden());
  await fileStar.click();await page.locator('#echo-remove').click();
  await page.locator('#result-echo-add').click();
  const values=await page.locator('#echo-material option').evaluateAll(options=>options.filter(option=>!option.textContent.includes('文件原文')).map(option=>option.value));assert(values.length);
  await page.locator('#echo-material').selectOption(values[0]);await page.locator('#echo-reflection').fill('占用撤回后的空位');await page.locator('#echo-keep').click();await page.locator('#echo-close').click();
  await page.locator('#echo-undo-remove').click();assert.equal(await stars.count(),4,'Undo finds a free slot without replacing the newly collected star');
  assert.equal(await stars.filter({hasText:'占用撤回后的空位'}).count(),1);assert.equal(await fileStar.count(),1);
  await fileStar.click();assert.equal(await page.locator('#echo-text').innerText(),fileText);assert.equal(await page.locator('#echo-chapter').inputValue(),'0');await page.locator('#echo-close').click();
  await fileStar.click();await page.locator('#echo-remove').click();await page.locator('#result-echo-add').click();await selectSource('文件原文');await page.locator('#echo-keep').click();await page.locator('#echo-close').click();
  assert(await page.locator('#echo-feedback').isHidden(),'Recollecting the removed source clears its undo record');assert.equal(await stars.count(),4);
  for(let i=0;i<3;i++){
    await page.locator('[data-result-page=memories]').click();await page.locator('#memory-album button').first().click();await writeNote('新的独立留言 '+i);await page.locator('#memory-echo').click();
    await page.locator('#echo-another').click();await selectSource('个人留言');await page.locator('#echo-keep').click();await page.locator('#echo-close').click();await page.locator('#memory-continue').click();await page.locator('#echo-tab').click();
  }
  assert.equal(await stars.count(),7);assert(await page.locator('#result-echo-add').isDisabled());
  await stars.first().click();assert(await page.locator('#echo-another').isHidden());assert(await page.locator('#echo-update').isEnabled());await page.locator('#echo-close').click();
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(width===390)await shot('echo-collection-atlas-mobile');}
  const download=page.waitForEvent('download');await page.locator('#save-book').click();const book=await download,filename=path.join(out,'echo-collection-book.html');await book.saveAs(filename);
  const saved=await browser.newPage();await saved.goto(new URL('file:///'+filename.replaceAll('\\','/')).href);
  assert.equal(await saved.locator('[data-echo-kind] details').count(),7);
  const snapshots=await saved.locator('[data-echo-kind] pre').allTextContents();assert(snapshots.includes(note));assert(snapshots.includes(fileText));assert(snapshots.includes(factText));await saved.close();
  await stars.first().click();await page.locator('#echo-remove').click();assert(await page.locator('#echo-feedback').isVisible());await page.locator('#replay').click();assert(await page.locator('#echo-feedback').isHidden(),'Replay cannot restore a previous journey');
  await page.goto(process.env.APP_URL||'http://127.0.0.1:4188');await page.locator('#sample-weather').click();await page.locator('#route-full').check();await page.locator('#start').click();await completeStation(0);
  await writeNote('第一站独有的留言');await page.locator('#memory-echo').click();await selectSource('个人留言');await page.locator('#echo-keep').click();await page.locator('#echo-another').click();await selectSource('文件原文');await page.locator('#echo-keep').click();await page.locator('#echo-close').click();await page.locator('#memory-continue').click();
  await completeStation(1);await writeNote('第二站独有的留言');await page.locator('#memory-echo').click();assert(await page.locator('#echo-keep').isVisible(),'A slot used by the previous station is not mistaken for this station');await selectSource('个人留言');await page.locator('#echo-keep').click();await page.locator('#echo-close').click();await page.locator('#memory-echo').click();
  assert.equal(await page.locator('#echo-text').innerText(),'第二站独有的留言');assert.equal(await page.locator('#echo-chapter').inputValue(),'1');assert(await page.locator('#echo-update').isVisible());
  assert.deepEqual(errors,[]);
  console.log('Echo collection passed: multiple sources per station, note auto-save, duplicate exclusion, fresh reflections, remove/undo with reused slots, recollection, seven-star capacity, export, replay reset, correct source stations and responsive dialogs.');
}catch(error){await shot('echo-collection-failure');throw error;}finally{await browser.close();}
