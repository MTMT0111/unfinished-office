import {test} from 'node:test';
import assert from 'node:assert/strict';
import {example} from '../src/input.ts';
import {levels,newBoard,newJourney} from '../src/game.ts';
import {nearEcho,projectEcho,echoRows,echoPoint,echoAt,echoKinds,echoCategoryLabels,classifyEcho,echoSourceKind,echoSummary,echoCandidates,echoStation,echoSignature,nextEchoSlot,MAX_ECHOES,type Echo} from '../src/echo.ts';
import {memoryBookHtml} from '../src/memory.ts';

test('回声只在靠近微光或拾取之后出现；听见不会改变棋盘',()=>{
  const board=newBoard(levels[0]),before=structuredClone(board);
  assert.equal(nearEcho(levels[0],board),false);assert.deepEqual(board,before);
  assert.equal(nearEcho(levels[0],{...board,ghost:{x:4,y:2}}),true);
  assert.equal(nearEcho(levels[0],{...board,found:true}),true);
});
test('回声摘录原始差异、文件或确认事实，缺失内容明确留白',()=>{
  const id=example('weather'),j=newJourney();
  id.milestones=[{sha:'a'.repeat(40),subject:'first card',date:'2020-01-01',repository:'owner/weather',changes:[{path:'card.ts',patch:'-old\n+new',status:'modified',truncated:false}],diary:[{text:'不该摘录的推断',path:'card.ts',quote:'new'}]}];
  const echo=projectEcho(id,0,j);assert.equal(echo.text,'-old\n+new');assert(echo.source.includes('card.ts'));assert(echo.url?.endsWith('a'.repeat(40)));
  id.milestones=[];id.sourceFiles=[{path:'README.md',text:'🌙'.repeat(500),truncated:false}];
  assert.equal(Array.from(projectEcho(id,0,j).text.split('\n')[0]).length,420);
  id.sourceFiles=[];id.facts.purpose.confirmed=true;assert.equal(projectEcho(id,0,j).text,id.facts.purpose.value);
  id.facts.purpose.confirmed=false;assert(projectEcho(id,0,j).source.includes('旅途象征'));
  j.notes[2]='用户写下的回忆';assert.equal(projectEcho(id,2,j).text,j.notes[2]);
});
test('星图只记录收下的回声，确定布局，导出保留快照并转义原文',()=>{
  const id=example('weather'),j=newJourney();id.facts.purpose.confirmed=true;id.facts.purpose.value='<script>原文</script>';
  id.sourceFiles=[];const echo=projectEcho(id,0,j);j.echoes={0:echo};id.facts.purpose.value='新内容';
  assert.equal(echoRows(j).length,1);assert.equal(echoRows(newJourney()).length,0);
  assert.deepEqual(echoPoint(echo),echoPoint(structuredClone(echo)));
  const p=echoPoint(echo);assert.equal(echoAt(j,p.x,p.y)?.index,0);assert.equal(echoAt(j,380,200),undefined);
  for(let i=0;i<7;i++){const point=echoPoint({...echo,index:i});assert(point.x>=0&&point.x<384&&point.y<55);}
  const html=memoryBookHtml(id,j,'data:image/png;base64,AAAA');assert(html.includes('回声星图'));assert(html.includes('&lt;script&gt;原文&lt;/script&gt;'));assert(!html.includes('<script>'));
  assert(!memoryBookHtml(id,newJourney(),'data:image/png;base64,AAAA').includes('回声星图'));
});

