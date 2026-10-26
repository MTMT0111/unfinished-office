import {count,sourceLabel,type Fact,type Identity,type ReportObservation} from './input.ts';
import {commitUrl} from './project.ts';
import {diaryLines} from './journal.ts';

export type ReportEvidence={path:string;quote:string;original:string;truncated:boolean;line?:number};
export type ReportItem={text:string;source:string;confirmed:boolean;kind:ReportObservation['kind']|'question';evidence?:ReportEvidence};
export type ReportSection={id:string;title:string;items:ReportItem[]};
export type ProjectReport={
  title:string;demo:boolean;
  scope:{files:number;characters:number;truncatedFiles:number;commits:number};
  materials:NonNullable<Identity['sourceFiles']>;sections:ReportSection[];limits:string[];
};
const normalize=(value:string)=>value.replace(/\s+/g,' ').trim();
const kindLabels={description:'资料描述 / 自述',implementation:'实现片段 · 未运行',plan:'资料中的计划，当前状态待核对',question:'需你核对'};
const definitions=[['purpose','项目用途'],['built','材料记载的成果'],['plan','资料中的计划'],['tech','技术线索'],['structure','模块与结构'],['flow','流程与交互'],['status','状态观察'],['review','待核对事项']] as const;

/** Validate against a named supplied original. Matching text is not a semantic proof. */
export function reportEvidence(files:NonNullable<Identity['sourceFiles']>,path:string,quote:string):ReportEvidence|undefined{
  const file=files.find(file=>file.path===path),needle=normalize(quote);
  if(!file||count(needle)<2||!normalize(file.text).includes(needle))return;
  const offset=file.text.indexOf(quote);
  return {path:file.path,quote,original:file.text,truncated:file.truncated,...(offset>=0?{line:file.text.slice(0,offset).split(/\r?\n/).length}:{})};
}
function legacyEvidence(value:string,files:NonNullable<Identity['sourceFiles']>,plain=false):ReportEvidence|undefined{
  for(const file of files){
    const prefix=file.path+'：';
    if(value.startsWith(prefix))return reportEvidence(files,file.path,value.slice(prefix.length));
    // Local manifest keywords use a path plus a dependency name, not a model quote.
    if(file.path==='package.json'&&value.startsWith('package.json · ')){
      const name=value.slice('package.json · '.length);
      try{const config=JSON.parse(file.text);if(Object.hasOwn({...config.dependencies,...config.devDependencies},name))return reportEvidence(files,file.path,'"'+name+'"');}catch{/* Invalid manifests are not evidence. */}
    }
  }
  if(plain&&normalize(value).length>=2){
    for(const file of files){const evidence=reportEvidence(files,file.path,value);if(evidence)return evidence;}
  }
}

