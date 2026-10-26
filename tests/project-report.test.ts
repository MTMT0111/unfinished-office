import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAnalysis} from '../src/analysis.ts';
import {confirmIdentity, fields, parseInput, type Field, type Identity} from '../src/input.ts';
import {projectReport, reportMarkdown} from '../src/project-report.ts';
import type {Project} from '../src/project.ts';

type ReportEntry=NonNullable<Identity['report']>[number];
const readme='# 雨天\n用途：输入城市，查看天气。\n说明：界面包含城市输入框。\n计划：以后接入实时天气。';
const project:Project={
  label:'雨天',origin:'folder',notes:[],
  files:[
    {path:'README.md',text:readme,truncated:false},
    {path:'src/main.ts',text:'export function search(city: string) { return city.trim(); }',truncated:false},
  ],
};
const facts={purpose:{value:'输入城市，查看天气。',path:'README.md',quote:'用途：输入城市，查看天气。'}};
const entry:ReportEntry={category:'purpose',kind:'description',text:'README 自述这是一个城市天气工具。',path:'README.md',quote:'用途：输入城市，查看天气。'};
function analyze(report:unknown,materials:Project=project):Identity{
  return parseAnalysis(JSON.stringify({facts,report}),materials);
}
function withSources(identity:Identity,materials:Project=project):Identity{
  return {...identity,sourceFiles:materials.files.map(file=>({...file}))};
}
const reportItems=(identity:Identity)=>projectReport(identity).sections.flatMap(section=>section.items);

test('API 报告保留合法分类、资料类型及可在所选文件核对的原文引用',()=>{
  const entries:ReportEntry[]=[
    entry,
    {category:'flow',kind:'implementation',text:'实现片段会去除城市参数两端空白。',path:'src/main.ts',quote:'return city.trim();'},
    {category:'structure',kind:'description',text:'说明中列有城市输入框。',path:'README.md',quote:'界面包含城市输入框。'},
    {category:'tech',kind:'implementation',text:'函数参数有 TypeScript 字符串类型标注。',path:'src/main.ts',quote:'city: string'},
    {category:'status',kind:'plan',text:'资料计划以后接入实时天气，当前状态待核对。',path:'README.md',quote:'计划：以后接入实时天气。'},
  ];
  const before=structuredClone(project),actual=analyze(entries);
  assert.deepEqual(actual.report,entries);
  assert.deepEqual(project,before);
  assert.equal(actual.facts.unfinished.value,'');
});

test('API 报告最多保留八条，缺少新字段的旧分析结果仍可使用',()=>{
  const entries=Array.from({length:9},(_,index)=>({...entry,text:`观察 ${index+1}：资料自述天气用途。`}));
  const actual=analyze(entries);
  assert.equal(actual.report?.length,8);
  assert(actual.report!.every(item=>entries.some(candidate=>candidate.text===item.text)));
  const legacy=parseAnalysis(JSON.stringify({facts}),project);
  assert.equal(legacy.facts.purpose.value,facts.purpose.value);
  assert.equal(legacy.report?.length??0,0);
  assert.doesNotThrow(()=>projectReport(withSources(legacy)));
  assert.doesNotThrow(()=>reportMarkdown(withSources(legacy)));
});

test('报告长度按 Unicode 码点判断，边界合法，越界整条舍弃',()=>{
  const quote='🌦'.repeat(300);
  const materials:Project={...project,files:[...project.files,{path:'notes.txt',text:quote+'🌦',truncated:false}]};
  const boundary:ReportEntry={category:'purpose',kind:'description',text:'🌙'.repeat(180),path:'notes.txt',quote};
  assert.deepEqual(analyze([boundary],materials).report,[boundary]);
  for(const invalid of [{...boundary,text:boundary.text+'月'},{...boundary,quote:quote+'🌦'},{...boundary,quote:'🌦'}]){
    assert.deepEqual(analyze([entry,invalid],materials).report,[entry]);
  }
});

