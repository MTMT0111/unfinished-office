import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';

// All GitHub and local API responses are fixtures: this test never reads a real account.
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=fileURLToPath(new URL('..',import.meta.url));
const vite=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:0,strictPort:false}});
await vite.listen();
const address=vite.httpServer.address(),base=`http://127.0.0.1:${address.port}`;
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const page=await browser.newPage({viewport:{width:1100,height:900},reducedMotion:'reduce'});
const errors=[],unexpected=[],upstream=[],heldHistory=[],heldDetails=[];let mode='anonymous',historyStarted=()=>{},detailStarted=()=>{};
page.on('pageerror',error=>errors.push(error.message));
const project={label:'Public fixture',origin:'github',repository:'fixture/public',private:false,files:[{path:'README.md',text:'# Public fixture\n用途：展示无需登录的公开项目。',truncated:false},{path:'notes.md',text:'可选的原始笔记。',truncated:false}],notes:['公开测试材料']};
const replacement={...project,label:'Replacement fixture',repository:'fixture/replacement',files:[{path:'README.md',text:'# Replacement fixture\n用途：验证新的项目。',truncated:false}]};
const commit={sha:'a'.repeat(40),subject:'真实提交说明',date:'2020-01-01',repository:'fixture/public'};
const hold=(route,data,pending)=>new Promise(resolve=>pending.push(async()=>{await route.fulfill({json:data}).catch(()=>{});resolve();}));
const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const publicResult={repositories:[{name:'fixture/public',description:'公开测试项目',private:false}]};
await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  const fulfill=data=>route.fulfill({json:data,headers:{'Access-Control-Allow-Origin':'*'}});
  if(url.hostname==='api.github.com'){
    upstream.push(url.pathname);
    if(url.pathname==='/search/repositories')return fulfill({items:[{full_name:'fixture/public',description:'公开测试项目',private:false}]});
    if(url.pathname==='/repos/fixture/public')return fulfill({name:'Public fixture',private:false,description:'无需登录的公开项目'});
    if(url.pathname==='/repos/fixture/public/readme')return fulfill({encoding:'base64',content:Buffer.from(project.files[0].text).toString('base64')});
    if(url.pathname==='/repos/fixture/public/commits')return fulfill([]);
    unexpected.push(url.href);return route.abort();
  }
  if(url.origin===base&&url.pathname.startsWith('/api/')){
    if(mode==='fallback')return route.fulfill({status:404,contentType:'text/html',body:'<html>No local API here</html>'});
    if(url.pathname==='/api/config')return fulfill({app:'unfinished-office',base:'https://api.example.com',model:'fixture',configured:false});
    if(url.pathname==='/api/github/status')return fulfill({available:mode!=='anonymous',loggedIn:false,publicAccess:true,authSource:'anonymous'});
    if(url.pathname==='/api/github/search')return fulfill(publicResult);
    if(url.pathname==='/api/github/repo'){
      if(mode==='limited')return route.fulfill({status:429,json:{error:'GitHub 匿名请求额度已用完，请稍后重试，也可登录提高额度。'}});
      if(mode==='private')return route.fulfill({status:404,json:{error:'没有找到公开仓库；如果它是私有仓库，请先登录有权限的 GitHub 账号。'}});
      return fulfill({project:url.searchParams.get('name')==='fixture/replacement'?replacement:project,...(mode==='expired'?{authSource:'anonymous',notice:'当前登录已失效，已改为读取公开项目；私有项目请重新登录。'}:{})});
    }
    if(url.pathname==='/api/github/commits'){
      if(mode==='history-held'){historyStarted();return hold(route,{commits:[commit]},heldHistory);}
      return fulfill({commits:mode==='detail-held'?[commit]:[]});
    }
    if(url.pathname==='/api/github/commit'){
      const data={commit:{...commit,changes:[{path:'src/old.ts',patch:'+过期请求的差异',status:'added',truncated:false}]}};
      if(mode==='detail-held'){detailStarted();return hold(route,data,heldDetails);}
      return fulfill(data);
    }
    unexpected.push(url.href);return route.abort();
  }
  if(url.origin===base)return route.continue();
  unexpected.push(url.href);return route.abort();
});
const openGithub=async()=>{await page.goto(base);await page.locator('#source-github').click();const expected=mode==='fallback'?'直接读取':mode==='anonymous'?'安装 GitHub CLI':'私有项目可选登录';await page.waitForFunction(text=>document.getElementById('github-account-state').textContent.includes(text),expected);};
const search=async query=>{await page.locator('#github-query').fill(query);await page.locator('#find-repository').click();};
try{
  await openGithub();assert(await page.locator('#github-login').isHidden());await search('public');await page.locator('#repository-results button').click();await page.locator('#materials').waitFor();
  assert((await page.locator('#materials-title').innerText()).includes('Public fixture'));assert.equal(upstream.length,0);
  await page.locator('#local-review').click();await page.locator('#confirm-panel').waitFor();assert((await page.locator('#confirm-title').innerText()).includes('Public fixture'));

  mode='fallback';await openGithub();assert((await page.locator('#github-account-state').innerText()).includes('直接读取'));await search('public');await page.locator('#repository-results button').click();await page.locator('#materials').waitFor();
  assert(upstream.includes('/search/repositories'));assert(upstream.includes('/repos/fixture/public/readme'));assert(upstream.includes('/repos/fixture/public/commits'));
  await page.locator('#local-review').click();await page.locator('#confirm-panel').waitFor();assert((await page.locator('#confirm-title').innerText()).includes('Public fixture'));

  const prior=upstream.length;mode='limited';await openGithub();await search('fixture/public');await page.locator('#import-error').filter({hasText:'额度'}).waitFor();assert.equal(upstream.length,prior);assert(await page.locator('#materials').isHidden());
  mode='private';await openGithub();await search('fixture/private');await page.locator('#import-error').filter({hasText:'私有仓库'}).waitFor();assert(await page.locator('#github-login').isVisible());assert.equal(upstream.length,prior);

  mode='expired';await openGithub();await search('fixture/public');await page.locator('#materials').waitFor();assert((await page.locator('#github-account-state').innerText()).includes('登录已失效'));assert(await page.locator('#github-login').isVisible());

  // README is usable while optional history remains unresolved. Continuing
  // cancels that supplement, rather than starting another blocking fetch.
  mode='history-held';await openGithub();let began=new Promise(resolve=>historyStarted=resolve);
  await search('fixture/public');await began;await page.locator('#materials').waitFor();assert(await page.locator('#local-review').isEnabled());
  await page.locator('#local-review').click();await page.locator('#confirm-panel').waitFor({timeout:2000});
  assert((await page.locator('#confirm-title').innerText()).includes('Public fixture'));
  await heldHistory.shift()();await settle();assert(await page.locator('#confirm-panel').isVisible());assert.equal(await page.locator('#milestone-list input').count(),0);

  mode='history-held';await openGithub();began=new Promise(resolve=>historyStarted=resolve);
  await search('fixture/public');await began;await page.locator('#materials-summary').click();await page.locator('#material-1').uncheck();
  await page.locator('#cancel-import').click();assert(await page.locator('#materials').isVisible());assert(await page.locator('#local-review').isEnabled());assert(!(await page.locator('#material-1').isChecked()));
  await heldHistory.shift()();await settle();assert.match(await page.locator('#history-status').textContent(),/已停止/);assert.equal(await page.locator('#milestone-list input').count(),0);
  await page.locator('#local-review').click();await page.locator('#confirm-panel').waitFor({timeout:2000});

  mode='history-held';await openGithub();began=new Promise(resolve=>historyStarted=resolve);
  await search('fixture/public');await began;await page.locator('#materials-summary').click();await page.locator('#material-1').uncheck();
  await heldHistory.shift()();await page.locator('#cancel-import').waitFor({state:'hidden'});
  assert(!(await page.locator('#material-1').isChecked()));assert.equal(await page.locator('#milestone-list input:checked').count(),1);

  mode='history-held';await openGithub();began=new Promise(resolve=>historyStarted=resolve);
  await search('fixture/public');await began;await page.locator('#cancel-import').click();mode='anonymous';await search('fixture/replacement');
  await page.locator('#materials-title').filter({hasText:'Replacement fixture'}).waitFor();
  await heldHistory.shift()();await settle();assert((await page.locator('#materials-title').innerText()).includes('Replacement fixture'));assert.equal(await page.locator('#milestone-list input').count(),0);
  await page.locator('#local-review').click();await page.locator('#confirm-panel').waitFor({timeout:2000});assert((await page.locator('#confirm-title').innerText()).includes('Replacement fixture'));

  mode='detail-held';await openGithub();began=new Promise(resolve=>detailStarted=resolve);
  await search('fixture/public');await began;assert.equal(await page.locator('#milestone-list input:checked').count(),1);assert(await page.locator('#local-review').isEnabled());
  await page.locator('#local-review').click();await page.locator('#confirm-panel').waitFor({timeout:2000});assert.equal(heldDetails.length,1);
  await heldDetails.shift()();await settle();assert((await page.locator('#confirm-title').innerText()).includes('Public fixture'));assert(!(await page.locator('#confirm-panel').innerText()).includes('过期请求的差异'));
  const filePage=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  filePage.on('pageerror',error=>errors.push(error.message));
  await filePage.route('https://api.github.com/**',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/search/repositories')return route.fulfill({json:{items:[{full_name:'fixture/public',description:'公开测试项目',private:false}]},headers:{'Access-Control-Allow-Origin':'*'}});
    return route.fulfill({status:404,json:{message:'Not Found'},headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await filePage.goto(new URL('../打开试玩.html',import.meta.url).href);
  await filePage.locator('#source-github').click();
  assert(await filePage.locator('#github-local-access').isVisible());
  assert((await filePage.locator('#github-account-state').innerText()).includes('仅查找公开'));
  await filePage.locator('#github-query').fill('public');await filePage.locator('#find-repository').click();
  await filePage.locator('#repository-results button').waitFor();
  assert((await filePage.locator('#repository-results').innerText()).includes('fixture/public'));
  await filePage.locator('#github-query').fill('fixture/private');await filePage.locator('#find-repository').click();
  await filePage.locator('#import-error').filter({hasText:'本机完整版'}).waitFor();
  const query='fixture/private & user:owner';await filePage.locator('#github-query').fill(query);
  const handoff=new URL(await filePage.locator('#github-local-link').getAttribute('href'));
  assert.equal(handoff.origin,'http://127.0.0.1:4188');assert.equal(handoff.search,'');
  assert.equal(new URLSearchParams(handoff.hash.slice(1)).get('github-query'),query);
  assert(await filePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  mode='anonymous';await page.goto('about:blank');await page.goto(base+'/'+handoff.hash);
  await page.locator('#github-source').waitFor({state:'visible'});
  assert(await page.locator('#github-source').isVisible());assert(await page.locator('#github-local-access').isHidden());
  assert.equal(await page.locator('#github-query').inputValue(),query);
  assert.equal(await page.locator('#repository-results button').count(),0,'handoff does not automatically search');
  await page.locator('#source-folder').click();
  await page.goto(base+'/#github-query=fixture%2Fpublic');
  await page.locator('#github-source').waitFor({state:'visible'});
  assert.equal(await page.locator('#github-query').inputValue(),'fixture/public');
  await filePage.close();
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  console.log('GitHub public: anonymous/private auth, cancellation, static public search, offline private-access guidance, mobile layout and query-preserving local-service handoff passed; no real GitHub or model requests.');
}finally{for(const release of [...heldHistory,...heldDetails])await release();await browser.close();await vite.close();}
