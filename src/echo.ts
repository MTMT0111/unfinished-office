import {positions, type Board, type Journey, type Level} from './game.ts';
import {sourceLabel, take, type Identity, type Field} from './input.ts';
import {commitUrl} from './project.ts';

export type EchoKind = 'kept'|'unresolved'|'carry';
export type EchoSourceKind = 'commit'|'file'|'fact'|'note'|'symbol';
export type Echo = {index:number;station?:number;title:string;text:string;source:string;url?:string;kind?:EchoKind;sourceKind?:EchoSourceKind;reflection?:string};
export const MAX_ECHOES=7;
export const echoStation=(echo:Echo):number=>echo.station??echo.index;
export function nextEchoSlot(journey:Pick<Journey,'echoes'>,preferred?:number):number|undefined{
  if(preferred!==undefined&&Number.isInteger(preferred)&&preferred>=0&&preferred<MAX_ECHOES&&!journey.echoes?.[preferred])return preferred;
  return Array.from({length:MAX_ECHOES},(_,i)=>i).find(index=>!journey.echoes?.[index]);
}
export function echoSignature(echo:Echo):string{
  return JSON.stringify([echoSourceKind(echo),echo.title,echo.text,echo.source,echo.url??'']);
}
export const echoKinds:readonly EchoKind[]=['kept','unresolved','carry'];
export const echoCategoryLabels:Record<EchoKind,string>={kept:'留下了什么',unresolved:'还牵挂什么',carry:'准备带走什么'};
const categoryColors:Record<EchoKind,string>={kept:'#efc785',unresolved:'#c8b1e0',carry:'#8ec9b5'};
const sourceLabels:Record<EchoSourceKind,string>={commit:'提交记录',file:'文件原文',fact:'已确认资料',note:'个人留言',symbol:'象征留白'};