test('默认分类依照来源，旧快照稳定兼容；手动分类不改写内容或来源',()=>{
  const id=example('weather'),j=newJourney();id.sourceFiles=[];
  id.facts.completed.confirmed=true;id.facts.unfinished.confirmed=true;
  const kept=projectEcho(id,1,j),unresolved=projectEcho(id,4,j);
  assert.equal(classifyEcho(kept),'kept');assert.equal(echoSourceKind(kept),'fact');
  assert.equal(classifyEcho(unresolved),'unresolved');
  j.farewellNote='学会把边界说明白';const carry=projectEcho(id,6,j);
  assert.equal(classifyEcho(carry),'carry');assert.equal(echoSourceKind(carry),'note');
  const legacy:Echo={index:5,title:'你曾留下的话',text:'仍然想保留这个念头',source:'你亲手写下的文字'};
  assert.equal(classifyEcho(legacy),'unresolved');assert.equal(classifyEcho(structuredClone(legacy)),'unresolved');
  const changed:Echo={...legacy,kind:'carry'};assert.equal(classifyEcho(changed),'carry');
  assert.deepEqual({...changed,kind:undefined},{...legacy,kind:undefined});assert.equal(legacy.kind,undefined);
  assert.equal(echoSourceKind({index:0,title:'旧提交',text:'真实提交说明',source:'GitHub · abcdefg'}),'commit');
  assert.equal(echoSourceKind({index:0,title:'README.md',text:'原文',source:'项目原件 · README.md'}),'file');
  assert.equal(echoSourceKind({index:0,title:'未知',text:'无法确认',source:'不明标签'}),'symbol');
});

test('候选仅提供已有原文和确认资料，去重限六项，空内容不伪造成果',()=>{
  const id=example('weather'),j=newJourney();
  for(const field of ['purpose','completed','unfinished'] as const)id.facts[field].confirmed=true;
  id.milestones=[{sha:'a'.repeat(40),subject:'卡片原型',date:'2020-01-01',repository:'owner/weather',changes:[{path:'card.ts',patch:'+真实代码',status:'added',truncated:false}]}];
  j.notes[0]='记得第一次画出卡片';
  const candidates=echoCandidates(id,0,j);
  assert.equal(candidates.length,6);assert.deepEqual(candidates[0],projectEcho(id,0,j));
  assert.deepEqual(new Set(candidates.map(echo=>echoSourceKind(echo))),new Set(['commit','note','fact','file']));
  assert(candidates.every(echo=>echo.index===0));
  assert.equal(new Set(candidates.map(echo=>JSON.stringify(echo))).size,candidates.length);
  assert(candidates.some(echo=>echo.text===id.facts.unfinished.value&&classifyEcho(echo)==='unresolved'));
  const empty=example('weather');empty.sourceFiles=[{path:'empty.md',text:'  ',truncated:false}];
  empty.milestones=[{sha:'b'.repeat(40),subject:'  ',date:'2020-01-01'}];
  j.notes[0]=' ';const blank=echoCandidates(empty,0,j);
  assert.equal(blank.length,1);assert.equal(blank[0].sourceKind,'symbol');assert.equal(classifyEcho(blank[0]),'unresolved');
  // A genuine source elsewhere still remains available at a station with no own source.
  empty.sourceFiles=[{path:'notes.md',text:'实际保留的文字',truncated:false}];
  const atLibrary=echoCandidates(empty,5,newJourney());assert.equal(atLibrary[0].sourceKind,'file');
});

test('分类统计区分原文和象征，不将星数当作完成度',()=>{
  const j=newJourney();assert.deepEqual(echoSummary(j),{counts:{kept:0,unresolved:0,carry:0},hasEvidence:false,evidenceCount:0,symbolCount:0});
  j.echoes={0:{index:0,title:'留白',text:'暂无资料',source:'旅途象征',kind:'kept',sourceKind:'symbol'}};
  assert.deepEqual(echoSummary(j),{counts:{kept:1,unresolved:0,carry:0},hasEvidence:false,evidenceCount:0,symbolCount:1});
  j.echoes[1]={index:1,title:'留言',text:'这次学会了暂停',source:'你亲手写下的文字',kind:'carry',sourceKind:'note'};
  const summary=echoSummary(j);assert.equal(summary.counts.carry,1);assert.equal(summary.hasEvidence,true);assert.equal(summary.evidenceCount,1);assert.equal(summary.symbolCount,1);
});

