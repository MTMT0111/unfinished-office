import type {Level,Board} from './game.ts';
import type {ProjectProfile} from './project-profile.ts';

const r=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
export function drawLandmarks(c:CanvasRenderingContext2D,theme:Level['theme']){
  const fill=(x:number,y:number,w:number,h:number,color:string)=>r(c,x,y,w,h,color);
  if(theme==='forest'){
    // A broken doorway frames the route without looking like a second playable exit.
    fill(15,67,11,95,'#273f46');fill(59,67,10,93,'#273f46');fill(18,64,48,10,'#43595a');fill(25,57,35,8,'#53665f');
    fill(18,80,5,69,'#4f6460');fill(59,80,4,36,'#556a60');fill(25,70,32,6,'#172e39');
    for(let i=0;i<7;i++){fill(17+i*7,60+i%3*4,8,3,'#52795f');fill(20,76+i*9,3,5,'#698464');}
    fill(36,139,18,3,'#64796c');fill(33,146,24,3,'#485f59');fill(29,153,31,3,'#3c5350');
    for(let i=0;i<4;i++){const x=323+i*13,y=132+i%2*12;fill(x,y,8,23,'#435659');fill(x+1,y-3,6,4,'#6e7b6b');fill(x+2,y+5,3,1,'#819888');}
  }else if(theme==='river'){
    for(let i=0;i<5;i++){fill(15+i*12,147,10,26,'#786e62');fill(17+i*12,149,1,21,'#a0967c');}fill(12,143,65,4,'#9c8b72');
    fill(23,109,3,41,'#6e6c65');fill(22,107,5,3,'#b0a28b');fill(25,120,34,1,'#a4a388');
    fill(33,181,31,4,'#5e716e');fill(29,176,39,5,'#8c8170');fill(35,171,27,5,'#243e4d');
    fill(326,87,11,64,'#334d57');fill(360,87,10,64,'#334d57');fill(333,78,32,9,'#50676a');fill(337,85,23,4,'#183544');
  }else if(theme==='garden'){
    for(let i=0;i<5;i++){fill(8+i*7,51-i*5,7,2,'#658c88');fill(43+i*7,31+i*5,7,2,'#658c88');}
    fill(42,29,2,52,'#8caba0');fill(12,57,2,20,'#456a68');fill(17,61,2,7,'#517a71');
    fill(324,53,44,2,'#536d69');fill(329,55,1,31,'#829b79');fill(358,55,1,23,'#829b79');
    for(const [x,y] of [[329,87],[358,79]]){fill(x-7,y,15,8,'#a07c69');fill(x-3,y-8,7,9,'#608e72');fill(x-7,y-5,6,4,'#79a584');}
  }else if(theme==='rooftop'){
    fill(322,53,41,25,'#1c2b40');fill(327,46,31,7,'#42516a');fill(333,41,19,5,'#5f6a7c');fill(341,35,2,7,'#a2a8a4');
    fill(331,58,24,14,'#314057');fill(341,56,3,20,'#8c9290');fill(330,62,25,2,'#6a7884');
    fill(18,185,51,3,'#8e8582');for(let i=0;i<4;i++)fill(20+i*14,171,2,16,'#6c737d');
    for(let i=0;i<9;i++)fill(10+i*8,83+Math.sin(i/8*Math.PI)*6,8,1,'#7b858a');
    fill(40,90,10,13,'#778391');fill(41,92,8,4,'#a9ae9d');
  }else if(theme==='workshop'){
    fill(18,129,46,31,'#203540');fill(21,132,40,24,'#39525a');fill(27,137,12,10,'#172a38');fill(44,138,11,2,'#8d9d87');
    fill(38,160,2,11,'#91866e');fill(39,169,36,2,'#91866e');fill(74,169,2,20,'#91866e');
    fill(321,138,38,26,'#283d47');fill(326,143,28,16,'#162a36');for(let i=0;i<3;i++){fill(330+i*8,147,4,4,'#456763');fill(331+i*8,154,2,2,'#9e9979');}
    fill(334,167,2,16,'#756e63');fill(319,183,17,2,'#756e63');
  }else if(theme==='library'){
    fill(143,5,98,3,'#5b6773');fill(158,9,68,2,'#444d62');fill(178,13,28,2,'#6b7180');
    fill(21,199,33,8,'#82766b');fill(24,195,26,4,'#a0937a');fill(26,189,22,6,'#d3c2a0');fill(36,189,1,7,'#a39581');
    fill(335,27,19,23,'#3b3c53');fill(338,30,13,17,'#adab95');fill(344,33,1,8,'#5f6171');fill(344,40,5,1,'#5f6171');
  }else{
    fill(20,48,35,25,'#35424e');fill(24,51,27,19,'#9aa18f');fill(37,54,1,10,'#404c56');fill(37,63,7,1,'#404c56');
    fill(321,68,43,22,'#283a48');fill(326,73,33,2,'#b7aa86');fill(326,79,23,2,'#74897e');
    for(let i=0;i<5;i++)fill(13+i*17,202,8,2,'#b29a76');
  }
}

