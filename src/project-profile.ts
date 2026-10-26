import {sourceLabel, take, type Field, type Identity} from './input.ts';

export type ProjectFamily = 'weather'|'writing'|'software'|'music'|'garden'|'photo'|'idea';
export type ProjectFeature = {label:string;text:string;source:string;path?:string};
export type ProjectProfile = {
  family:ProjectFamily; label:string; title:string; purpose:string; confirmed:boolean;
  accent:string; seed:number; features:ProjectFeature[];
  materials:NonNullable<Identity['sourceFiles']>; photos:NonNullable<Identity['photos']>;
};
const families:Record<Identity['prop'],ProjectFamily>={umbrella:'weather',manuscript:'writing',screen:'software',record:'music',sprout:'garden',camera:'photo',draft:'idea'};
const themes:Record<ProjectFamily,{label:string;accent:string}>={
  weather:{label:'天气观测台',accent:'#a7d9e6'},writing:{label:'文字工作台',accent:'#e4c99b'},
  software:{label:'程序工作台',accent:'#9ed9bc'},music:{label:'声音工作台',accent:'#d7b4e6'},
  garden:{label:'种植工作台',accent:'#b7d49a'},photo:{label:'影像工作台',accent:'#e4b4a1'},
  idea:{label:'构想工作台',accent:'#c4c6e0'},
};
const normalize=(text:string)=>text.replace(/\s+/g,' ').trim();
export function projectSeed(text:string):number{
  let seed=2166136261;
  for(const char of text){seed^=char.codePointAt(0)!;seed=Math.imul(seed,16777619);}
  return seed>>>0;
}
/** Quotes are links into supplied originals, never instructions or new project facts. */
function originalFor(evidence:string,files:ProjectProfile['materials']):string|undefined{
  return files.find(file=>{
    const prefix=file.path+'：';
    if(!evidence.startsWith(prefix))return false;
    const quote=normalize(evidence.slice(prefix.length));
    return quote.length>=2&&normalize(file.text).includes(quote);
  })?.path;
}
export function projectProfile(identity:Identity):ProjectProfile{
  const family=families[identity.prop]??'idea',theme=themes[family];
  const materials=(identity.sourceFiles??[]).map(file=>({...file}));
  const confirmed=identity.facts.name.confirmed;
  const title=identity.facts.name.value.trim()||'未命名项目';
  const purposeFact=identity.facts.purpose;
  const purpose=purposeFact.source&&purposeFact.value.trim()?purposeFact.value.trim()+(purposeFact.confirmed?'':'（资料待核对）'):'';
  const features:ProjectFeature[]=[];
  const add=(feature:ProjectFeature)=>{
    if(feature.text&&features.length<3&&!features.some(item=>normalize(item.text)===normalize(feature.text)))features.push(feature);
  };
  const fact=(field:Field,label:string)=>{
    const value=identity.facts[field];
    if(!value.confirmed||!value.source||!value.value.trim())return;
    const quote=normalize(value.evidence||value.value);
    // API references must match their named original. A whitespace quote must not
    // accidentally match every file; direct user/README facts may quote plain text.
    const path=originalFor(value.evidence,materials)??(value.source!=='analysis'&&quote.length>=2
      ?materials.find(file=>normalize(file.text).includes(quote))?.path:undefined);
    add({label,text:value.value,source:sourceLabel(identity,value),...(path?{path}:{})});
  };
  fact('completed','已留下');
  // Retain the keyword's evidence qualifier and category; a plan is never a completed feature.
  if(confirmed)for(const keyword of identity.keywords??[]){
    const path=originalFor(keyword.evidence,materials);
    if(path)add({label:({purpose:'用途',built:'材料记载',next:'计划',tech:'技术'})[keyword.category],text:keyword.text,source:keyword.evidence,path});
  }
  fact('unfinished','还未完成');
  if(!features.length&&purpose)fact('purpose','用途');
  for(const file of materials)if(features.length<3&&!features.some(item=>item.path===file.path))add({label:'原件',text:file.path,source:file.truncated?'所选文件片段':'所选文件原文',path:file.path});
  const photos=(identity.photos??[]).filter(photo=>/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.src));
  // Original text only affects the deterministic visual seed. It is not promoted
  // into a feature or rendered as invented product UI.
  const signature=[title,purpose,...features.map(item=>item.text),...materials.map(file=>file.path+'\n'+file.text)].join('\n');
  return {family,...theme,title:take(title,80),purpose,confirmed,accent:theme.accent,seed:projectSeed(signature),features,materials,photos};
}