export function projectReport(identity:Identity):ProjectReport{
  const materials=(identity.sourceFiles??[]).map(file=>({...file}));
  const sections:ReportSection[]=definitions.map(([id,title])=>({id,title,items:[]}));
  const add=(id:string,item:ReportItem)=>{
    const section=sections.find(section=>section.id===id)!;
    if(item.text.trim()&&!section.items.some(existing=>normalize(existing.text)===normalize(item.text)))section.items.push(item);
  };
  const fact=(id:string,value:Fact,kind:ReportItem['kind'])=>{
    if(!value.source||!value.value.trim())return;
    const evidence=legacyEvidence(value.evidence,materials,value.source!=='analysis'&&value.source!=='project');
    add(id,{text:value.value,source:sourceLabel(identity,value).replace(/ · (?:你已核对|待你核对)$/,""),confirmed:value.confirmed,kind,...(evidence?{evidence}:{})});
  };
  fact('purpose',identity.facts.purpose,'description');fact('built',identity.facts.completed,'description');fact('plan',identity.facts.unfinished,'plan');
  const fields={purpose:'purpose',built:'completed',next:'unfinished'} as const;
  for(const keyword of identity.keywords??[]){
    // A user's edited fact supersedes old API keywords for that fact's category.
    if(keyword.category!=='tech'&&identity.facts[fields[keyword.category]].source!=='analysis')continue;
    const evidence=legacyEvidence(keyword.evidence,materials);if(!evidence)continue;
    add(keyword.category==='next'?'plan':keyword.category,{text:keyword.text,source:'资料关键词',confirmed:false,kind:keyword.category==='next'?'plan':'description',evidence});
  }
  for(const item of (identity.report??[]).slice(0,8)){
    if(!['purpose','flow','structure','tech','status'].includes(item.category)||!['description','implementation','plan'].includes(item.kind)||!item.text.trim()||count(item.text)>180||count(item.quote)>300)continue;
    const evidence=reportEvidence(materials,item.path,item.quote);if(!evidence)continue;
    add(item.kind==='plan'?'plan':item.category,{text:item.text,source:'API 整理',confirmed:false,kind:item.kind,evidence});
  }
  for(const item of identity.review?.items??[]){
    const evidence=legacyEvidence(item.evidence,materials);if(!evidence)continue;
    add('review',{text:item.text,source:'API 审阅观察',confirmed:false,kind:'question',evidence});
  }
  const limits=['仅整理本次所选材料，未运行代码、执行测试或验证上线；引用匹配不等于结论已经证实。','所选文件和提交不能代表整个项目；资料未说明的部分保留空白。'];
  if(materials.some(file=>file.truncated))limits.push('部分文件被截取；报告只能引用已读片段，不能推断未读取部分。');
  if(identity.milestones?.some(commit=>commit.limited||!commit.changes?.length))limits.push('部分所选提交没有完整差异，只能回看已取得的说明与片段。');
  limits.push(...identity.review?.limits??[]);
  return {title:identity.facts.name.value||'未命名项目',demo:identity.demo,scope:{files:materials.length,characters:materials.reduce((sum,file)=>sum+count(file.text),0),truncatedFiles:materials.filter(file=>file.truncated).length,commits:identity.milestones?.length??0},materials,sections,limits:[...new Set(limits)]};
}
const markdown=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\\`*_{}\[\]()#+.!|~-]/g,'\\$&');
const fenced=(value:string)=>{
  const longest=Math.max(0,...(value.match(/`+/g)??[]).map(run=>run.length)),fence='`'.repeat(Math.max(3,longest+1));
  return `${fence}text\n${value}\n${fence}`;
};
const status=(item:ReportItem)=>`${item.source} · ${item.confirmed?'你已核对':'待核对'} · ${kindLabels[item.kind]}`;