export function drawAtmosphere(c:CanvasRenderingContext2D,level:Level,board:Board,time:number){
  c.save();
  // Atmosphere stays outside the tiles: silhouettes and goals remain readable.
  c.beginPath();c.rect(0,0,384,35);c.rect(0,35,106,205);c.rect(277,35,107,205);c.rect(106,203,171,37);c.clip();
  const indoor=['library','workshop'].includes(level.theme);
  for(let i=0;i<5;i++){
    const x=(i*93+Math.sin(time*.13+i)*19+420)%430-35,y=indoor?32+i*36:107+i*27;
    c.globalAlpha=indoor?.035:.055;c.fillStyle=indoor?'#c9b8a1':'#b8d1d0';c.fillRect(x,y,63+i%2*25,3);c.fillRect(x+9,y+3,48,2);
  }
  const beam=c.createLinearGradient(0,20,0,200);beam.addColorStop(0,'#b7c9cf');beam.addColorStop(1,'#b7c9cf00');
  c.globalAlpha=.09;c.fillStyle=beam;c.beginPath();c.moveTo(308,12);c.lineTo(343,12);c.lineTo(231,226);c.lineTo(168,226);c.fill();
  if(board.found){c.globalAlpha=.8;r(c,45,95,3,5,'#efc785');r(c,46,93,1,8,'#f9e8ba');c.globalAlpha=.1;r(c,36,85,21,23,'#efc785');}
  if(level.theme==='workshop'&&board.lit.length){c.globalAlpha=.85;for(let i=0;i<3;i++)r(c,330+i*8,147,4,4,'#8ec9b5');}
  c.restore();
}

