import {count,farewells,sourceLabel,type FarewellIntent,type Identity} from './input.ts';
import type {Journey} from './game.ts';
import {relicRows} from './relics.ts';

type Light={key:string;title:string;source:string;url?:string|null};
export type Ritual={laid:boolean;lightKey:string;signature:string;sealed?:{intent:FarewellIntent;unfinished:string;light:Light;signature:string}};
export function unfinishedPage(identity:Identity):string {
  const fact=identity.facts.unfinished;
  return fact.value&&fact.confirmed&&fact.source?fact.value:'这份资料没有说明未竟之处。这一页，先留白。';
}
export function ritualLights(identity:Identity,journey:Journey):Light[]{
  const items:Light[]=relicRows(identity,journey).map(row=>({key:'relic:'+row.index,title:row.path,source:row.source,url:row.url}));
  const completed=identity.facts.completed;
  if(completed.value&&completed.confirmed&&completed.source)items.push({key:'completed',title:completed.value,source:sourceLabel(identity,completed)});
  if(identity.regret)items.push({key:'personal',title:identity.regret,source:'你在出发前写下的心意'});
  items.push({key:'quiet',title:'为这段投入，留一盏灯',source:'仪式中的象征 · 不代表完成了任何功能'});
  return items;
}
export function sealRitual(identity:Identity,journey:Journey):void {
  const ritual=journey.ritual;
  if(!ritual?.laid)throw new Error('先把未竟之事安放好。');
  const light=ritualLights(identity,journey).find(item=>item.key===ritual.lightKey);
  if(!light)throw new Error('选择一件值得留下的东西，或为这段投入留一盏灯。');
  const signature=ritual.signature.trim();if(count(signature)>24)throw new Error('落款请写在 24 字以内，也可以不署名。');
  // Preserve what was acknowledged at the ceremony, even if memories are edited later.
  ritual.sealed={intent:identity.farewellIntent??'undecided',unfinished:unfinishedPage(identity),light:{...light},signature};
}
export function ritualLines(journey:Journey):string[]{
  const record=journey.ritual?.sealed;if(!record)return [];
  return [farewells[record.intent].finale,`未竟之事：${record.unfinished}`,`灯下留下：${record.light.title}`,`依据：${record.light.source}`,`落款：${record.signature||'不署名，心意已经留下'}`];
}

export type RitualAction='fold'|'light'|'seal'|'still';