export function reportMarkdown(identity:Identity):string{
  const report=projectReport(identity),{scope}=report;
  const lines=[`# ${markdown(report.title)} · 项目资料报告`,'',report.demo?'演示资料；不代表真实项目经历。':'仅依据本次提供的资料。','',`材料范围：${scope.files} 份文件 · ${scope.characters} 字 · ${scope.truncatedFiles} 份被截取 · ${scope.commits} 次所选提交`,''];
  for(const section of report.sections){
    lines.push('## '+section.title,'');
    if(!section.items.length){lines.push('资料未说明。','');continue;}
    for(const item of section.items){
      lines.push(markdown(item.text),'',markdown(status(item)),'');
      if(item.evidence){
        const proof=item.evidence;lines.push(`引用：${markdown(proof.path)}${proof.line?' · 第 '+proof.line+' 行起':''}${proof.truncated?' · 原文件已截取':''}`,'',fenced(proof.quote),'');
      }else lines.push(item.source.includes('API')?'未附带可核对的文件原文。':'来源为填写的信息；没有匹配的文件原文。','');
    }
  }
  lines.push('## 所选更新脉络','');
  if(!identity.milestones?.length)lines.push('未选择 Git 提交；不补写历史。','');
  for(const commit of identity.milestones??[]){
    lines.push(`### ${commit.date} · ${markdown(commit.subject)}`,'');
    for(const line of diaryLines(commit))lines.push(markdown(line),'');
    lines.push(`提交：${commit.sha} · Git 日期采用 UTC`,'');
    const url=commitUrl(commit);if(url)lines.push(`[查看原始提交](${url})`,'');
    for(const file of commit.changes??[]){
      lines.push(`${markdown(file.path)} · ${markdown(file.status)}${file.truncated?' · 差异被截取':''}`,'',file.patch?fenced(file.patch):'没有可展示的文本差异。','');
      for(const entry of commit.diary?.filter(entry=>entry.path===file.path)??[])lines.push('日记引用：','',fenced(entry.quote),'');
    }
    if(commit.limited||!commit.changes?.length)lines.push('仅取得部分记录，不能代表完整改动。','');
  }
  lines.push('## 带来的原件','');
  if(!report.materials.length)lines.push('没有附带文件原文。','');
  for(const file of report.materials)lines.push('### '+markdown(file.path),'',`${count(file.text)} 字 · ${file.truncated?'所选原文片段（已截取）':'所选文件原文'}`,'',fenced(file.text),'');
  lines.push('## 阅读边界','',...report.limits.map(limit=>'- '+markdown(limit)),'');
  return lines.join('\n');
}
function element<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text=''):HTMLElementTagNameMap[K]{
  const node=document.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;
}
function evidenceView(evidence:ReportEvidence):HTMLDetailsElement{
  const details=element('details','report-evidence');
  details.append(element('summary','',`核对原文 · ${evidence.path}${evidence.line?' · 第 '+evidence.line+' 行起':''}`));
  details.append(element('blockquote','report-quote',evidence.quote));
  const original=element('details','report-original');original.append(element('summary','',evidence.truncated?'展开已读片段（原文件被截取）':'展开这份原件'),element('pre','',evidence.original));details.append(original);return details;
}
/** The existing dossier history remains the single on-page timeline. */
export function renderProjectReport(container:HTMLElement,identity:Identity){
  const report=projectReport(identity),root=element('section','project-report'),header=element('div','report-header');
  header.append(element('h3','','项目资料报告'));
  const download=element('button','report-download quiet','下载 Markdown 报告');download.type='button';header.append(download);root.append(header);
  const {scope}=report;
  root.append(element('p','report-scope',`${scope.files} 份文件 · ${scope.characters.toLocaleString('zh-CN')} 字 · ${scope.truncatedFiles} 份被截取 · ${scope.commits} 次所选更新`));
  const feedback=element('p','report-status note');feedback.setAttribute('role','status');root.append(feedback);
  download.addEventListener('click',()=>{
    const blob=new Blob([reportMarkdown(identity)],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),link=element('a');
    const title=Array.from(report.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').replace(/[. ]+$/g,'')).slice(0,40).join('')||'项目';
    link.href=url;link.download=title+'-资料报告.md';document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);feedback.textContent='已发起下载；报告包含本次原件和引用，可离线核对。';
  });
  const body=element('details','report-body');body.append(element('summary','','展开完整报告与原文依据'));
  if(report.demo)body.append(element('p','note','以下是演示资料，不代表真实项目经历。'));
  for(const section of report.sections){
    const group=element('section','report-section');group.dataset.reportSection=section.id;group.append(element('h4','',section.title));
    if(!section.items.length)group.append(element('p','report-empty','资料未说明'));
    for(const item of section.items){
      const row=element('article','report-item');row.dataset.reportKind=item.kind;
      row.append(element('p','',item.text),element('small','report-item-meta',status(item)));
      if(item.evidence)row.append(evidenceView(item.evidence));
      else row.append(element('small','report-item-meta',item.source.includes('API')?'未附带可核对的文件原文。':'来源为填写的信息；没有匹配的文件原文。'));
      group.append(row);
    }
    body.append(group);
  }
  const materials=element('details','report-materials');materials.append(element('summary','',`查看材料清单 · ${scope.files} 份`));
  if(!report.materials.length)materials.append(element('p','report-empty','没有附带文件原文。'));
  for(const file of report.materials){
    const original=element('details','report-original');original.append(element('summary','',`${file.path} · ${count(file.text)} 字${file.truncated?' · 已截取':''}`),element('pre','',file.text));materials.append(original);
  }
  body.append(materials);
  const limits=element('section','report-limits');limits.append(element('h4','','阅读边界'));for(const line of report.limits)limits.append(element('p','note',line));body.append(limits);
  if(scope.commits)body.append(element('p','note','所选更新的作者、日期、原始差异和日记在下方“我们走过的几页”中展开；下载报告也会保留。'));
  else body.append(element('p','report-empty','未选择 Git 提交；不补写历史。'));
  root.append(body);container.append(root);
}