/** A symbolic project workspace. Its shapes describe the chosen prop, not shipped features. */
export function drawProjectObject(c:CanvasRenderingContext2D,profile:ProjectProfile,x:number,y:number,phase=0,time=0){
  c.save();c.translate(Math.round(x),Math.round(y));
  c.beginPath();c.rect(0,0,64,90);c.clip();
  // A stable workspace arrangement, not an inference about a project's features.
  if((profile.seed>>>3)&1){c.translate(64,0);c.scale(-1,1);}
  const fill=(x:number,y:number,w:number,h:number,color:string)=>r(c,x,y,w,h,color);
  const ink='#182536',paper='#ede4ce',accent=profile.accent,muted='#627c81',warm='#ba9277';
  const variant=profile.seed%3,detail=(profile.seed>>>8)%3,beat=Math.floor(time*2)%4;
  fill(2,76,60,4,'#806d68');fill(7,80,4,9,'#4e505a');fill(53,80,4,9,'#4e505a');
  if(detail===1){fill(8,82,18,6,'#806d68');fill(15,84,4,1,paper);}
  if(detail===2){fill(6,85,50,3,'#806d68');fill(35,81,10,4,paper);}
  if(profile.family==='weather'){
    // An umbrella, wind vane and rain gauge remain legible at the native pixel scale.
    const canopy=27-variant*4,top=26+variant*4;
    fill(11,top+12,2,38-variant*4,warm);fill(variant*2,top+9,canopy,4,accent);fill(4+variant*2,top+4,canopy-8,5,accent);fill(9+variant,top,9-variant*2,4,accent);
    fill(34,24,3,52,muted);fill(25,28,22,2,paper);fill(43,24,6,7,accent);fill(26,24,3,10,accent);
    const gaugeTop=43+detail*4;
    fill(46,gaugeTop,13,75-gaugeTop,'#375763');fill(48,gaugeTop+2,9,71-gaugeTop,ink);fill(48,65-phase,9,7+phase,accent);
    for(let i=0;i<3;i++)fill(48,gaugeTop+6+i*5,3,1,paper);
    if((phase+variant)%2===0){for(let i=0;i<3+detail;i++)fill(4+i*12,6+(i*7+beat*3)%16,1,4,accent);}
    else{fill(10,8,9,9,'#e4c78c');fill(7,11,15,3,'#e4c78c');}
  }else if(profile.family==='writing'){
    fill(3,50,38,24,warm);
    if(variant===0){
      fill(5,46,17,26,paper);fill(24,46,15,26,'#d5c7ac');fill(22,45,2,29,'#8e7d70');
      for(let i=0;i<3;i++){fill(8,51+i*5,10-i*2,1,muted);fill(27,51+i*5,8,1,muted);}
    }else{
      fill(7,43,26,29,'#d5c7ac');fill(variant===1?4:12,47,26,27,paper);
      for(let i=0;i<4;i++)fill(variant===1?10:16,52+i*5,17-i%2*4,1,muted);
      if(variant===1)for(let i=0;i<4;i++)fill(4,51+i*6,3,2,'#8e7d70');
      else{fill(16,45,9,3,accent);fill(17,44,7,1,accent);}
    }
    fill(44,63,13,11,ink);fill(48,59,6,4,accent);fill(49,34,2,28,accent);fill(51,29,4,17,paper);fill(55,25,4,13,paper);
    for(let i=0;i<2+(phase+detail)%3;i++){fill(8+i*2,34-i*6,23,4,i%2?accent:warm);fill(10+i*2,35-i*6,18,1,paper);}
    fill(2+detail*5,6,21,12,'#d8cab1');fill(6+detail*5,10,12,1,muted);
  }else if(profile.family==='software'){
    const monitorTop=20-variant*5,monitorWidth=47-variant*5;
    fill(4,monitorTop,monitorWidth,54-monitorTop,'#4f6874');fill(7,monitorTop+3,monitorWidth-6,47-monitorTop,ink);fill(10,monitorTop+7,3,3,accent);
    for(let i=0;i<3;i++){fill(16,monitorTop+7+i*7,12+(i+detail)%3*4,2,i===phase%3?paper:accent);}
    fill(23,54,8,9,muted);fill(14,63,27,3,muted);fill(3,69,43,5,'#bcc3bc');
    for(let i=0;i<8;i++)fill(6+i*5,70,2,2,ink);
    fill(52,40,11,34,'#4c6372');for(let i=0;i<4;i++){fill(54,45+i*6,6,2,muted);fill(54,45+i*6,2,2,i===beat?paper:accent);}
    for(let i=0;i<(phase+detail)%4;i++){fill(6+i*13,3,7,4,accent);if(i)fill(i*13,5,5,1,muted);}
  }else if(profile.family==='music'){
    const speakerTop=variant===1?34:variant===2?53:42;
    fill(2,speakerTop,16,74-speakerTop,'#39485f');fill(5,speakerTop+5,10,10,ink);fill(9,speakerTop+8,3,3,accent);
    if(variant!==2)fill(6,62,8,8,ink);
    if(variant===2){fill(2,32,16,17,paper);fill(4,34,12,11,ink);fill(8,38,4,4,accent);}
    fill(22,52,40,22,warm);fill(29,55,19,14,ink);fill(26,58,25,8,ink);fill(36,59,5,5,accent);fill(38,61,1,1,paper);
    fill(55,55,2,11,paper);fill(47,65,10,2,paper);fill(26,71,3,1,accent);
    for(let i=0;i<5;i++){const height=4+(i*5+phase*3+detail*4)%15;fill(25+i*7,45-height,3,height,i===beat?paper:accent);}
    for(let i=0;i<1+(phase+variant)%3;i++){fill(8+i*18,7+i%2*6,2,12,accent);fill(4+i*18,17+i%2*6,5,3,accent);}
  }else if(profile.family==='garden'){
    const pots=variant===1?2:3,potWidth=pots===2?19:15;
    for(let i=0;i<pots;i++){
      const px=pots===2?6+i*31:4+i*20,height=12+((phase+i+detail)%4)*5,stem=px+Math.floor(potWidth/2);
      fill(px,63,potWidth,11,warm);fill(px+2,73,potWidth-4,2,'#815f58');fill(stem,63-height,2,height,accent);
      fill(stem-5,58-height,6,4,accent);fill(stem+2,54-height,6,4,accent);fill(stem-2,51-height,6,4,i===(phase+variant)%pots?'#e2c28d':accent);
      if(variant===2){fill(stem-5,62-height,4,6,accent);fill(stem+4,58-height,3,6,accent);}
      fill(px+4,70,2,5,paper);
    }
    fill(5,10,2,30,muted);fill(57,10,2,32,muted);fill(5,10,54,2,muted);fill(12,6,40,2,muted);
    fill(39,30,11,11,'#a6bac1');fill(47,26,10,2,'#a6bac1');fill(37,27,3,7,'#a6bac1');
  }else if(profile.family==='photo'){
    fill(5,38,28,18,'#a9a4ad');fill(10,34,12,4,'#a9a4ad');fill(13,41,12,12,ink);fill(16,44,6,6,accent);fill(28,41,3,3,paper);
    fill(17,56,3,20,muted);for(let i=0;i<5;i++){fill(14-i*2,58+i*3,3,3,muted);fill(21+i*2,58+i*3,3,3,muted);}
    fill(1,14,62,1,muted);
    const frames=2+(phase+variant)%2;
    for(let i=0;i<frames;i++){
      const portrait=(i+detail)%2===0,px=frames===2?7+i*30:3+i*20,w=portrait?12:18,h=portrait?18:12;
      fill(px+4,13,2,4,warm);fill(px-1,18,w,h,paper);fill(px+1,20,w-4,h-6,'#536c79');fill(px+3,23,w-8,3,accent);
    }
    fill(41,43,19,29,ink);const rows=variant===1?2:3;
    for(let i=0;i<rows;i++){const rowY=46+i*(rows===2?12:8);fill(44,rowY,13,rows===2?9:5,accent);fill(41,rowY+1,1,2,paper);fill(59,rowY+1,1,2,paper);}
  }else{
    const pageX=variant===1?10:3,pageY=variant===1?24:variant===2?40:27,pageWidth=variant===1?28:39;
    if(variant===2){fill(7,34,32,5,'#d1c6b1');fill(10,30,25,3,paper);}
    fill(pageX,pageY,pageWidth,74-pageY,'#d1c6b1');fill(pageX+3,pageY+3,pageWidth-6,68-pageY,paper);fill(pageX+7,pageY+8,13,2,muted);
    for(let i=0;i<2+(phase+detail)%3;i++){const lineY=pageY+16+i*5;if(lineY<68)fill(pageX+7,lineY,17-i*3,1,muted);}
    fill(45,55,12,19,warm);fill(47,36,2,20,accent);fill(53,41,2,16,paper);
    fill(33,17,18,7,accent);fill(36,24,12,4,accent);fill(41,28,3,8,muted);fill(40,13,4,4,paper);
  }
  c.restore();
}