export function echoSourceKind(echo:Echo):EchoSourceKind{
  if(echo.sourceKind&&Object.hasOwn(sourceLabels,echo.sourceKind))return echo.sourceKind;
  // Old snapshots have only a source label. Unknown labels never become evidence.
  if(/旅途象征|没有项目事实|未说明/.test(echo.source))return 'symbol';
  if(echo.source.startsWith('GitHub'))return 'commit';
  if(echo.source.startsWith('项目原件'))return 'file';
  if(/你亲手写下|你写下的|个人留言/.test(echo.source))return 'note';
  if(/^(API 整理 · 你已核对|所选项目资料|演示 README|README 明确提到|你填写的信息)$/.test(echo.source))return 'fact';
  return 'symbol';
}
export function echoSourceLabel(echo:Echo):string{
  return `${sourceLabels[echoSourceKind(echo)]} · ${echo.source}`;
}
export function classifyEcho(echo:Echo):EchoKind{
  if(echo.kind&&echoKinds.includes(echo.kind))return echo.kind;
  const source=echoSourceKind(echo);
  if(source==='symbol')return 'unresolved';
  if(source==='fact'&&/还没写完|停下来时/.test(echo.title))return 'unresolved';
  if(source==='note')return echoStation(echo)===6?'carry':echoStation(echo)===5?'unresolved':'kept';
  return 'kept';
}
export function echoSummary(journey:Pick<Journey,'echoes'>):{counts:Record<EchoKind,number>;hasEvidence:boolean;evidenceCount:number;symbolCount:number}{
  const counts:Record<EchoKind,number>={kept:0,unresolved:0,carry:0};let evidenceCount=0,symbolCount=0;
  for(const echo of echoRows(journey)){
    counts[classifyEcho(echo)]++;
    if(echoSourceKind(echo)==='symbol'||!echo.text.trim())symbolCount++;else evidenceCount++;
  }
  return {counts,hasEvidence:evidenceCount>0,evidenceCount,symbolCount};
}
export function nearEcho(level:Level,board:Board):boolean{
  return board.found||positions(level,'m').some(p=>[board.you,board.ghost].some(actor=>Math.abs(p.x-actor.x)+Math.abs(p.y-actor.y)<=2));
}
const excerpt=(text:string)=>take(text,420)+(Array.from(text).length>420?'\n…（节选）':'');
function commitEcho(id:Identity,index:number):Echo|undefined{
  const commit=index<5?id.milestones?.[index]:undefined;
  if(commit){
    const file=commit.changes?.find(file=>file.patch.trim());
    if(!file&&!commit.subject.trim())return;
    return {index,title:commit.subject||'提交中的文件改动',text:excerpt(file?.patch||commit.subject),source:`GitHub · ${commit.date} · ${commit.sha.slice(0,7)}${file?' · '+file.path+' · 差异节选':' · 提交说明'}`,url:commitUrl(commit)??undefined,kind:'kept',sourceKind:'commit'};
  }
}
function noteEcho(id:Identity,index:number,journey:Journey):Echo|undefined{
  const note=journey.notes[index]?.trim()||(index===5?id.regret?.trim():index===6?journey.farewellNote?.trim():undefined);
  if(note)return {index,title:'你曾留下的话',text:excerpt(note),source:'你亲手写下的文字',kind:index===6?'carry':index===5?'unresolved':'kept',sourceKind:'note'};
}
function fileEcho(file:NonNullable<Identity['sourceFiles']>[number]|undefined,index:number):Echo|undefined{
  if(file?.text.trim())return {index,title:file.path,text:excerpt(file.text),source:`项目原件 · ${file.path}${file.truncated?' · 已截取':''}`,kind:'kept',sourceKind:'file'};
}
function factEcho(id:Identity,index:number,field:Field):Echo|undefined{
  const fact=id.facts[field];
  if(fact?.confirmed&&fact.source&&fact.value.trim())return {index,title:({purpose:'最初想做的事',completed:'已经留下的部分',reason:'停下来时的话',unfinished:'还没写完的那一页',name:'项目的名字'})[field],text:excerpt(fact.value),source:sourceLabel(id,fact),kind:field==='unfinished'||field==='reason'?'unresolved':'kept',sourceKind:'fact'};
}
export function echoCandidates(id:Identity,index:number,journey:Journey,exclude:readonly Echo[]=[]):Echo[]{
  const commit=commitEcho(id,index),note=noteEcho(id,index,journey),file=fileEcho(index<5?id.sourceFiles?.[index]:undefined,index);
  const field:Field=(['purpose','completed','reason','purpose','unfinished','unfinished','reason'] as Field[])[index]??'unfinished';
  const fact=factEcho(id,index,field),first=commit??note??file??fact;
  const available=[first,note,commit,...(['purpose','completed','unfinished'] as Field[]).map(field=>factEcho(id,index,field)),file,fact,...(id.sourceFiles??[]).map(file=>fileEcho(file,index))];
  const unique=new Map<string,Echo>(),collected=new Set(exclude.map(echoSignature));let hasMaterial=false;
  for(const echo of available){
    if(!echo)continue;
    hasMaterial=true;const key=echoSignature(echo);if(collected.has(key))continue;
    if(!unique.has(key))unique.set(key,echo);
    if(unique.size===6)break;
  }
  if(hasMaterial)return [...unique.values()];
  const blank:Echo={index,title:'留白',text:'还没有可摘录的资料。',source:'旅途象征 · 尚无资料或留言',kind:'unresolved',sourceKind:'symbol'};
  return collected.has(echoSignature(blank))?[]:[blank];
}
export function projectEcho(id:Identity,index:number,journey:Journey):Echo{
  return echoCandidates(id,index,journey)[0];
}
export const echoRows=(journey:Pick<Journey,'echoes'>):Echo[]=>Object.values(journey.echoes??{}).sort((a,b)=>a.index-b.index);
export function echoPoint(echo:Echo):{x:number;y:number}{
  // Seven separate slots per category keep every collected star clickable, even
  // when all seven belong together. The top strip also clears the station roof.
  const slots=[{x:18,y:20},{x:48,y:14},{x:78,y:20},{x:108,y:14},{x:18,y:49},{x:78,y:51},{x:108,y:47}];
  const slot=slots[((Math.trunc(echo.index)%7)+7)%7];
  return {x:echoKinds.indexOf(classifyEcho(echo))*128+slot.x,y:slot.y};
}
export function echoAt(journey:Journey,x:number,y:number):Echo|undefined{
  return echoRows(journey).find(echo=>{const p=echoPoint(echo);return Math.hypot(x-p.x,y-p.y)<=10;});
}
export function drawConstellation(c:CanvasRenderingContext2D,journey:Pick<Journey,'echoes'>,progress=1){
  const rows=echoRows(journey);if(!rows.length)return;
  c.save();c.lineWidth=.7;
  const previous:Partial<Record<EchoKind,{x:number;y:number}>>={};
  for(const [i,kind] of echoKinds.entries()){
    c.globalAlpha=Math.min(1,Math.max(0,progress))*.24;c.fillStyle=categoryColors[kind];c.fillRect(i*128+12,59,104,1);
  }
  for(let i=0;i<rows.length;i++){
    const kind=classifyEcho(rows[i]),p=echoPoint(rows[i]),appear=Math.max(0,Math.min(1,progress*1.8-i*.1));
    c.globalAlpha=appear;
    const prev=previous[kind];if(prev){c.strokeStyle=categoryColors[kind];c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(prev.x+(p.x-prev.x)*appear,prev.y+(p.y-prev.y)*appear);c.stroke();}previous[kind]=p;
    c.fillStyle=categoryColors[kind];c.globalAlpha=appear*.13;c.fillRect(p.x-7,p.y-7,15,15);c.globalAlpha=appear;
    c.fillStyle=categoryColors[kind];
    if(echoSourceKind(rows[i])==='symbol'){c.fillRect(p.x-3,p.y-3,7,1);c.fillRect(p.x-3,p.y+3,7,1);c.fillRect(p.x-3,p.y-2,1,5);c.fillRect(p.x+3,p.y-2,1,5);}
    else{c.fillRect(p.x-3,p.y,7,1);c.fillRect(p.x,p.y-3,1,7);c.fillStyle='#fff4d8';c.fillRect(p.x-1,p.y-1,3,3);}
  }
  c.restore();
}
export function drawEchoAtlas(c:CanvasRenderingContext2D,journey:Journey){
  const sky=c.createLinearGradient(0,0,0,120);sky.addColorStop(0,'#111a30');sky.addColorStop(1,'#304b5b');c.fillStyle=sky;c.fillRect(0,0,384,120);
  for(let i=0;i<60;i++){c.fillStyle=i%3?'#587187':'#a1b4b7';c.fillRect((i*61+17)%384,(i*19+7)%86,1,1);}
  c.save();c.font='10px "Microsoft YaHei",sans-serif';c.textAlign='center';
  for(const [i,kind] of echoKinds.entries()){
    c.fillStyle=categoryColors[kind];c.globalAlpha=.055;c.fillRect(i*128,0,128,120);c.globalAlpha=.3;
    if(i)c.fillRect(i*128,8,1,98);c.globalAlpha=1;c.fillText(echoCategoryLabels[kind],i*128+64,97);
  }
  c.restore();
  drawConstellation(c,journey);
}
export function drawEcho(c:CanvasRenderingContext2D,echo:Echo,progress:number){
  const p=Math.max(0,Math.min(1,progress)),rise=p*p*(3-2*p);
  c.clearRect(0,0,384,180);c.fillStyle='#101b2f';c.fillRect(0,0,384,180);
  for(let i=0;i<48;i++){c.fillStyle=i%3?'#495e78':'#92a9b4';c.fillRect((i*71+13)%384,(i*29+11)%155,1,1);}
  c.fillStyle='#243c4e';c.fillRect(0,154,384,26);c.fillStyle='#71858b';c.fillRect(0,154,384,1);
  c.save();c.globalAlpha=1-rise;c.fillStyle='#b8c9c4';c.fillRect(113,87,158,59);c.fillStyle='#e0e3d4';c.fillRect(116,84,152,59);
  c.fillStyle='#344b59';c.font='8px monospace';
  const chars=Array.from(echo.text.replace(/\s+/g,' ')).slice(0,54);
  for(let i=0;i<chars.length;i++)c.fillText(chars[i],125+i%18*7,101+Math.floor(i/18)*12);
  c.restore();
  const star=echoPoint(echo);
  for(let i=0;i<32;i++){
    const x=125+i%18*7,y=101+Math.floor(i/18)*12;
    const t=Math.max(0,Math.min(1,(p-i*.009)/.7)),q=t*t*(3-2*t);
    c.globalAlpha=p>0?Math.sin(t*Math.PI)*.8:0;c.fillStyle=i%2?'#efc785':'#8ec9b5';
    const px=x+(star.x-x)*q+Math.sin(q*Math.PI)*22,py=y+(star.y-y)*q-Math.sin(q*Math.PI)*30;
    if(t<.65&&chars[i]){c.font='7px monospace';c.fillText(chars[i],px,py);}else c.fillRect(px,py,2,2);
  }
  c.globalAlpha=1;
  if(p>.3)drawConstellation(c,{echoes:{[echo.index]:echo}},(p-.3)/.7);
  c.fillStyle=categoryColors[classifyEcho(echo)];c.font='9px "Microsoft YaHei", sans-serif';c.textAlign='center';c.fillText(p===1?echoCategoryLabels[classifyEcho(echo)]:sourceLabels[echoSourceKind(echo)],192,170);c.textAlign='left';
}
