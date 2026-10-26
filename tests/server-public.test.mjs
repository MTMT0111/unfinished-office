import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../server.mjs';

const headers={'X-Project-Review':'1'};
const unavailable=async()=>{throw Object.assign(new Error('gh unavailable'),{code:'ENOENT'});};
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...extra}});
async function serve(t,options){
  const app=createApp({ghRun:unavailable,config:{base:'https://api.example.com',model:'test',key:'private-server-key'},...options});
  app.listen(0,'127.0.0.1');await once(app,'listening');
  t.after(()=>{app.closeAllConnections();app.close();});
  return `http://127.0.0.1:${app.address().port}`;
}

test('没有 GitHub CLI 也能匿名搜索、读取 README、历史和提交详情',async t=>{
  const sha='b'.repeat(40),calls=[];
  const commit={sha,commit:{message:'first card',author:{name:'Fixture'},committer:{date:'2020-05-01T08:00:00Z'}},files:[{filename:'src/card.ts',status:'added',patch:'+const city = "Beijing";'}]};
  const base=await serve(t,{fetchImpl:async(target,request)=>{
    const url=new URL(target);calls.push(url);assert.equal(url.origin,'https://api.github.com');assert.equal(request.headers.Authorization,undefined);assert.equal(request.redirect,'error');
    if(url.pathname==='/search/repositories')return json({items:[{full_name:'owner/weather',description:'weather project',private:false}]});
    if(url.pathname==='/repos/owner/weather')return json({name:'weather',private:false,language:'TypeScript'});
    if(url.pathname==='/repos/owner/weather/readme')return json({encoding:'base64',content:Buffer.from('# Weather\n城市天气').toString('base64')});
    if(url.pathname==='/repos/owner/weather/commits')return json([commit]);
    if(url.pathname==='/repos/owner/weather/commits/'+sha)return json(commit);
    throw new Error('unexpected upstream URL');
  }});
  const status=await (await fetch(base+'/api/github/status',{headers})).json();assert.deepEqual(status,{available:false,loggedIn:false,publicAccess:true,authSource:'anonymous'});
  const search=await (await fetch(base+'/api/github/search?q=weather',{headers})).json();assert.equal(search.repositories[0].name,'owner/weather');
  const repo=await (await fetch(base+'/api/github/repo?name=owner/weather',{headers})).json();assert.equal(repo.project.repository,'owner/weather');assert(repo.project.files.some(file=>file.text.includes('城市天气')));assert(repo.project.notes.some(note=>note.includes('仅使用公开')));
  const history=await (await fetch(base+'/api/github/commits?name=owner/weather&before=2020-05-02',{headers})).json();assert.equal(history.commits[0].sha,sha);assert(calls.some(url=>url.searchParams.get('until')==='2020-05-02T23:59:59Z'));
  const detail=await (await fetch(base+'/api/github/commit?name=owner/weather&sha='+sha,{headers})).json();assert.equal(detail.commit.changes[0].path,'src/card.ts');assert(!JSON.stringify({status,search,repo,history,detail}).includes('private-server-key'));
});

test('过期登录或已安装但未登录不阻止公开仓库读取',async t=>{
  let requests=0;const base=await serve(t,{ghRun:async()=>{throw new Error('not logged in: do not expose this');},fetchImpl:async()=>{requests++;return json({items:[]});}});
  const result=await fetch(base+'/api/github/search?q=example',{headers});assert.equal(result.status,200);assert.deepEqual((await result.json()).repositories,[]);assert.equal(requests,1);
  const status=await (await fetch(base+'/api/github/status',{headers})).json();assert.equal(status.available,true);assert.equal(status.loggedIn,false);
});

test('登录检查后凭据失效时搜索、仓库和提交自动转为匿名，私有仓库仍提示登录',async t=>{
  const sha='c'.repeat(40),calls=[];
  const commit={sha,commit:{message:'public commit',committer:{date:'2021-01-01T00:00:00Z'}},files:[]};
  const base=await serve(t,{ghRun:async args=>{
    if(args[0]==='auth')return '';
    throw Object.assign(new Error('private credential diagnostic'),{stderr:'gh: Bad credentials (HTTP 401)'});
  },fetchImpl:async(target,request)=>{
    assert.equal(request.headers.Authorization,undefined);const url=new URL(target);calls.push(url.pathname);
    if(url.pathname==='/search/repositories')return json({items:[{full_name:'owner/public',private:false}]});
    if(url.pathname==='/repos/owner/private')return json({},404);
    if(url.pathname==='/repos/owner/public')return json({name:'public',private:false});
    if(url.pathname.endsWith('/readme'))return json({},404);
    if(url.pathname.endsWith('/commits'))return json([commit]);
    if(url.pathname.endsWith('/'+sha))return json(commit);
    throw new Error('unexpected upstream request');
  }});
  for(const route of ['/api/github/search?q=public','/api/github/repo?name=owner/public','/api/github/commits?name=owner/public','/api/github/commit?name=owner/public&sha='+sha]){
    const result=await fetch(base+route,{headers});assert.equal(result.status,200);const data=await result.json();assert.equal(data.authSource,'anonymous');assert.match(data.notice,/登录已失效.*公开项目/);assert(!JSON.stringify(data).includes('private credential diagnostic'));
  }
  const privateRepo=await fetch(base+'/api/github/repo?name=owner/private',{headers});assert.equal(privateRepo.status,404);assert.match((await privateRepo.json()).error,/私有仓库.*登录/);assert(calls.includes('/repos/owner/public/readme'));
});

