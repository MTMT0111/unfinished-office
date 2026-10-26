import type {Identity} from './input.ts';
import {projectProfile,type ProjectProfile} from './project-profile.ts';
import {drawProjectObject} from './landscape.ts';

type Options={compact?:boolean;station?:number};
type Rendered={identity:Identity;key:string;files:Identity['sourceFiles'];photos:Identity['photos'];keywords:Identity['keywords'];station:number;profile:ProjectProfile;canvas:HTMLCanvasElement};
const rendered=new WeakMap<HTMLElement,Rendered>();
const element=<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text='')=>{
  const node=document.createElement(tag);node.className=className;if(text)node.textContent=text;return node;
};

function drawPreview(canvas:HTMLCanvasElement,profile:ProjectProfile,station:number){
  const c=canvas.getContext('2d');if(!c)return;
  c.imageSmoothingEnabled=false;
  const fill=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  fill(0,0,384,160,'#172637');fill(0,118,384,42,'#2b3944');fill(0,120,384,2,'#516166');
  for(let i=0;i<24;i++)fill((i*67+profile.seed%43)%384,8+(i*17)%98,1,1,i%4===0?profile.accent:'#49606d');
  fill(24,16,178,3,profile.accent);fill(24,19,2,107,'#51666f');
  c.save();c.translate(38,18);c.scale(1.35,1.35);drawProjectObject(c,profile,0,0,station,0);c.restore();
  fill(167,44,181,82,'#73675e');fill(172,39,171,82,'#e4dbc5');fill(178,45,159,70,'#ede4d0');
  c.fillStyle='#3c5058';c.font='10px "Microsoft YaHei",sans-serif';
  c.fillText(Array.from(profile.title).slice(0,15).join(''),184,63,145);
  c.font='7px "Microsoft YaHei",sans-serif';
  const feature=profile.features[station%Math.max(1,profile.features.length)];
  const line=feature?.text??'这一页，还没有写下内容。';
  for(let i=0;i<2;i++)c.fillText(Array.from(line).slice(i*18,i*18+18).join(''),184,82+i*12,143);
  c.fillStyle='#7e7768';c.font='6px "Microsoft YaHei",sans-serif';
  c.fillText(feature?.label??'留白',184,108,140);
  c.fillStyle=profile.accent;c.font='7px "Microsoft YaHei",sans-serif';c.fillText(profile.label,27,148);
  for(let i=0;i<7;i++)fill(283+i*9,143,5,4,i<=station?profile.accent:'#54636b');
}

/** Mount once per identity; refreshes at a new stop without closing an opened original. */
export function renderProjectShowcase(root:HTMLElement,identity:Identity,options:Options={}):ProjectProfile{
  const station=Math.max(0,Math.min(6,Math.floor(options.station??0)));
  const key=[identity.prop,identity.demo,!!options.compact,...Object.values(identity.facts).flatMap(f=>[f.value,f.confirmed,f.source,f.evidence])].join('\u001f');
  const previous=rendered.get(root);
  if(previous&&previous.identity===identity&&previous.key===key&&previous.files===identity.sourceFiles&&previous.photos===identity.photos&&previous.keywords===identity.keywords){
    if(previous.station!==station){previous.station=station;drawPreview(previous.canvas,previous.profile,station);}
    return previous.profile;
  }
  const profile=projectProfile(identity);
  root.replaceChildren();root.classList.add('project-showcase');root.classList.toggle('showcase-compact',!!options.compact);root.dataset.projectFamily=profile.family;
  root.style.setProperty('--showcase-accent',profile.accent);
  const visual=element('div','showcase-visual'),canvas=element('canvas','showcase-pixel');canvas.width=384;canvas.height=160;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`${profile.title}的像素意象：${profile.label}`);
  visual.append(canvas);drawPreview(canvas,profile,station);
  const content=element('div','showcase-content');
  content.append(element('p','showcase-kicker',`${identity.demo?'样例 · ':''}${profile.label}`),element('h3','showcase-name',profile.title));
  content.append(element('p','showcase-purpose',profile.purpose||(identity.facts.purpose.value?'用途待你核对，确认后留在展台。':'用途还未说明。')));
  const sources=element('details','showcase-originals'),summary=element('summary','','翻看原件');sources.append(summary);
  const sourceLabel=element('label','showcase-source-label','项目材料'),select=element('select');select.setAttribute('aria-label','选择展台原件');sourceLabel.append(select);
  const pre=element('pre','showcase-source-text'),sourceNote=element('p','showcase-source-note');pre.tabIndex=0;
  const showSource=()=>{
    const file=profile.materials[Number(select.value)];if(!file)return;
    pre.textContent=file.text||'这份原件没有可展示的文字。';sourceNote.textContent=file.truncated?'这是所选文件的截取片段。':'所选文件原文';
  };
  for(const [i,file] of profile.materials.entries()){const option=element('option','',file.path);option.value=String(i);select.append(option);}
  select.addEventListener('change',showSource);sources.append(sourceLabel,pre,sourceNote);
  if(profile.materials.length)showSource();
  const facts=element('ul','showcase-features');
  for(const feature of profile.features){
    const row=element('li'),label=element('span','showcase-feature-label',feature.label),text=element('span','showcase-feature-text',feature.text);row.append(label,text);
    if(feature.path){
      const button=element('button','showcase-source-link','查看原件');button.type='button';button.setAttribute('aria-label',`查看 ${feature.path}`);
      button.addEventListener('click',()=>{select.value=String(profile.materials.findIndex(file=>file.path===feature.path));showSource();sources.open=true;pre.focus({preventScroll:true});});row.append(button);
    }else row.append(element('small','showcase-feature-source',feature.source));
    facts.append(row);
  }
  if(profile.features.length)content.append(facts);
  else content.append(element('p','showcase-empty','还没有带来特色或原件，这一格先留白。'));
  root.append(visual,content);
  if(profile.photos.length){
    const gallery=element('div','showcase-gallery'),figure=element('figure'),image=element('img'),caption=element('figcaption'),controls=element('div','showcase-photo-controls');
    let current=0;
    const show=(index:number)=>{
      current=(index+profile.photos.length)%profile.photos.length;const photo=profile.photos[current];image.src=photo.src;image.alt=photo.name;caption.textContent=`${current+1} / ${profile.photos.length} · ${photo.name}`;
      controls.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach((button,index)=>button.setAttribute('aria-pressed',String(index===current)));
    };
    for(const [i,photo] of profile.photos.entries()){
      const button=element('button','showcase-photo-choice',String(i+1));button.type='button';button.dataset.photo=String(i);button.setAttribute('aria-label',`查看图片 ${photo.name}`);button.addEventListener('click',()=>show(i));controls.append(button);
    }
    const expand=element('button','showcase-photo-expand','放大图片');expand.type='button';expand.setAttribute('aria-expanded','false');
    expand.addEventListener('click',()=>{const enlarged=gallery.classList.toggle('showcase-photo-enlarged');expand.textContent=enlarged?'收起图片':'放大图片';expand.setAttribute('aria-expanded',String(enlarged));});
    controls.append(expand);figure.append(image,caption);gallery.append(figure,controls);root.append(gallery);show(0);
  }
  if(profile.materials.length)root.append(sources);
  rendered.set(root,{identity,key,files:identity.sourceFiles,photos:identity.photos,keywords:identity.keywords,station,profile,canvas});
  return profile;
}
