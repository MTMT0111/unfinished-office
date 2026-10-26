import type {Identity} from './input.ts';
import {drawProjectObject} from './landscape.ts';
import {projectProfile,type ProjectProfile} from './project-profile.ts';
import {openingDuration,OPENING_CUTS} from './opening.ts';

type Painter=(c:CanvasRenderingContext2D,id:Identity,kind:'you'|'ghost',x:number,y:number,time:number,walking:number,active:boolean,cheer?:boolean,carryProp?:boolean)=>void;
const W=384,H=240;
const ink='#101a2a',paper='#eee2c6',warm='#edc58b';
const backgrounds=new Map<number,HTMLCanvasElement>();
const halos=new Map<string,HTMLCanvasElement>();
const profiles=new WeakMap<Identity,ProjectProfile>();
let outgoing:HTMLCanvasElement|undefined,incoming:HTMLCanvasElement|undefined;
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
const rect=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function canvas(){const result=document.createElement('canvas');result.width=W;result.height=H;return result;}
function profileFor(id:Identity){let profile=profiles.get(id);if(!profile){profile=projectProfile(id);profiles.set(id,profile);}return profile;}

// Light is drawn from actual lamps and windows. The small cached texture keeps
// the stepped pixel edge while avoiding a new gradient allocation every frame.
function glow(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color='241,190,112',alpha=.45){
  let texture=halos.get(color);
  if(!texture){
    texture=document.createElement('canvas');texture.width=64;texture.height=64;
    const light=texture.getContext('2d')!,gradient=light.createRadialGradient(32,32,1,32,32,32);
    gradient.addColorStop(0,`rgba(${color},.8)`);gradient.addColorStop(.24,`rgba(${color},.42)`);gradient.addColorStop(.65,`rgba(${color},.13)`);gradient.addColorStop(1,`rgba(${color},0)`);
    light.fillStyle=gradient;light.fillRect(0,0,64,64);halos.set(color,texture);
  }
  c.save();c.globalAlpha*=alpha;c.drawImage(texture,Math.round(x-rx),Math.round(y-ry),rx*2,ry*2);c.restore();
}
function rain(c:CanvasRenderingContext2D,time:number,near=false){
  c.save();c.globalAlpha=near?.42:.27;
  for(let i=0;i<(near?28:49);i++){
    const speed=near?94:49,x=((i*83-time*(near?22:11))%416+416)%416-16,y=(i*47+time*speed)%258-12;
    rect(c,x,y,1,near?6:3,near?'#a6c0cc':'#6b859a');
    if(near)rect(c,x-1,y+5,1,3,'#a6c0cc');
  }
  c.restore();
}
function puddle(c:CanvasRenderingContext2D,x:number,y:number,width:number,time:number,alpha=.36){
  c.save();c.globalAlpha*=alpha;
  for(let i=0;i<6;i++){
    const sway=Math.round(Math.sin(time*1.8+i*1.7)*2),span=width*(1-i*.115);
    rect(c,x-span/2+sway,y+i*3,span,1,i%2?'#bf9473':'#efd0a1');
  }
  c.restore();
}
function lamp(c:CanvasRenderingContext2D,x:number,y:number,height:number){
  rect(c,x-1,y,3,height,'#555d68');rect(c,x-6,y-10,13,3,'#303b4c');rect(c,x-4,y-7,9,8,'#b79367');rect(c,x-2,y-6,5,6,'#ffe3aa');rect(c,x-5,y+height,11,3,'#1b2938');
}
function envelope(c:CanvasRenderingContext2D,x:number,y:number,scale=1){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  rect(c,-10,-6,21,13,'#b69575');rect(c,-9,-6,19,11,paper);
  for(let i=0;i<5;i++){rect(c,-8+i*2,-4+i,2,1,'#bc9d7b');rect(c,7-i*2,-4+i,2,1,'#bc9d7b');}
  rect(c,-1,0,3,3,'#bb7d77');c.restore();
}
function fit(c:CanvasRenderingContext2D,text:string,width:number){
  const chars=[...text.replace(/\s+/g,' ').trim()];if(c.measureText(chars.join('')).width<=width)return chars.join('');
  while(chars.length&&c.measureText(chars.join('')+'…').width>width)chars.pop();return chars.join('')+'…';
}
function originalLines(c:CanvasRenderingContext2D,text:string,width:number){
  const chars=[...text.replace(/\s+/g,' ').trim()],lines:string[]=[];let line='';
  while(chars.length&&lines.length<2){const char=chars.shift()!;if(c.measureText(line+char).width>width){lines.push(line);line=char;}else line+=char;}
  if(lines.length<2&&line)lines.push(line);else if(chars.length)lines[1]=fit(c,lines[1]+'…',width);
  return lines;
}
function staticScene(index:number){
  let cached=backgrounds.get(index);if(cached)return cached;
  cached=canvas();const c=cached.getContext('2d')!;
  rect(c,0,0,W,H,ink);
  if(index===0){
    rect(c,0,112,W,128,'#192b3b');
    for(let i=0;i<9;i++){
      const x=i*47-16,y=61+(i*17)%44;rect(c,x,y,38,115,'#1c2c40');rect(c,x+3,y+2,32,3,'#29394b');
      for(let j=0;j<3;j++)rect(c,x+9+j%2*14,y+16+j*19,4,6,(i+j)%5===0?'#9f987f':'#35465c');
    }
    rect(c,94,51,208,137,'#303d4b');rect(c,98,56,200,131,'#39424a');
    for(let y=73;y<179;y+=15){rect(c,100,y,195,1,'#414b53');for(let x=105+(y%2)*14;x<295;x+=28)rect(c,x,y+1,1,13,'#303b46');}
    rect(c,85,47,226,8,'#1f2b3b');rect(c,91,43,214,4,'#59606a');rect(c,91,55,214,5,'#202d3d');
    rect(c,119,64,155,19,'#222d3a');rect(c,122,65,149,1,'#a68b6d');
    c.fillStyle=paper;c.font='bold 12px "Microsoft YaHei",sans-serif';c.textAlign='center';c.fillText('烂尾事务所',196,78);c.textAlign='left';
    rect(c,112,94,77,51,'#746c61');rect(c,116,98,69,43,'#d0ad79');
    rect(c,120,101,60,36,'#6f7168');rect(c,123,105,54,29,'#b29572');
    rect(c,120,123,60,3,'#7d7364');rect(c,146,98,4,43,'#4c5358');rect(c,116,118,69,3,'#4c5358');
    rect(c,124,129,13,5,'#595856');rect(c,161,114,9,20,'#5c665c');rect(c,155,114,21,3,'#8b9574');
    rect(c,211,89,61,94,'#73716a');rect(c,216,94,51,87,'#162536');rect(c,210,181,64,5,'#a19077');
    rect(c,0,187,W,53,'#263747');rect(c,0,187,W,3,'#52606b');
    for(let y=197;y<240;y+=14){rect(c,0,y,W,1,'#354555');for(let x=(y%3)*12;x<W;x+=42)rect(c,x,y+1,1,12,'#1e3041');}
    rect(c,99,179,14,10,'#69544d');rect(c,102,171,8,11,'#648071');rect(c,96,173,19,3,'#7d9279');
    lamp(c,81,111,76);lamp(c,292,101,86);
  }else if(index===1){
    rect(c,0,0,W,158,'#263344');rect(c,0,151,W,89,'#3b393e');
    for(let y=160;y<H;y+=17){rect(c,0,y,W,1,'#514547');for(let x=(y%2)*40;x<W;x+=77)rect(c,x,y,1,17,'#2b3039');}
    rect(c,18,22,87,91,'#686a68');rect(c,23,27,77,80,'#192e42');
    for(let i=0;i<6;i++){const x=25+i*13,y=61+(i%3)*12;rect(c,x,y,12,44,'#283f51');rect(c,x+5,y+8,3,5,i%3?'#486070':'#a5a08d');}
    rect(c,60,27,3,80,'#626d72');rect(c,23,65,77,3,'#626d72');rect(c,15,112,92,4,'#8c8071');
    rect(c,291,24,66,87,'#1f2c3a');
    for(let shelf=0;shelf<3;shelf++){const y=33+shelf*26;for(let i=0;i<7;i++)rect(c,297+i*8,y+i%3,5,19-i%3,['#9c7d6c','#788c89','#a49b80'][i%3]);rect(c,293,y+21,62,3,'#665d58');}
    rect(c,0,137,W,5,'#6b615b');rect(c,151,24,65,36,'#4e565d');rect(c,155,28,57,28,'#9e9b86');
    c.fillStyle='#343d48';c.textAlign='center';c.font='11px "Microsoft YaHei",sans-serif';c.fillText('烂尾事务所',183,46);c.textAlign='left';
    rect(c,49,156,295,60,'#342c33');rect(c,55,158,7,79,'#665048');rect(c,329,158,7,79,'#665048');
    rect(c,42,144,308,12,'#ab8468');rect(c,42,156,308,5,'#d2a47a');rect(c,47,162,298,7,'#624b43');
    for(let i=0;i<7;i++)rect(c,58+i*39,148,26,1,'#c39772');
    rect(c,75,103,3,41,'#7e7d6e');rect(c,65,139,24,5,'#66685f');rect(c,72,84,8,21,'#949386');
    rect(c,60,81,32,6,'#d1b37f');rect(c,64,75,24,6,'#c3a574');rect(c,68,71,16,4,'#c3a574');rect(c,66,87,20,3,'#ffe1a4');
    rect(c,102,131,12,12,'#b8b3a2');rect(c,114,133,4,7,'#b8b3a2');rect(c,115,135,2,3,'#594e46');
  }else{
    rect(c,0,0,W,H,'#14273a');
    for(let i=0;i<38;i++)rect(c,(i*73+19)%W,12+(i*29)%88,1,i%6===0?2:1,i%4?'#60768a':'#b7c4c3');
    rect(c,315,26,17,21,'#b4c7c5');rect(c,311,30,25,13,'#b4c7c5');rect(c,310,25,15,15,'#14273a');
    for(let i=0;i<14;i++){const x=i*31-9,y=75+(i*17)%33;rect(c,x,y,28,81,'#203c47');rect(c,x+6,y-9,16,21,'#203c47');}
    rect(c,0,143,W,97,'#2b4449');
    c.fillStyle='#47575b';c.beginPath();c.moveTo(66,240);c.lineTo(271,128);c.lineTo(310,128);c.lineTo(251,240);c.closePath();c.fill();
    for(let i=0;i<10;i++)rect(c,131+i*15,218-i*8,40-i*3,2,'#68726f');
    rect(c,0,52,92,127,'#34414b');rect(c,0,47,101,7,'#5f6669');rect(c,0,55,97,4,'#212d3b');
    rect(c,12,80,49,61,'#a88d6e');rect(c,16,84,41,52,'#b8a07b');rect(c,34,84,3,52,'#525d61');rect(c,16,108,41,3,'#525d61');
    rect(c,72,90,16,85,'#1c2e3b');rect(c,70,175,23,4,'#8a8574');rect(c,3,144,57,3,'#66716f');
    lamp(c,111,116,68);lamp(c,293,108,29);
    for(let i=0;i<14;i++){const x=(i*61)%384,y=162+(i*23)%74;if(x>113&&x<277)continue;rect(c,x,y,2,8,'#647b69');rect(c,x-3,y+2,7,2,'#647b69');}
  }
  backgrounds.set(index,cached);return cached;
}
function actor(c:CanvasRenderingContext2D,id:Identity,paint:Painter,kind:'you'|'ghost',x:number,y:number,time:number,walking=false,carryProp=false){
  paint(c,id,kind,Math.round(x),Math.round(y),time,walking?(time*2.1)%1:0,false,false,carryProp);
}
function outside(c:CanvasRenderingContext2D,id:Identity,time:number,paint:Painter){
  c.drawImage(staticScene(0),0,0);rain(c,time);
  const door=ease((time-.55)/1.12),approach=ease(time/1.9);
  glow(c,81,107,43,60);glow(c,292,97,40,58);glow(c,150,119,69,53,'242,191,128',.3);
  rect(c,218,96,47,84,'#c5a47b');rect(c,220,98,43,81,'#a18d71');
  rect(c,220,98,43*(1-door),81,'#3a4a57');rect(c,224+36*(1-door),134,2,3,warm);
  c.save();c.globalAlpha=.17+.16*door;c.fillStyle='#e8c18b';c.beginPath();c.moveTo(219,181);c.lineTo(265,181);c.lineTo(287,216);c.lineTo(192,216);c.closePath();c.fill();c.restore();
  puddle(c,81,197,41,time);puddle(c,292,192,33,time,.31);puddle(c,241,204,52,time,.2+.17*door);
  actor(c,id,paint,'you',224-door*15,177,time,door>.05&&door<.99);
  const x=344-86*approach;actor(c,id,paint,'ghost',x,185-5*approach,time,approach<1);envelope(c,x+13,179-5*approach,.7);
  rain(c,time,true);
  // The roof edge and near gutter create a shallow foreground plane.
  rect(c,0,9,W,3,'#101c2b');rect(c,0,12,32,3,'#263444');rect(c,359,12,25,3,'#263444');
}
function desk(c:CanvasRenderingContext2D,id:Identity,time:number,journey:boolean,paint:Painter){
  c.drawImage(staticScene(1),0,0);
  c.save();c.beginPath();c.rect(23,27,77,80);c.clip();rain(c,time+2.1);c.restore();
  glow(c,76,88,125,103,'242,195,124',.6);glow(c,61,65,83,62,'125,174,198',.22);
  actor(c,id,paint,'you',89,139,time+2.1);actor(c,id,paint,'ghost',journey?280:299,137,time+2.1);
  // Hands and the envelope meet on the physical desk; nothing is presented as
  // generated product output. Only supplied originals are quoted on the paper.
  const unfold=ease((time-.12)/.72),settle=ease((time-.08)/.6);
  envelope(c,174,137,1.55);
  if(journey){
    const profile=profileFor(id);
    c.save();c.globalAlpha=unfold;c.translate(127,140-unfold*47);c.scale(1,.22+.78*unfold);
    rect(c,3,3,143,85,'#685348');rect(c,0,0,143,85,paper);rect(c,0,0,143,2,'#fff0d2');rect(c,7,13,2,62,'#d3bca0');
    c.beginPath();c.rect(13,7,122,70);c.clip();c.fillStyle='#34404a';c.font='bold 11px "Microsoft YaHei",sans-serif';c.fillText(fit(c,profile.title,119),15,20);
    const material=profile.materials[0];c.font='9px "Microsoft YaHei",sans-serif';c.fillStyle='#7b6759';
    if(material){
      c.fillText(fit(c,material.path,119),15,36);c.fillStyle='#4e5354';
      originalLines(c,material.text,119).forEach((line,index)=>c.fillText(line,15,51+index*12));
    }else if(profile.purpose){
      c.fillStyle='#4e5354';originalLines(c,profile.purpose,119).forEach((line,index)=>c.fillText(line,15,39+index*12));
    }
    c.restore();
    c.save();c.globalAlpha=settle;c.translate(294,89+Math.round(4*(1-settle)));c.scale(.75,.75);drawProjectObject(c,profile,0,0,0,0);c.restore();
  }else{
    envelope(c,196,130,3.2);c.fillStyle='#67564b';c.font='bold 11px "Microsoft YaHei",sans-serif';c.textAlign='center';c.fillText('烂尾事务所',196,126);c.textAlign='left';
    // A sealed, unlabelled letter is all that exists before project selection.
    rect(c,191,139,10,10,'#bd7b72');rect(c,193,141,6,6,'#d6a18b');
  }
  rect(c,99,138,18*settle,5,'#edc6a3');rect(c,277-9*settle,139,16,4,'#eee2d0');
  for(let i=0;i<3;i++){const lift=(time*8+i*5)%20;c.save();c.globalAlpha=.13*(1-lift/20);rect(c,106+Math.sin(time+i)*2,129-lift,1,4,'#eddfc7');c.restore();}
  rect(c,0,230,W,10,'#252c36');
}
function road(c:CanvasRenderingContext2D,id:Identity,time:number,journey:boolean,paint:Painter){
  c.drawImage(staticScene(2),0,0);
  const duration=openingDuration(journey)-OPENING_CUTS[2],walk=ease(Math.min(1,time/(duration-.26))),x=123+111*walk,y=202-45*walk;
  glow(c,36,110,82,76,'242,191,128',.32);glow(c,111,111,52,65,'241,190,112',.43);glow(c,293,104,31,40,'241,190,112',.38);
  puddle(c,107,193,43,time,.29);puddle(c,284,146,20,time,.3);
  c.save();c.globalAlpha=.3*(1-walk*.8);rain(c,time+4.7);c.restore();
  actor(c,id,paint,'ghost',x+29,y-9,time+4.7,walk<1,journey);if(!journey)envelope(c,x+40,y-14,.7);
  actor(c,id,paint,'you',x,y,time+4.7,walk<1);
  envelope(c,x-11,y-4,.6);
  // Foreground foliage moves faster than the distant road for modest parallax.
  const drift=Math.round(walk*8);
  for(let i=0;i<5;i++){
    const px=i*15-13-drift,py=215+i%3*7;rect(c,px,py,18,28,'#172e39');rect(c,px+4,py-7,10,9,'#203a42');
    rect(c,337+i*14+drift,206+i%3*9,17,34,'#172e39');rect(c,341+i*14+drift,198+i%3*9,9,13,'#203a42');
  }
}
function shot(c:CanvasRenderingContext2D,index:number,id:Identity,time:number,journey:boolean,paint:Painter){
  c.save();c.imageSmoothingEnabled=false;c.globalAlpha=1;
  if(index===0)outside(c,id,time,paint);else if(index===1)desk(c,id,time,journey,paint);else road(c,id,time,journey,paint);
  c.restore();
}

export function renderOpening(c:CanvasRenderingContext2D,id:Identity,time:number,journey:boolean,paint:Painter){
  const t=Math.max(0,Math.min(openingDuration(journey),time)),index=t<OPENING_CUTS[1]?0:t<OPENING_CUTS[2]?1:2,local=t-OPENING_CUTS[index];
  outgoing??=canvas();incoming??=canvas();
  c.save();c.imageSmoothingEnabled=false;c.globalAlpha=1;
  if(index>0&&local<.32){
    shot(outgoing.getContext('2d')!,index-1,id,OPENING_CUTS[index]-OPENING_CUTS[index-1],journey,paint);
    shot(incoming.getContext('2d')!,index,id,local,journey,paint);
    c.drawImage(outgoing,0,0);c.globalAlpha=ease(local/.32);c.drawImage(incoming,0,0);c.globalAlpha=1;
  }else shot(c,index,id,local,journey,paint);
  // Both the first frame and the final hold remain fully illustrated.
  rect(c,0,0,W,8,'#0b1422');rect(c,0,H-8,W,8,'#0b1422');c.restore();
}
