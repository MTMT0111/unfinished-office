import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {levels,move,solve} from '../src/game.ts';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/Muton/AppData/Local/Programs/unfinished-office-tools/node_modules/playwright');
const out=path.resolve(import.meta.dirname,'../output/playwright');fs.mkdirSync(out,{recursive:true});
const base=process.env.APP_URL||'http://127.0.0.1:4188';
const readme=path.resolve(import.meta.dirname,'../README.md'),original=fs.readFileSync(readme,'utf8');
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const errors=[],externalRequests=[],durations={};let page;
const keys={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',switch:'x'};

async function newPage(){
  const target=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'no-preference'});
  target.on('pageerror',error=>errors.push(error.message));
  await target.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.protocol==='http:'||url.protocol==='https:'){
      if(url.origin!==new URL(base).origin){externalRequests.push(url.href);return route.abort();}
    }
    return route.continue();
  });
  await target.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
    window.__cinematic={frames:new Set(),states:[]};
    window.requestAnimationFrame=callback=>{
      const id=request(now=>{window.__cinematic.frames.delete(id);callback(now);});
      window.__cinematic.frames.add(id);return id;
    };
    window.cancelAnimationFrame=id=>{window.__cinematic.frames.delete(id);cancel(id);};
    new MutationObserver(records=>{
      if(!records.some(record=>record.target.id==='app'))return;
      const state=document.getElementById('app')?.dataset.state,states=window.__cinematic.states;
      if(state&&states.at(-1)?.state!==state)states.push({state,at:performance.now()});
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-state']});
  });
  return target;
}
const state=()=>page.locator('#app').getAttribute('data-state');
const board=async()=>JSON.parse(await page.locator('#app').getAttribute('data-board'));
const waitState=expected=>page.waitForFunction(expected=>document.getElementById('app').dataset.state===expected,expected,{polling:50,timeout:11000});
const frame=()=>page.locator('#stage').evaluate(canvas=>canvas.toDataURL());
const progress=()=>page.locator('#ceremony-progress').evaluate(element=>element.value);
const shot=name=>page.screenshot({path:path.join(out,'cinematic-'+name+'.png'),fullPage:true});
const stageShot=name=>page.locator('#stage-frame').screenshot({path:path.join(out,'cinematic-'+name+'.png')});
async function frames(expected,label){
  assert.equal(await page.evaluate(()=>window.__cinematic.frames.size),expected,label);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.__cinematic.frames.size),expected,label+' remains stable');
}
async function visibility(hidden){
  await page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
}
async function pageshow(){
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
}
async function pixels(){
  const colors=await page.locator('#stage').evaluate(canvas=>{
    const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,colors=new Set();
    for(let i=0;i<data.length;i+=4)if(data[i+3])colors.add(`${data[i]},${data[i+1]},${data[i+2]}`);
    return colors.size;
  });
  assert(colors>30,`The stage must contain a rendered scene, got ${colors} colors`);
}
async function fits(buttons){
  const width=await page.evaluate(()=>innerWidth);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`No overflow at ${width}px`);
  for(const selector of buttons){
    const button=page.locator(selector),box=await button.boundingBox();
    assert(await button.isVisible(),`${selector} is visible at ${width}px`);
    assert(box&&box.width>=44&&box.height>=44,`${selector} must be at least 44px at ${width}px: ${JSON.stringify(box)}`);
    assert(box.x>=-1&&box.x+box.width<=width+1,`${selector} stays inside ${width}px viewport`);
  }
}
async function importActualProject(){
  await page.locator('#source-manual').click();
  await page.locator('#project-name').fill('烂尾事务所 · 本机原件');
  await page.locator('#project-file').setInputFiles(readme);
  await page.waitForFunction(()=>document.getElementById('file-note').textContent.includes('已读取'),undefined,{polling:50});
  assert.equal(await page.locator('#description').inputValue(),original);
  await page.locator('#arrange').click();assert.equal(await state(),'confirm');
  assert.equal(await page.locator('#edit-name').inputValue(),'烂尾事务所 · 本机原件');
  assert(await page.locator('#route-one').isChecked());
}
async function durationTo(next,expected){
  await waitState(next);
  const duration=await page.evaluate(next=>{
    const states=window.__cinematic.states,end=states.findLastIndex(item=>item.state===next);
    const start=states.slice(0,end).findLast(item=>item.state==='opening');
    return states[end].at-start.at;
  },next);
  assert(duration>=expected-300&&duration<=expected+2000,`${next} should follow ${expected}ms opening, got ${Math.round(duration)}ms`);
  return Math.round(duration);
}
async function modalMustFreeze(label){
  await page.locator('#open-settings').click();
  const before=await frame();await frames(0,label+' pauses for settings');
  await visibility(true);await frames(0,label+' remains paused while hidden');
  await visibility(false);await frames(0,label+' stays paused behind visible settings');
  await pageshow();await frames(0,label+' does not resume from pageshow behind settings');
  assert.equal(await frame(),before,label+' keeps the same picture while paused');
  await page.locator('#game-settings .primary').click();await frames(1,label+' resumes one loop after settings');
}