test('报告拒绝伪造路径、改写引用、空值和未知枚举，不影响其他有效条目',()=>{
  const invalidEntries:unknown[]=[
    {...entry,path:'readme.md'},
    {...entry,path:'./README.md'},
    {...entry,path:'missing.md'},
    {...entry,quote:'用途：输入城市，获取准确实时天气。'},
    {...entry,quote:'雨'},
    {...entry,quote:''},
    {...entry,quote:' \n '},
    {...entry,text:''},
    {...entry,text:' \n '},
    {...entry,category:'completion'},
    {...entry,kind:'verified'},
    {...entry,text:42},
    null,
  ];
  for(const invalid of invalidEntries)assert.deepEqual(analyze([entry,invalid]).report,[entry],JSON.stringify(invalid));
});

test('报告范围只计算已读文件的 Unicode 字符、截取文件及所选提交',()=>{
  const identity=parseInput('只有部分材料','');
  identity.sourceFiles=[
    {path:'README.md',text:'🌙a\n风',truncated:false},
    {path:'notes.txt',text:'🪴文',truncated:true},
  ];
  identity.milestones=[
    {sha:'a'.repeat(40),subject:'保存一份草稿',date:'2024-01-02'},
    {sha:'b'.repeat(40),subject:'修改说明',date:'2024-01-03'},
  ];
  const before=structuredClone(identity),actual=projectReport(identity);
  assert.deepEqual(actual.scope,{files:2,characters:6,truncatedFiles:1,commits:2});
  assert.deepEqual(identity,before);
  assert.deepEqual(projectReport(parseInput('仅有名称','')).scope,{files:0,characters:0,truncatedFiles:0,commits:0});
});

test('报告与 Markdown 保留原始来源、截取提示和静态分析边界',()=>{
  const materials:Project={...project,files:project.files.map(file=>({...file,truncated:file.path==='README.md'}))};
  const identity=withSources(analyze([entry],materials),materials);
  const item=reportItems(identity).find(item=>item.text===entry.text);
  assert(item,'有引用的报告观察应出现在报告中');
  assert(item.evidence);
  assert.equal(item.evidence.path,'README.md');
  assert.equal(item.evidence.quote,entry.quote);
  assert.equal(item.evidence.original,readme);
  assert.equal(item.evidence.truncated,true);
  assert.equal(item.confirmed,false);
  assert.equal(typeof item.source,'string');
  assert(item.source.length>0);
  const markdown=reportMarkdown(identity);
  assert.match(markdown,/README\\?\.md/);
  assert(markdown.includes(entry.quote));
  assert(markdown.includes(entry.text));
  assert.match(markdown,/截取|截断/);
  assert.match(markdown,/未运行代码/);
  assert.match(markdown,/不能代表整个项目/);
  assert.doesNotMatch(markdown,/运行成功|测试(?:全部)?通过|功能已验证|已上线/);
});

test('没有状态证据时保留未知，不凭计划或缺少实现补造未完成结论',()=>{
  const planned:ReportEntry={category:'status',kind:'plan',text:'资料计划接入实时天气。',path:'README.md',quote:'计划：以后接入实时天气。'};
  const identity=withSources(analyze([planned]));
  const report=projectReport(identity),markdown=reportMarkdown(identity);
  assert.equal(identity.facts.completed.value,'');
  assert.equal(identity.facts.unfinished.value,'');
  assert(report.sections.flatMap(section=>section.items).some(item=>item.text.includes(planned.text)));
  assert.match(markdown,/资料未说明/);
  assert.match(markdown,/当前状态待核对/);
  assert.doesNotMatch(markdown,/未实现|尚未实现|还未完成|项目未完成|缺少实现/);
});

test('用户核对并修改用途后，旧关键词不能替代新的事实值',()=>{
  const draft=withSources(analyze([entry]));
  draft.keywords=[{category:'purpose',text:'旧用途标签',evidence:'README.md：'+entry.quote}];
  const edits=Object.fromEntries(fields.map(field=>[field,draft.facts[field].value])) as Record<Field,string>;
  edits.purpose='现在我用它记录每日天气观察。';
  const identity=confirmIdentity(draft,edits,draft.prop,draft.palette,draft.accessory);
  const item=reportItems(identity).find(item=>item.text===edits.purpose);
  assert(item,'用户修改后的用途应保留在报告中');
  assert.equal(item.confirmed,true);
  assert(reportMarkdown(identity).includes(edits.purpose));
  assert.equal(identity.facts.purpose.source,'user');
  assert.equal(identity.facts.purpose.value,edits.purpose);
});