test('每类七颗星互不遮挡且命中对应快照，分类区域共享同一坐标',()=>{
  for(const [categoryIndex,kind] of echoKinds.entries()){
    const j=newJourney();j.echoes=Object.fromEntries(Array.from({length:7},(_,index)=>[index,{index,title:'同一标题',text:'同一原文',source:'你亲手写下的文字',kind}]));
    const rows=echoRows(j),points=rows.map(echoPoint);
    for(const [index,point] of points.entries()){
      assert(point.x>=categoryIndex*128+10&&point.x<(categoryIndex+1)*128-10);assert(point.y>6&&point.y<55);
      assert.equal(echoAt(j,point.x,point.y)?.index,index);
      for(const other of points.slice(index+1))assert(Math.hypot(other.x-point.x,other.y-point.y)>20);
    }
  }
});

test('导出保留手选类别、原文快照与独立注记，转义来源并限制注记长度',()=>{
  const id=example('weather'),j=newJourney(),source='<img src=x onerror=alert(1)>',text='<script>旧原文</script>';
  j.echoes={0:{index:0,title:'<原件>',text,source,sourceKind:'file',kind:'carry',reflection:'💡'.repeat(119)+'<&尾字',url:'javascript:alert(1)'}};
  id.sourceFiles=[{path:'new.md',text:'更新的原文',truncated:false}];
  const html=memoryBookHtml(id,j,'data:image/png;base64,AAAA');
  assert(html.includes('data-echo-kind="carry"'));assert(html.includes(echoCategoryLabels.carry));
  assert(html.includes('&lt;script&gt;旧原文&lt;/script&gt;'));assert(html.includes('文件原文 · &lt;img src=x onerror=alert(1)&gt;'));
  assert(html.includes('我的注记：'+'💡'.repeat(119)+'&lt;'));assert(!html.includes('尾字'));assert(!html.includes('javascript:'));
  assert.equal(j.echoes[0].text,text);assert.equal(j.echoes[0].reflection,'💡'.repeat(119)+'<&尾字');
});

test('全程共七个收藏槽，优先来源站空槽，满额后只能复用已撤回的槽',()=>{
  const j=newJourney(),slots:number[]=[];
  assert.equal(MAX_ECHOES,7);
  for(let i=0;i<7;i++){
    const slot=nextEchoSlot(j,2);assert.notEqual(slot,undefined);slots.push(slot!);
    (j.echoes??={})[slot!]={index:slot!,station:2,title:'片段 '+i,text:'原文 '+i,source:'项目原件 · '+i+'.md',sourceKind:'file'};
  }
  assert.deepEqual(slots,[2,0,1,3,4,5,6]);
  const full=structuredClone(j);assert.equal(nextEchoSlot(j),undefined);assert.equal(nextEchoSlot(j,6),undefined);assert.deepEqual(j,full);
  delete j.echoes![3];assert.equal(nextEchoSlot(j,2),3);assert.equal(nextEchoSlot(j,3),3);
  const survivors=echoRows(j);j.echoes![3]={index:3,station:6,title:'告别短信',text:'谢谢这段同行',source:'你亲手写下的文字',sourceKind:'note'};
  assert.equal(nextEchoSlot(j),undefined);assert.equal(echoStation(j.echoes![3]),6);
  for(const survivor of survivors)assert.strictEqual(j.echoes![survivor.index],survivor);
  for(const invalid of [-1,7,1.5,NaN,Infinity])assert.equal(nextEchoSlot(newJourney(),invalid),0);
});

test('同一站可以连续收下七份不同原件，来源站不变且星位分别可点击',()=>{
  const id=example('weather'),j=newJourney();
  id.sourceFiles=Array.from({length:7},(_,i)=>({path:`source-${i}.md`,text:`第 ${i} 份真实原文`,truncated:false}));
  j.visited=[0];
  for(let i=0;i<7;i++){
    const candidate=echoCandidates(id,0,j,echoRows(j))[0];assert(candidate);assert.equal(candidate.title,`source-${i}.md`);
    const slot=nextEchoSlot(j,0);assert.notEqual(slot,undefined);
    (j.echoes??={})[slot!]={...candidate,index:slot!,station:0};
  }
  const rows=echoRows(j);assert.equal(rows.length,7);assert(rows.every(echo=>echoStation(echo)===0));
  assert.equal(new Set(rows.map(echoSignature)).size,7);assert.equal(nextEchoSlot(j,0),undefined);
  assert.deepEqual(echoCandidates(id,0,j,rows),[]);
  for(const echo of rows){const point=echoPoint(echo);assert.strictEqual(echoAt(j,point.x,point.y),echo);}
  const html=memoryBookHtml(id,j,'data:image/png;base64,AAAA');
  for(let i=0;i<7;i++)assert(html.includes(`第 ${i} 份真实原文`));
});