export function drawProjectLandmarks(c:CanvasRenderingContext2D,profile:ProjectProfile,index:number,time:number,found=false){
  c.save();
  // Keep an explicit gap around every board tile, wall, actor and moving parcel.
  c.beginPath();c.rect(0,35,80,147);c.rect(312,35,72,147);c.clip();
  r(c,5,44,69,131,'#1b2b36');r(c,7,46,65,2,profile.accent);
  const caption=(text:string,x:number,y:number,width:number,size:number)=>{
    c.font=`${size}px "Microsoft YaHei",sans-serif`;
    const all=Array.from(text.replace(/\s+/g,' ').trim()),limit=Math.floor(width/(size*.5));
    const chars=all.slice(0,limit);let shortened=all.length>limit;
    while(chars.length&&c.measureText(chars.join('')+(shortened?'…':'')).width>width){chars.pop();shortened=true;}
    c.fillText(chars.join('')+(shortened?'…':''),x,y);
  };
  c.fillStyle='#e7e0cb';caption(profile.title,10,61,59,7);
  drawProjectObject(c,profile,7,76,index,time);
  r(c,320,62,58,108,'#20333e');r(c,321,63,56,2,profile.accent);
  const material=profile.materials.length?profile.materials[index%profile.materials.length]:undefined;
  const arrangement=(profile.seed>>>5)%3;
  const papers=arrangement===0?[[326,78,42,20],[326,104,42,20],[326,130,42,20]]:
    arrangement===1?[[325,78,35,25],[335,101,36,25],[326,125,36,25]]:
      [[326,78,18,29],[350,78,18,29],[326,115,42,34]];
  for(const [i,[x,y,w,h]] of papers.entries()){
    const lit=i<=index%3;
    r(c,x,y,w,h,lit?'#d0c4ad':'#54616b');r(c,x+3,y+5,w-8,1,lit?'#687780':'#81918c');r(c,x+3,y+10,Math.max(5,w-13-(profile.seed+i)%5),1,lit?'#687780':'#81918c');
    r(c,x+w-5,y-2,4,5,found&&i===index%3?profile.accent:'#977e69');
  }
  c.fillStyle=profile.accent;caption(material?.path.split('/').at(-1)??'未附原件',324,164,50,6);
  c.restore();
}
