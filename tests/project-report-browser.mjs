import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import {parseAnalysis} from '../src/analysis.ts';

const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/Muton/AppData/Local/Programs/unfinished-office-tools/node_modules/playwright');
const out=path.resolve(import.meta.dirname,'../output/playwright');fs.mkdirSync(out,{recursive:true});
const vite=await createServer({server:{host:'127.0.0.1',port:0,watch:{ignored:['**/output/playwright/**']}}});await vite.listen();
const base=`http://127.0.0.1:${vite.httpServer.address().port}`;
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce',acceptDownloads:true}),errors=[],external=[];
page.on('pageerror',error=>errors.push(error.message));let analyzed=0;
const original='# 档案小屋\n用途：把项目原件整理成可核对的档案。\n已完成：说明自述已有原件列表。\n结构：档案分为原件列表和阅读面板。\n流程：选择文件后在阅读面板显示原文。\n技术：说明列出 TypeScript。\n计划：以后增加标签检索。\n外来文字：<img src=x onerror="window.reportInjected=true">\n'+('项目材料只代表当时留下的片段。\n'.repeat(400));
const pathName='项目说明.txt';
await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(['http:','https:'].includes(url.protocol)&&url.origin!==base){external.push(url.href);return route.abort();}
  if(url.pathname==='/api/config')return route.fulfill({json:{app:'unfinished-office',base:'https://api.deepseek.com',model:'fixture',configured:true}});
  if(url.pathname==='/api/analyze'){
    analyzed++;const {project}=route.request().postDataJSON();assert.equal(project.files.length,1);assert.equal(project.files[0].path,pathName);assert(project.files[0].truncated);
    const response={facts:{purpose:{value:'把项目原件整理成可核对的档案。',path:pathName,quote:'用途：把项目原件整理成可核对的档案。'},completed:{value:'说明自述已有原件列表。',path:pathName,quote:'已完成：说明自述已有原件列表。'}},keywords:[{category:'tech',text:'TypeScript',path:pathName,quote:'技术：说明列出 TypeScript。'}],review:[{text:'标签检索写在计划中，当前状态需要核对。',path:pathName,quote:'计划：以后增加标签检索。'}],report:[
      {category:'structure',kind:'description',text:'说明把档案划分为原件列表和阅读面板。',path:pathName,quote:'结构：档案分为原件列表和阅读面板。'},
      {category:'flow',kind:'description',text:'资料描述选择文件后会在阅读面板显示原文。',path:pathName,quote:'流程：选择文件后在阅读面板显示原文。'},
      {category:'status',kind:'plan',text:'资料计划增加标签检索，当前状态待核对。',path:pathName,quote:'计划：以后增加标签检索。'},
      {category:'tech',kind:'implementation',text:'伪造的发布成功结论',path:'invented.ts',quote:'已经发布成功'}
    ]};
    return route.fulfill({json:{identity:parseAnalysis(JSON.stringify(response),project)}});
  }
  return route.continue();
});
async function expand(details){if(!await details.evaluate(node=>node.open))await details.locator(':scope > summary').click();}
const state=()=>page.locator('#app').getAttribute('data-state');
const shot=name=>page.screenshot({path:path.join(out,'project-report-'+name+'.png'),fullPage:true});
async function downloadReport(container,name){
  const event=page.waitForEvent('download');await container.locator('.report-download').click();
  const file=await event,target=path.join(out,name+'.md');await file.saveAs(target);return fs.readFileSync(target,'utf8');
}
try{
  await page.goto(base);assert.equal(await state(),'input');await page.locator('#source-manual').click();await page.locator('#project-name').fill('档案小屋');await page.locator('#description').fill(original);
  await page.locator('#analyze-text').click();await page.locator('#analyze-project').click();await page.locator('#confirm-panel').waitFor();assert.equal(analyzed,1);
  await expand(page.locator('#preflight-project > details'));
  const confirm=page.locator('#confirm-keywords'),report=confirm.locator('.project-report');
  assert((await report.locator('.report-scope').innerText()).includes('1 份被截取'));
  await expand(report.locator('.report-body'));
  assert((await report.innerText()).includes('原件列表和阅读面板'));assert(!(await report.innerText()).includes('伪造的发布成功结论'));
  const structure=report.locator('[data-report-section=structure]');await structure.locator('.report-evidence > summary').click();
  assert.equal(await structure.locator('.report-quote').innerText(),'结构：档案分为原件列表和阅读面板。');
  await structure.locator('.report-original > summary').click();
  assert((await structure.locator('pre').innerText()).includes('<img src=x onerror="window.reportInjected=true">'));
  assert.equal(await page.locator('.report-original img').count(),0);assert.equal(await page.evaluate(()=>window.reportInjected),undefined);
  await structure.locator('.report-original > summary').click();
  const initial=await downloadReport(confirm,'project-report-confirm');assert.match(initial,/项目说明\\?\.txt/);assert(initial.includes('结构：档案分为原件列表和阅读面板。'));assert(initial.includes('被截取'));assert(!initial.includes('伪造的发布成功结论'));
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Report fits ${width}px`);
    const button=await report.locator('.report-download').boundingBox();assert(button&&button.height>=44&&button.width>=44);
    if(width===390)await shot('mobile');
  }
  await shot('desktop');
  await page.locator('[data-preflight=heart]').click();await page.locator('#edit-facts summary').click();await page.locator('#edit-purpose').fill('现在用于整理我亲自核对过的资料。');await page.locator('[data-preflight=project]').click();
  await expand(confirm.locator('.report-body'));assert((await confirm.locator('[data-report-section=purpose]').innerText()).includes('现在用于整理我亲自核对过的资料。'));
  const previewBuilt=await confirm.locator('[data-report-section=built] .report-item-meta').first().textContent();assert(previewBuilt.includes('待核对'));assert(!previewBuilt.includes('你已核对'));
  const edited=await downloadReport(confirm,'project-report-edited');assert(edited.includes('现在用于整理我亲自核对过的资料。'));assert(edited.includes('你已核对'));
  await page.locator('#start').click();assert.equal(await state(),'playing');await page.locator('#skip').click();await page.locator('#lamp').click();assert.equal(await state(),'done');
  await page.locator('[data-result-page=project]').click();await expand(page.locator('#result-project .result-dossier'));
  const result=page.locator('#result-keywords');assert(await result.locator('.report-download').isVisible());
  assert((await result.locator('[data-report-section=built] .report-item-meta').first().textContent()).includes('你已核对'));
  const final=await downloadReport(result,'project-report-result');assert.equal(final.replaceAll('你已核对','待核对'),edited.replaceAll('你已核对','待核对'),'Confirmation changes review status but preserves report content and evidence');
  await page.locator('#new-project').click();await page.locator('#sample-weather').click();await expand(page.locator('#preflight-project > details'));
  await expand(page.locator('#confirm-keywords .report-body'));
  assert((await page.locator('#confirm-keywords [data-report-section=built]').innerText()).includes('静态天气卡片'));
  assert((await page.locator('#confirm-keywords [data-report-section=flow]').innerText()).includes('资料未说明'));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.equal(analyzed,1);
  console.log('Project report passed: validated optional API observations, legacy fallback, source scope and truncation, expandable exact originals, safe literal content, editable facts, confirmation/result Markdown downloads and 320/390/1280px layout.');
}catch(error){await shot('failure');throw error;}finally{await browser.close();await vite.close();}