// Progress is supplied by the caller, so reduced motion can draw the final pose once.
export function drawRitual(c:CanvasRenderingContext2D,identity:Identity,journey:Journey,step:number,progress=1,action?:RitualAction){
  const q=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):1;
  const ease=(value:number)=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
  const ritual=journey.ritual,kind=action??(step===1?ritual?.lightKey?'light':'fold':'still');
  const fold=ritual?.laid?(kind==='fold'?ease(q):1):0;
  const light=ritual?.lightKey?(kind==='light'?ease(q):1):0;
  const seal=ritual?.sealed?(kind==='seal'?ease((q-.42)/.22):1):0;
  const moving=kind!=='still'&&q>0&&q<1,sway=moving?Math.sin(q*Math.PI):0;
  const r=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  const text=(value:string,x:number,y:number,width:number,size=7,color='#6c625b')=>{
    c.fillStyle=color;c.font=`${size}px "Microsoft YaHei",sans-serif`;
    let shown=value;
    if(c.measureText(shown).width>width){const characters=Array.from(value);while(characters.length&&c.measureText(characters.join('')+'…').width>width)characters.pop();shown=characters.join('')+'…';}
    c.fillText(shown,x,y);
  };
  c.save();c.imageSmoothingEnabled=false;r(0,0,384,180,'#162333');
  r(28,19,328,98,'#20394a');r(32,23,320,90,'#172b3b');
  for(let i=0;i<25;i++)r(40+(i*53)%300,30+(i*17)%67,1,1,'#789195');
  r(40,29,3,65,'#36505c');r(43,29,2,42,'#29424f');
  r(38,110,308,5,'#8b7767');r(0,137,384,43,'#655456');r(0,139,384,2,'#ae8e72');
  for(let i=0;i<4;i++)r(18+i*99,157+i%2*6,41,1,'#705b5b');

  // The little companion watches the object being handled, without an idle loop.
  const ghostX=step===0?292:step===1?266:343,ghostY=step===2?107:113;
  const nod=kind==='seal'?sway*2:-sway*3,look=step===1?-1:-2;
  r(ghostX-9,ghostY+20,22,3,'#52474e');
  r(ghostX-7,ghostY-12+nod,14,3,'#b9e2d0');r(ghostX-10,ghostY-9+nod,20,21,'#cdebd9');
  r(ghostX-12,ghostY-4+nod,3,16,'#b9e2d0');r(ghostX+9,ghostY-4+nod,3,16,'#b9e2d0');
  r(ghostX-9,ghostY+12+nod,5,4,'#cdebd9');r(ghostX-2,ghostY+12+nod,5,5,'#cdebd9');r(ghostX+5,ghostY+12+nod,5,3,'#cdebd9');
  r(ghostX-5+look,ghostY-2+nod,2,kind==='seal'&&q>.65&&q<.95?1:3,'#355668');
  r(ghostX+3+look,ghostY-2+nod,2,3,'#355668');
  r(ghostX-8,ghostY+3+nod,3,2,'#dca6a0');r(ghostX+5,ghostY+3+nod,3,2,'#dca6a0');
  r(ghostX-1,ghostY+5+nod,3,1,'#729b95');

  const lift=kind==='fold'?sway*7:0,paperY=72+fold*43-lift,paperHeight=55-fold*31;
  r(48,paperY+paperHeight+2,105,3,'#514951');
  r(48,paperY,104,paperHeight,'#e9dcc0');r(51,paperY+2,98,2,'#f9edcc');
  if(fold<.7){
    text('未竟之事',60,paperY+15,80,8);
    for(let i=0;i<3&&23+i*7<paperHeight-5;i++)r(60,paperY+23+i*7,65-i*9,1,'#b1a18b');
  }
  if(fold>.15){
    c.fillStyle='#d4bd9d';c.beginPath();c.moveTo(49,paperY+paperHeight);c.lineTo(100,paperY+paperHeight-15*fold);c.lineTo(151,paperY+paperHeight);c.fill();
    r(50,paperY+paperHeight-1,100,1,'#bd9f82');
  }
  if(fold>.7){
    r(95,paperY+7,10,8,'#b58b7f');r(98,paperY+8,4,5,'#e6c3a0');
    r(99,paperY+9,2,3,'#f4debc');
  }

  r(202,135,25,4,'#9a8672');r(205,103,17,32,'#d6c9ae');r(208,105,3,27,'#eee0c5');
  r(214,104,5,3,'#bead92');r(213,97,1,6,'#8c7771');
  if(light){
    c.save();c.globalAlpha=.15*light;c.fillStyle='#f2c879';c.beginPath();c.arc(213,94,29+light*5,0,Math.PI*2);c.fill();c.restore();
    const flameHeight=7+7*light+(kind==='light'?sway*3:0);
    r(210,102-flameHeight,7,flameHeight,'#d99c60');r(212,101-flameHeight,3,flameHeight,'#ffe3a3');r(213,96,2,5,'#fff0c1');
    if(kind==='light'&&moving&&q>.35){
      c.save();c.globalAlpha=Math.sin((q-.35)/.65*Math.PI);
      for(let i=0;i<3;i++){const x=202+i*10,y=87-sway*(9+i*3);r(x,y,1,4,'#f3d99d');r(x-1,y+1,3,1,'#f3d99d');}
      c.restore();
    }
  }
  r(263,139,82,16,'#304857');r(266,141,76,11,'#d5c5a9');
  text(identity.facts.name.value,270,149,68,6,'#5c6061');
  if(step===2){
    r(257,65,78,70,'#514951');r(255,62,78,70,'#eee1c5');r(258,65,72,2,'#faf0d3');
    text(seal>.99?'这一程，收好了':'给这一程落款',263,78,62,7);
    r(264,84,59,1,'#cdbb9b');r(264,99,59,1,'#cdbb9b');
    text(ritual?.signature.trim()||'可以不署名',264,95,59,7,ritual?.signature.trim()?'#506678':'#9c8e7b');
    if(seal){
      c.save();c.globalAlpha=seal;
      r(300,106,16,16,'#b97872');r(302,108,12,12,'#efd8b4');r(304,110,8,8,'#b97872');
      r(306,112,4,1,'#f2d9b5');r(307,114,2,3,'#f2d9b5');c.restore();
    }
    const pressing=kind==='seal'&&ritual?.sealed&&q<.9;
    const stampX=pressing?308:349,stampY=pressing?70+ease(q/.48)*43-ease((q-.65)/.25)*18:134;
    r(stampX-10,stampY,20,5,'#9b615f');r(stampX-7,stampY-5,14,5,'#c48a73');r(stampX-4,stampY-16,8,11,'#936858');r(stampX-6,stampY-18,12,4,'#bc8c70');
    if(kind==='seal'&&moving&&q>.5){
      c.save();c.globalAlpha=Math.sin((q-.5)*Math.PI*2);
      for(let i=0;i<4;i++){const angle=i*Math.PI/2+Math.PI/4,distance=11+(q-.5)*27;const x=308+Math.cos(angle)*distance,y=114+Math.sin(angle)*distance;r(x,y,2,2,'#f0c98e');}
      c.restore();
    }
  }
  r(0,172,384,8,'#142230');c.restore();
}