test('匿名 404 提示核对链接或私有登录，限流、拒绝访问与断网不会伪装仓库不存在',async t=>{
  let mode=404;const base=await serve(t,{fetchImpl:async()=>{
    if(mode==='network')throw new TypeError('private upstream diagnostic');
    return json({message:'private upstream diagnostic'},typeof mode==='number'?mode:403,mode==='rate'?{'x-ratelimit-remaining':'0'}:{});
  }});
  for(const [value,status,words] of [[404,404,/私有仓库.*登录/],[403,403,/拒绝.*权限/],['rate',429,/匿名.*额度/],[429,429,/额度/],['network',502,/网络/]]){
    mode=value;const result=await fetch(base+'/api/github/repo?name=owner/repo',{headers});assert.equal(result.status,status);const body=await result.text();assert.match(body,words);assert(!body.includes('private upstream diagnostic'));
  }
});

test('README 404 允许保留仓库信息，README 限流或断网返回实际错误',async t=>{
  let failure=404;const base=await serve(t,{fetchImpl:async target=>target.endsWith('/readme')?json({},failure):json({name:'repo',private:false})});
  let result=await fetch(base+'/api/github/repo?name=owner/repo',{headers});assert.equal(result.status,200);assert.equal((await result.json()).project.files.length,1);
  failure=429;result=await fetch(base+'/api/github/repo?name=owner/repo',{headers});assert.equal(result.status,429);assert.match((await result.json()).error,/额度/);
});

test('GitHub 超时取消连接和响应体，错误可重试',async t=>{
  let mode='connect',aborts=0;const base=await serve(t,{githubTimeoutMs:100,fetchImpl:async(_,request)=>{
    request.signal.addEventListener('abort',()=>aborts++,{once:true});
    if(mode==='ok')return json({items:[]});
    if(mode==='body')return new Response(new ReadableStream({start(controller){request.signal.addEventListener('abort',()=>controller.error(new Error('aborted')),{once:true});}}));
    return new Promise((_,reject)=>request.signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));
  }});
  for(mode of ['connect','body']){const result=await fetch(base+'/api/github/search?q=weather',{headers});assert.equal(result.status,504);assert.match((await result.json()).error,/超时/);}
  assert.equal(aborts,2);mode='ok';assert.equal((await fetch(base+'/api/github/search?q=weather',{headers})).status,200);
});

test('取消浏览器 GitHub 请求会中止匿名上游请求',async t=>{
  let entered,stopped;const began=new Promise(r=>entered=r),ended=new Promise(r=>stopped=r);
  const base=await serve(t,{fetchImpl:async(_,request)=>{entered();return new Promise((_,reject)=>request.signal.addEventListener('abort',()=>{stopped();reject(new Error('aborted'));},{once:true}));}});
  const controller=new AbortController(),pending=fetch(base+'/api/github/search?q=weather',{headers,signal:controller.signal});
  await began;controller.abort();await assert.rejects(pending);await Promise.race([ended,new Promise((_,reject)=>setTimeout(()=>reject(new Error('upstream was not cancelled')),1500))]);
});

test('匿名无效输入和未标记请求不访问上游，登录入口缺 CLI 不影响公开能力',async t=>{
  let requests=0;const base=await serve(t,{fetchImpl:async()=>{requests++;throw new Error('unexpected network');}});
  for(const route of ['/api/github/search?q=','/api/github/repo?name=bad','/api/github/commits?name=owner/repo&before=2023-02-30','/api/github/commit?name=owner/repo&sha=main'])assert.equal((await fetch(base+route,{headers})).status,400);
  assert.equal((await fetch(base+'/api/github/search?q=test')).status,405);assert.equal(requests,0);
  const login=await fetch(base+'/api/github/login',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'});assert.equal(login.status,503);assert.match((await login.json()).error,/公开仓库无需登录/);
});

test('登录状态检查超时不启动登录窗口',async t=>{
  let aborted=false;const base=await serve(t,{githubTimeoutMs:80,ghRun:async(_,options)=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>{aborted=true;reject(new Error('aborted'));},{once:true})),fetchImpl:async()=>{throw new Error('unexpected network');}});
  const result=await fetch(base+'/api/github/login',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'});assert.equal(result.status,504);assert.match((await result.json()).error,/超时/);assert.equal(aborted,true);
});