test('旧快照来源类型归一化参与去重，换槽、换分类与补注不能重复收藏原文',()=>{
  const id=example('weather'),j=newJourney(),candidate=echoCandidates(id,0,j)[0];
  const {sourceKind:_,...oldSnapshot}=candidate;
  const saved:Echo={...oldSnapshot,index:5,station:3,kind:'carry',reflection:'我的新注记'};
  assert.equal(echoSignature(saved),echoSignature(candidate));
  assert.deepEqual(echoCandidates(id,0,j,[saved]),[]);
  const sources=[
    ['GitHub · 2020-01-01 · abcdef0','commit'],['项目原件 · README.md','file'],
    ['README 明确提到','fact'],['你亲手写下的文字','note'],['旅途象征 · 尚无资料或留言','symbol'],
  ] as const;
  for(const [source,sourceKind] of sources){
    const legacy:Echo={index:0,title:'快照',text:'所选原文',source};
    assert.equal(echoSignature(legacy),echoSignature({...legacy,index:6,station:1,sourceKind,kind:'unresolved',reflection:'注记'}));
  }
  id.sourceFiles![0].text+='\n后来写入的新内容';
  const changed=echoCandidates(id,0,j,[saved]);assert.equal(changed.length,1);assert.notEqual(echoSignature(changed[0]),echoSignature(saved));
});

test('先排除已收原文再截取六项候选，最后一份材料不会被截断隐藏',()=>{
  const id=example('weather'),j=newJourney();
  id.sourceFiles=Array.from({length:7},(_,i)=>({path:`page-${i}.txt`,text:`独立材料 ${i}`,truncated:false}));
  const first=echoCandidates(id,0,j);assert.equal(first.length,6);assert(!first.some(echo=>echo.title==='page-6.txt'));
  const saved=first.map((echo,index)=>({...echo,index,station:0}));
  const next=echoCandidates(id,0,j,saved);assert.equal(next.length,1);assert.equal(next[0].title,'page-6.txt');
  assert.deepEqual(echoCandidates(id,0,j,[...saved,{...next[0],index:6,station:0}]),[]);
});

test('真实材料耗尽不变成象征留白，原本无材料的留白也只能收藏一次',()=>{
  const id=example('weather'),j=newJourney();
  id.sourceFiles=[];id.facts.completed.confirmed=true;
  const actual=echoCandidates(id,0,j);assert.equal(actual.length,1);assert.equal(actual[0].sourceKind,'fact');
  assert.deepEqual(echoCandidates(id,0,j,actual),[]);
  id.facts.completed.confirmed=false;
  const blank=echoCandidates(id,0,j);assert.equal(blank.length,1);assert.equal(blank[0].sourceKind,'symbol');
  assert.deepEqual(echoCandidates(id,0,j,blank),[]);
  assert.deepEqual(echoCandidates(id,6,j,[{...blank[0],index:4,station:0}]),[]);
});

test('留言默认分类跟随来源站，收藏槽与旧记录兼容回退不会改变心意',()=>{
  const legacy:Echo={index:5,title:'你曾留下的话',text:'一段个人回忆',source:'你亲手写下的文字'};
  assert.equal(echoStation(legacy),5);assert.equal(classifyEcho(legacy),'unresolved');
  for(const [slot,station,kind] of [[0,6,'carry'],[6,0,'kept'],[1,5,'unresolved']] as const){
    const echo={...legacy,index:slot,station};assert.equal(echoStation(echo),station);assert.equal(classifyEcho(echo),kind);
  }
  assert.equal(classifyEcho({...legacy,index:0,station:6,kind:'kept'}),'kept');
  assert.deepEqual(legacy,{index:5,title:'你曾留下的话',text:'一段个人回忆',source:'你亲手写下的文字'});
});