try{
  // Natural playback uses real elapsed time; controls and modal tests run separately.
  page=await newPage();await page.goto(base);assert.equal(await state(),'opening');
  durations.cover=await durationTo('input',6800);
  await importActualProject();await page.locator('#start').click();assert.equal(await state(),'opening');
  durations.journey=await durationTo('playing',7800);await frames(1,'Natural completion leaves one game loop');
  await pixels();await page.close();

  page=await newPage();await page.goto(base);await page.locator('#skip-opening').click();assert.equal(await state(),'input');
  await importActualProject();
  await page.locator('#project-showcase .showcase-originals summary').click();
  assert((await page.locator('#project-showcase pre').innerText()).includes(original.split(/\r?\n/)[0]));
  await shot('actual-project-original');
  await page.locator('#start').click();assert.equal(await state(),'opening');
  const initialBoard=await board(),chapterNames=[];
  for(let chapter=0;chapter<3;chapter++){
    assert.equal(await page.locator('#opening-panel').getAttribute('data-chapter'),String(chapter));
    const name=(await page.locator('#opening-chapter').innerText()).trim();assert(name,'Every chapter has a visible name');chapterNames.push(name);
    await page.waitForTimeout(650);await pixels();await stageShot('chapter-'+(chapter+1));
    if(chapter===0){await modalMustFreeze('Opening');assert.equal(await state(),'opening');assert.equal(await page.locator('#opening-panel').getAttribute('data-chapter'),'0');}
    if(chapter===2){
      for(const width of [320,390,1280]){
        await page.setViewportSize({width,height:844});await fits(['#opening-next','#skip-opening']);
        if(width===390)await stageShot('opening-mobile');
      }
    }
    await page.locator('#opening-next').click();
  }
  assert.equal(new Set(chapterNames).size,3,'The three chapter names differ');
  assert.equal(await state(),'playing');assert.deepEqual(await board(),initialBoard,'Advancing the opening does not move the board');
  await frames(1,'Manual completion leaves one game loop');await pixels();

  await page.locator('#open-settings').click();await frames(0,'Game pauses for settings');
  await page.locator('#settings-reduced').check();await page.locator('#game-settings .primary').click();
  assert.equal(await state(),'playing');await frames(0,'Reduced-motion game needs no idle RAF');
  const beforeBoard=await board(),beforeFrame=await frame(),direction=Object.keys(keys).find(direction=>direction!=='switch'&&move(levels[0],beforeBoard,direction));assert(direction);
  await page.locator('#stage').focus();await page.keyboard.press(keys[direction]);
  assert.notDeepEqual(await board(),beforeBoard,'Reduced-motion input changes the board');
  assert.notEqual(await frame(),beforeFrame,'Reduced-motion input redraws immediately');await frames(0,'A reduced-motion move does not leave a loop');
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844});await fits(['#solo-controls [data-move="up"]']);
    if(width===390)await shot('game-mobile');
  }
  const route=await solve(levels[0],await board());assert(route,'The first station remains solvable');
  await page.locator('#stage').focus();for(const action of route)await page.keyboard.press(keys[action]);
  assert.equal(await state(),'cleared');await frames(0,'Reduced-motion cleared board is static');
  await page.locator('#next-level').click();assert.equal(await state(),'memory');await frames(0,'Reduced-motion memory is static');
  const memoryFrame=await frame();await page.waitForTimeout(200);assert.equal(await frame(),memoryFrame);await pixels();
  await page.locator('#memory-continue').click();assert.equal(await state(),'waiting');await frames(0,'Reduced-motion waiting is static');

  await page.locator('#open-settings').click();await page.locator('#settings-reduced').uncheck();await page.locator('#game-settings .primary').click();
  await page.locator('#lamp').click();assert.equal(await state(),'fading');await frames(1,'Farewell has one loop');
  await page.waitForFunction(()=>document.getElementById('ceremony-progress').value>.07,undefined,{polling:50});
  await page.locator('#open-settings').click();const frozenProgress=await progress(),frozenFrame=await frame();
  await frames(0,'Farewell pauses for settings');await visibility(true);await visibility(false);await pageshow();
  await frames(0,'Farewell stays paused behind settings after visibility/pageshow');
  assert.equal(await state(),'fading');assert.equal(await progress(),frozenProgress);assert.equal(await frame(),frozenFrame);
  await page.locator('#game-settings .primary').click();await frames(1,'Farewell resumes after settings');
  await page.waitForFunction(before=>document.getElementById('ceremony-progress').value>before+.03,frozenProgress,{polling:50});
  await visibility(true);const hiddenProgress=await progress();await frames(0,'Hidden farewell pauses');
  assert.equal(await state(),'fading');assert.equal(await progress(),hiddenProgress);
  await visibility(false);await pageshow();await frames(1,'Visible farewell resumes exactly one loop');
  await page.waitForFunction(before=>document.getElementById('ceremony-progress').value>before+.03,hiddenProgress,{polling:50});
  for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});await fits(['#skip-ceremony']);}
  await stageShot('farewell-resumed');await page.locator('#skip-ceremony').click();assert.equal(await state(),'done');await frames(0,'Explicit farewell skip stops the loop');
  const stats=await page.locator('#journey-stats').innerText();
  await page.locator('#replay-ceremony').click();assert.equal(await state(),'fading');
  await page.locator('#open-settings').click();await page.locator('#settings-reduced').check();assert.equal(await state(),'done');
  await page.locator('#game-settings .primary').click();await frames(0,'Enabling reduced motion finishes farewell without a loop');
  assert.equal(await page.locator('#journey-stats').innerText(),stats,'Playback controls preserve completed progress');
  await page.locator('#replay-ceremony').click();assert.equal(await state(),'done');await frames(0,'Reduced-motion replay immediately shows the ending');

  await page.locator('#open-settings').click();await page.locator('#settings-reduced').uncheck();await page.locator('#game-settings .primary').click();
  await page.locator('#new-project').click();await page.locator('#sample-weather').click();await page.locator('#start').click();
  assert.equal(await state(),'opening');const skipBoard=await board();await page.locator('#skip-opening').click();
  assert.equal(await state(),'playing');assert.deepEqual(await board(),skipBoard);await frames(1,'Full opening skip leaves one game loop');
  assert.deepEqual(externalRequests,[],'No GitHub or model API requests are needed');assert.deepEqual(errors,[]);
  const report={browser:await browser.version(),durations,chapters:chapterNames,checks:['6.8s cover and 7.8s project opening','three chapter controls and full skip','actual local README imported unchanged','single RAF and modal/visibility/pageshow pause guards','zero idle RAF with reduced-motion movement and memory','farewell progress pauses, resumes and skips without changing progress','320/390/1280px layout and 44px controls'],errors};
  fs.writeFileSync(path.join(out,'cinematic-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}catch(error){if(page&&!page.isClosed())await shot('failure');throw error;}finally{await browser.close();}
