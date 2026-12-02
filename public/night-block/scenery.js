/* Pixel scenery and objects for the connected night districts. */
'use strict';
window.NightScenery = function({point,diamonds,rect,polygon,line,solid,deck,face,noise,wetLight,tenement}) {
  // Sky, horizon, pavement, secondary stone, trim, emitted light.
  const colours = {
    dock:['#152930','#618d87','#394c51','#56635e','#526c69','#ffd091'],
    market:['#312839','#b4816d','#695454','#7d5f56','#ba7464','#ffd08b'],
    factory:['#262b36','#996955','#505058','#676366','#aa765a','#ffab64'],
    garden:['#192f35','#799c85','#445953','#526951','#699a80','#cded9b'],
    rail:['#232b3e','#8a899f','#50535e','#666571','#8493a5','#f3cb78'],
    rooftop:['#222841','#9585a2','#4d5265','#666c76','#929ea4','#ffbfab'],
    canal:['#173039','#679d9b','#48615d','#60746b','#65a9aa','#b4f1e0'],
    archive:['#302637','#ac8574','#64585b','#776564','#b39a79','#ffe2a2'],
  };
  function mast(c,x,y,h,tint) {
    line(c,[x-9,y],[x-2,y-h],'#334449',3);line(c,[x+9,y],[x+2,y-h],'#34484b',3);
    for(let i=4;i<h-6;i+=9) {
      const wide=8*(1-i/h);
      line(c,[x-wide,y-i],[x+wide,y-i-8],tint);line(c,[x+wide,y-i],[x-wide,y-i-8],tint);
    }
  }
  function crane(c,x,y,h,tint) {
    mast(c,x,y,h,tint);
    const yy=y-h;
    polygon(c,[[x-27,yy-6],[x-12,yy-13],[x+61,yy-11],[x+62,yy-7]],'#263b40');
    line(c,[x-12,yy-13],[x+61,yy-11],tint,2);line(c,[x+1,yy-38],[x+51,yy-12],tint);
    line(c,[x,yy-38],[x,yy-8],'#4f6767',2);rect(c,x-22,yy-7,20,9,'#526762');
    rect(c,x-18,yy-6,7,4,'#f3c780');rect(c,x-9,yy-6,4,4,'#7b9991');
    line(c,[x+50,yy-9],[x+50,yy+18],'#35464a');rect(c,x+48,yy+17,5,3,tint);
  }
  function awning(c,x,y,z,tint) {
    for(let i=0;i<10;i++) {
      const xx=x+i*.18, color=i%2?tint:'#c1b19a';
      const a=point(xx,y,z), b=point(xx+.18,y,z), f=point(xx+.18,y+.56,z-5), g=point(xx,y+.56,z-5);
      polygon(c,[a,b,f,g],color);polygon(c,[g,f,[f[0],f[1]+3],[g[0],g[1]+3]],i%2?'#97634e':'#978f7c');
    }
    for(const xx of [x+.05,x+1.73])line(c,point(xx,y+.5,z-5),point(xx,y+.5),'#5d524b',2);
    solid(c,x,y,x+1.8,y+.48,8,0,['#af9878','#795748','#5b4a45']);
    for(let i=0;i<12;i++){const [sx,sy]=point(x+.12+i*.14,y+.28,10+(i%3));rect(c,sx,sy,3,3,i%3===0?'#d6ad68':'#a97768');}
  }
  function greenhouse(c,x,y) {
    const a=point(x,y,27), b=point(x+2.6,y,27), ridge=point(x,y+.55,47), end=point(x+2.6,y+.55,47);
    const front=point(x,y+1.1,27), far=point(x+2.6,y+1.1,27);
    solid(c,x,y,x+2.6,y+1.1,27,0,['#69958a','#4e776d','#3e675f']);
    polygon(c,[a,b,end,ridge],'#7baba0');polygon(c,[ridge,end,far,front],'#699a90');
    for(let i=0;i<=5;i++){
      const xx=x+i*.52;
      line(c,point(xx,y,27),point(xx,y+.55,47),'#b0d1ad');line(c,point(xx,y+.55,47),point(xx,y+1.1,27),'#b3ccae');
      line(c,point(xx,y+1.1,27),point(xx,y+1.1,1),'#99b09b',2);
      for(let j=0;j<3;j++){const [sx,sy]=point(xx-.07,y+1.1,4+j*4);rect(c,sx-2,sy,4,4,'#3e654f');}
    }
    line(c,ridge,end,'#d2d9b5',2);line(c,front,far,'#b3c7a8',2);
  }
  function chimney(c,x,y,h,accent) {
    const [sx,sy]=point(x,y);rect(c,sx-6,sy-h,12,h,'#705951');rect(c,sx+3,sy-h,4,h,'#53494a');
    for(let i=0;i<h;i+=9) {rect(c,sx-6,sy-i,13,1,'#947c6e');rect(c,sx-4+(i%2)*5,sy-i-8,1,7,'#79675f');}
    rect(c,sx-8,sy-h-1,16,4,accent);
    for(let i=0;i<23;i++){const wx=sx-i*1.8,wy=sy-h-8-i*1.8;rect(c,wx-noise(i+88)*8,wy,7+i*.6,3+noise(i+94)*5,'#b1a09640');}
  }
  function stacks(c,x,y,len) {
    solid(c,x,y,x+len,y+.48,39,0,['#b59f80','#755846','#594a44']);
    for(let s=0;s<3;s++) {
      for(let i=.07;i<len-.1;i+=.12){
        const f=noise(i*52+s*214);
        face(c,x+i,y+.49,11+s*12,.095,7+Math.floor(3*f),'x',['#b28a65','#819087','#986961','#998882'][Math.floor(f*4)]);
      }
      face(c,x,y+.49,3+s*12,len,2,'x','#c3a983');
    }
  }
  function gantry(c,x,y,col) {
    for(const xx of [x,x+3.3]) {
      solid(c,xx,y,xx+.2,y+.28,41,0,['#98978d','#65736e','#4b5758']);
      line(c,point(xx,y,28),point(xx+.49,y,41),col,2);
    }
    solid(c,x-.14,y-.1,x+3.7,y+.35,45,40,['#828b80','#596a66','#465754']);
    for(let n=0;n<4;n++){const [sx,sy]=point(x+.22+n*.87,y+.38,38);rect(c,sx-1,sy,5,2,col);}
  }
  function dish(c,x,y,wide) {
    rect(c,x-2,y-22,4,24,'#878887');
    polygon(c,[[x-wide,y-38],[x-wide+4,y-23],[x+3,y-14],[x+wide,y-18]],'#9ea6aa');
    line(c,[x-wide,y-38],[x+wide,y-18],'#ddd0b6',2);
    line(c,[x,y-26],[x+3,y-42],'#aaa89b',2);rect(c,x+2,y-44,4,4,'#edbd97');
  }
  function aqueduct(c,x,y) {
    for(let j=0;j<5;j++){
      const xx=x+j*.75;
      solid(c,xx,y,xx+.22,y+.53,35,-15,['#8c9a8a','#61746e','#495b5d']);
      line(c,point(xx+.1,y+.55,24),point(xx+.35,y+.55,32),'#91a18d',3);
    }
    solid(c,x-.07,y-.05,x+3.52,y+.57,36,30,['#99afa1','#607771','#586b69']);
    deck(c,x-.07,y+.10,x+3.51,y+.43,37,'#80b3b0');
  }
  function atmosphere(c,d,p) {
    const seed=d.id*89;
    const sky=c.createLinearGradient(0,0,0,235);
    sky.addColorStop(0,p[0]);sky.addColorStop(.67,p[1]);sky.addColorStop(1,p[2]);
    rect(c,0,0,640,380,sky);
    const mx=30+noise(seed+37)*565,my=21+noise(seed+19)*53;
    polygon(c,[[mx-11,my-4],[mx-5,my-11],[mx+5,my-11],[mx+11,my-5],[mx+11,my+5],[mx+4,my+11],[mx-4,my+11],[mx-11,my+4]],p[5]+'bb');
    for(let i=0;i<75;i++){const ex=noise(seed+i+9)*640,ey=noise(seed+172+i)*100;rect(c,ex,ey,8+noise(i)*69,1,p[5]+'1a');}
    for(let layer=0;layer<2;layer++)for(let i=0;i<44;i++){
      const x=i*16-7,w=8+noise(i+seed)*17,top=42+layer*36+noise(i*4+seed+layer*108)*57;
      rect(c,x,top,w,165-top,layer?'#364549':p[4]+'7d');
      if(layer)for(let r=top+4;r<148;r+=7)for(let wx=x+2;wx<x+w-3;wx+=6)if(noise(wx+r)>.58)rect(c,wx,r,2,2,p[5]+'55');
    }
    const sea=c.createLinearGradient(0,154,0,380);
    sea.addColorStop(0,p[1]);sea.addColorStop(.45,p[0]);sea.addColorStop(1,'#13232d');
    rect(c,0,154,640,226,sea);
    for(let i=0;i<760;i++){
      const x=noise(i+927+seed)*640,y=156+noise(seed+i*3)*225;
      rect(c,x,y,2+noise(i+66)*17,1,p[4]+(i%5?'38':'81'));
    }
    if(d.biome==='archive'||d.biome==='rooftop') {
      for(let i=0;i<9;i++){
        const xx=13+i*71+noise(i+seed)*16, length=11+noise(seed+21+i)*39;
        polygon(c,[[xx,0],[xx+18,0],[xx+18,length],[xx,length+8]],'#35424c');
        for(let r=2;r<length;r+=6)for(let j=2;j<15;j+=5)rect(c,xx+j,r,2,2,p[5]+'80');
        line(c,[xx,length+8],[xx+18,length],p[4]);
      }
    }
  }
  function backdrop(c,d) {
    const p=colours[d.biome]||colours.dock;
    atmosphere(c,d,p);
    const shift=(d.id%3)*.18;
    tenement(c,-3.7,3.8-shift,2.1,2.1,39+9*(d.id%3),d.id*81);
    tenement(c,5.9,-3.9,2.3,2.3,52+7*(d.id%4),d.id*17,true);
    if(d.biome==='market'){
      for(let i=0;i<3;i++)awning(c,1.7+i*2,-1.5,24,[p[4],'#658582','#ba8758'][i]);
      for(let i=0;i<8;i++){const x=20+i*29,y=44+Math.sin(i*.5)*10;line(c,[x,y-7],[x,y],'#393b3a');rect(c,x-4,y,8,8,'#d77857');rect(c,x-2,y+1,4,6,'#f4b57c');rect(c,x,y+9,1,3,'#bb926a');}
    } else if(d.biome==='garden'){
      greenhouse(c,4.5+shift,-1.72);greenhouse(c,-2.8,4.8);
      for(let i=0;i<11;i++){const x=i*15+4,y=78+noise(i+65)*114;tree(c,x,y,.9+noise(i)*.28,p[4]);}
    } else if(d.biome==='factory'){
      for(let i=0;i<4;i++)chimney(c,3.1+i*1.24,-1.7,34+noise(d.id+i)*76,p[4]);
      crane(c,119,157,79,'#cda57f');gantry(c,6,-1.3,p[5]);
    } else if(d.biome==='rail'){
      gantry(c,3.18,-1.3,p[5]);gantry(c,6.9,-1.3,p[5]);
      for(let i=0;i<4;i++){
        const xx=-2.5,yy=1.6+i*1.25;
        solid(c,xx,yy,xx+.78,yy+1.18,17,2,['#8c9388','#647573','#46575e']);
        for(let j=0;j<4;j++)face(c,xx+.79,yy+.09+j*.29,14,.19,5,'y','#e3bd7d');
      }
    } else if(d.biome==='rooftop'){
      const [x,y]=point(6.9,-2.7,60);dish(c,x,y,19);mast(c,125,123,96,p[4]);dish(c,114,108,15);
      line(c,[99,47],[211,33],'#525263');line(c,[211,33],[330,49],'#525263');
    } else if(d.biome==='archive'){
      for(let i=0;i<3;i++)stacks(c,.4+i*2.85,-1.31,2.42);
      for(let i=0;i<4;i++){const [sx,sy]=point(-1,3+i);rect(c,sx-3,sy-34,6,30,'#9d8b75');rect(c,sx-5,sy-36,10,3,'#baa993');}
    } else if(d.biome==='canal'){
      aqueduct(c,1.5,-1.25);aqueduct(c,5.7,-1.25);crane(c,112,159,47,'#8dbaae');
    } else {crane(c,117,152,77,p[4]);crane(c,519,122,81,p[4]);}
    districtLandmark(c,d.id,p);
  }
  function clockTower(c,sx,sy,tint) {
    polygon(c,[[sx-15,sy],[sx-14,sy-80],[sx+9,sy-80],[sx+10,sy]],'#625f5c');
    polygon(c,[[sx+9,sy],[sx+9,sy-80],[sx+19,sy-84],[sx+19,sy-5]],'#49494e');
    polygon(c,[[sx-19,sy-80],[sx-4,sy-102],[sx+2,sy-102],[sx+16,sy-81]],'#566466');
    for(let yy=sy-5;yy>sy-63;yy-=8)rect(c,sx-12,yy,19,1,'#9d8a73');
    const x=sx-3,y=sy-69;
    polygon(c,[[x-8,y-4],[x-4,y-8],[x+4,y-8],[x+8,y-4],[x+8,y+4],[x+4,y+8],[x-4,y+8],[x-8,y+4]],tint);
    line(c,[x,y],[x-1,y-5],'#464c4b',2);line(c,[x,y],[x+4,y+1],'#464c4b',2);
    rect(c,sx-1,sy-108,2,6,'#debf8a');
  }
  function waterwheel(c,x,y) {
    c.save();c.translate(x,y);c.scale(.76,1);
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6,n=angle+Math.PI/6;
      const a=[19*Math.cos(angle),19*Math.sin(angle)],b=[19*Math.cos(n),19*Math.sin(n)];
      line(c,[0,0],a,'#876a4f',2);line(c,a,b,'#c6a377',3);
      rect(c,a[0]-2,a[1]-2,5,5,'#cdb38a');
    }
    rect(c,-3,-3,6,6,'#626b68');c.restore();
  }
  function streetBoat(c,x,y) {
    polygon(c,[[x-45,y-5],[x-16,y-13],[x+45,y+8],[x+31,y+15],[x+10,y+17]],'#253944');
    polygon(c,[[x-44,y-7],[x-17,y-15],[x+43,y+6],[x+31,y+10],[x+13,y+11]],'#a08b72');
    polygon(c,[[x-29,y-7],[x-14,y-10],[x-2,y-6],[x-9,y-2]],'#526d6f');
    for(let i=0;i<3;i++){rect(c,x+3+i*7,y-4+i*2,6,6,'#876b52');rect(c,x+4+i*7,y-4+i*2,5,2,'#ba986e');}
    rect(c,x-12,y-36,2,27,'#657574');line(c,[x-11,y-34],[x-32,y-6],'#788883');
  }
  function balloon(c,x,y,p) {
    const shape=[[x-12,y-6],[x-8,y-14],[x,y-17],[x+8,y-14],[x+12,y-7],[x+11,y+2],[x+4,y+9],[x-3,y+10],[x-11,y+3]];
    polygon(c,shape,p[5]);polygon(c,[[x-1,y-16],[x+3,y-14],[x+5,y-4],[x+3,y+9],[x,y+10],[x+1,y-3]],p[4]);
    line(c,[x-5,y+8],[x-2,y+15],p[4]);line(c,[x+5,y+8],[x+2,y+15],p[4]);rect(c,x-3,y+15,6,4,'#766e6c');
    line(c,[x,y+19],[x-29,y+81],p[4]);
  }
  function districtLandmark(c,id,p) {
    switch(id){
      case 1: // A terrace of saplings rises above the nursery.
        gantry(c,-2,4,p[5]);
        for(let j=0;j<6;j++){const [x,y]=point(-1.9+j*.50,4,44);tree(c,x,y,.60,'#879b72');}
        break;
      case 2:
        tenement(c,2,-2.6,1.25,1.65,97,73,true);stacks(c,2,-.94,1.25);break;
      case 3:
        mast(c,405,98,96,'#c0a791');for(let k=0;k<3;k++)rect(c,392+k*2,11+k*12,27-k*4,2,p[5]);break;
      case 4:greenhouse(c,1.1,-1.8);break;
      case 5:
        for(let k=0;k<5;k++){const x=50+k*30;line(c,[x,53],[x+31,48],'#9295a1');rect(c,x+6,52,8,12,['#ad8d8d','#ded1ae','#8a9ea0'][k%3]);}
        dish(c,478,57,14);break;
      case 6:streetBoat(c,82,230);streetBoat(c,554,246);break;
      case 7:
        for(let k=0;k<3;k++)awning(c,-2.9,4.3+k*1.35,22+k*2,['#be7666','#739384','#c39e72'][k]);break;
      case 8:
        solid(c,1.8,-1.4,2.9,-.7,29,0,['#946c58','#705449','#5c4441']);
        face(c,1.98,-.68,21,.7,14,'x','#c26542');face(c,2.08,-.66,18,.48,11,'x','#f7ad60');break;
      case 9:waterwheel(c,420,91);waterwheel(c,445,104);break;
      case 10:crane(c,395,96,60,'#cda57f');crane(c,557,134,89,'#cda57f');break;
      case 11:
        for(let i=0;i<5;i++){const [x,y]=point(1.9+i*1.2,-.65,30);rect(c,x-3,y-17,6,42,'#897f6e');rect(c,x-5,y-17,10,4,'#bfaa86');}
        break;
      case 12:
        for(let i=0;i<4;i++)awning(c,1.6+i*1.8,-1.4,36,'#879a94');break;
      case 13:aqueduct(c,-2.1,5.6);break;
      case 14:greenhouse(c,2.6,-.99);greenhouse(c,5.24,-.99);break;
      case 15:
        mast(c,472,118,62,p[4]);rect(c,462,52,16,10,'#3d4448');rect(c,464,54,4,4,'#c98364');rect(c,471,54,4,4,'#8f9988');break;
      case 16:
        for(let i=0;i<9;i++){const x=230+i*18,y=17+noise(i+29)*32;polygon(c,[[x,y],[x+9,y-3],[x+14,y+8],[x+4,y+12]],i%2?'#cabaa1':'#978d85');}
        break;
      case 17:clockTower(c,378,139,p[5]);break;
      case 18:balloon(c,380,44,p);balloon(c,220,21,p);break;
      case 19:
        for(let i=0;i<21;i++){const x=39+noise(i+7)*82,y=200+noise(i+17)*43;rect(c,x,y,10,2,'#698e7c');rect(c,x+3,y-2,4,3,'#cbb4a4');}
        break;
    }
  }
  function ground(c,d) {
    const p=colours[d.biome]||colours.dock;
    solid(c,-.5,-.5,8.5,6.5,0,-29,[p[2],'#39484a','#2e3c43']);
    for(let x=0;x<=8;x++)for(let y=0;y<=6;y++){
      const seed=d.id*97+x*21+y*53;
      deck(c,x-.487,y-.487,x+.487,y+.487,0,noise(seed)>.72?p[3]:p[2]);
      for(let i=0;i<9;i++){const [sx,sy]=point(x+noise(seed+i*11)-.5,y+noise(seed+i*23+14)-.5);rect(c,sx,sy,1+noise(i+seed)*5,1,i%3?'#142d303f':p[5]+'38');}
      if(d.biome==='garden'){
        for(let i=0;i<3;i++){
          const [sx,sy]=point(x+noise(seed+i)-.48,y+noise(seed+98+i)-.48);
          line(c,[sx,sy],[sx-2,sy-3],'#9fae76');line(c,[sx,sy],[sx+2,sy-4],'#718d69');
        }
      }
    }
    for(let x=-.43;x<8.5;x+=.42){face(c,x,6.5,-2,.12,16,'x',p[4]);face(c,x,6.5,-13,.19,12,'x','#26383d');}
    for(let y=-.4;y<6.5;y+=.48)face(c,8.5,y,-3,.23,12,'y',p[2]);
    if(d.biome==='rail'||d.biome==='factory'){
      for(const yy of [1.56,4.76]){
        for(let x=-.42;x<8.45;x+=.35)deck(c,x,yy-.34,x+.08,yy+.36,0,'#433d3c');
        for(const off of [-.19,.18]){deck(c,-.49,yy+off,8.49,yy+off+.07,1,'#38444a');deck(c,-.49,yy+off,8.49,yy+off+.03,2,'#b1afa0');}
      }
    } else if(d.biome==='archive'||d.biome==='market'){
      for(const off of [1.39,4.59]){
        deck(c,-.48,off,8.48,off+.055,0,p[4]);deck(c,-.48,off+.15,8.48,off+.19,0,p[4]);
      }
    } else if(d.biome==='canal'||d.biome==='dock'){
      for(let x=0;x<9;x+=.52)for(const yy of [-.39,6.38])deck(c,x-.34,yy,x-.07,yy+.065,0,p[5]+'99');
    } else if(d.biome==='rooftop'){
      for(let y=-.45;y<6.46;y+=.75)deck(c,6.48,y,6.6,y+.35,1,p[5]);
    }
    wetLight(c,170,150,126,71,p[4]+'33');wetLight(c,435,161,110,56,p[5]+'35');
  }
  function tree(c,x,y,scale=1,tint='#788f73') {
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
    rect(c,-2,-18,5,18,'#534d42');rect(c,-1,-19,2,17,'#a29573');
    for(const [cx,cy,w,h,col] of [[-4,-17,18,11,'#314e49'],[4,-21,16,11,'#436257'],[-4,-25,15,12,tint],[3,-29,12,9,'#91a287']]){
      polygon(c,[[cx-w/2,cy],[cx-w/2+3,cy-h/2],[cx+w/3,cy-h/2],[cx+w/2,cy],[cx+w/2-3,cy+h/2],[cx-w/3,cy+h/2]],col);
    }
    rect(c,-7,-26,5,2,'#b1b096');rect(c,4,-32,4,2,'#bdbe99');c.restore();
  }
  const card={
    hammer:['....aaa.','...abba.','...aaaa.','....dc..','...dc...','..dc....','.dc.....','.c......'],
    shears:['.a....a.','..a..a..','...aa...','...dd...','..c..c..','.c.c.c.c','.ccc.cc.'],
    fuse:['...aa...','..dbbd..','...cc...','..dccd..','..dccd..','...cc...','..dbbd..','...aa...'],
    relic:['...aa...','..abbd..','.abbccd.','dbbcccad','.dcccad.','..dcad..','...dd...'],
  };
  function pickup(c,x,y,kind,t) {
    const col=kind==='relic'?'#f4cb80':'#8ce5d4';
    const [sx,sy]=point(x,y);wetLight(c,sx,sy,16,6,col+'4d');
    const top=Math.round(sy-21+Math.sin(t*2.3+x)*2);
    const palette={a:'#f9efd6',b:'#bdc8b2',c:col,d:'#557678'};
    card[kind].forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.')rect(c,sx-8+i*2,top+j*2,2,2,palette[v]);}));
    rect(c,sx+11,top-1,1,5,col);rect(c,sx+9,top+1,5,1,col);
  }
  function prop(c,o,t,biome) {
    const {x,y,kind}=o,[sx,sy]=point(x,y);
    if(card[kind]){pickup(c,x,y,kind,t);return;}
    polygon(c,diamonds(x+.04,y+.02,.3),'#172c344f');
    if(kind==='tree'){tree(c,sx,sy,.91,biome==='archive'?'#9a8e74':'#719077');}
    if(kind==='crate'){
      solid(c,x-.26,y-.23,x+.25,y+.23,14,0,['#a18c6d','#846c54','#6a5d53']);
      for(const xx of [x-.23,x+.16])face(c,xx,y+.235,14,.07,14,'x','#c1ac85');
      line(c,point(x-.18,y+.238,2),point(x+.15,y+.238,12),'#b8a27a',2);
      deck(c,x-.26,y-.13,x+.25,y-.08,15,'#716758');
    }
    if(kind==='vent'){
      solid(c,x-.28,y-.26,x+.28,y+.26,11,0,['#8b9590','#5f7374','#495d62']);
      for(let n=-.20;n<.24;n+=.08)deck(c,x+n,y-.18,x+n+.045,y+.18,12,'#374d54');
      face(c,x-.18,y+.27,9,.26,3,'x','#b99c70');
    }
    if(kind==='gate'){
      solid(c,x-.36,y-.10,x+.36,y+.10,19,0,['#879493','#52676b','#485561']);
      for(let n=-.28;n<.33;n+=.14)face(c,x+n,y+.11,16,.075,12,'x','#283f46');
      const [xx,yy]=point(x+.24,y+.11,20);rect(c,xx-2,yy-4,5,7,'#504d42');rect(c,xx,yy-3,2,2,'#ffae76');
    }
    if(kind==='rubble'){
      for(const [vx,vy,r,h] of [[-.12,-.16,.18,7],[.2,-.05,.15,11],[.02,.17,.20,9],[-.24,.11,.10,5]]){
        const [xx,yy]=point(x+vx,y+vy);const w=r*40;
        polygon(c,[[xx-w,yy-1],[xx-w+2,yy-h],[xx,yy-h-2],[xx+w,yy-4],[xx+w-2,yy+1],[xx,yy+3]],'#96948a');
        polygon(c,[[xx,yy-h-2],[xx+w,yy-4],[xx+w-2,yy+1],[xx,yy+3],[xx-2,yy-3]],'#6c7270');
        rect(c,xx-3,yy-h,2,1,'#dfbd8e');
      }
    }
    if(kind==='vine'){
      for(let n=0;n<5;n++){
        const k=sx-12+n*5,h=14+noise(x+y+n)*13;
        line(c,[k,sy],[k+2,sy-h],'#a0ad77',2);
        for(let i=2;i<h;i+=6){const j=(i+n)%2?1:-1;polygon(c,[[k,sy-i],[k+j*5,sy-i-2],[k+j*6,sy-i-6],[k+j,sy-i-4]],i%3?'#84985c':'#b2ac75');}
      }
    }
  }
  const gates={up:[2,0,0,-1],right:[8,3,1,0],down:[2,6,0,1],left:[0,3,-1,0]};
  function thresholds(c,d) {
    for(const dir of Object.keys(d.exits)){
      if(d.exits[dir]==null)continue;
      const [x,y,a,b]=gates[dir],p=colours[d.biome]||colours.dock;
      for(let n=.39;n<1.35;n+=.15) {
        const xx=x+a*n,yy=y+b*n;
        solid(c,xx-(a?.07:.31),yy-(b?.07:.31),xx+(a?.07:.31),yy+(b?.07:.31),0,-4,['#83938b','#425759','#38484c']);
      }
      for(const offset of [-.30,.30]){
        const xx=x+a*.68+b*offset, yy=y+b*.68+a*offset, [sx,sy]=point(xx,yy);
        rect(c,sx-2,sy-8,4,9,'#3a4d4e');rect(c,sx-2,sy-9,4,3,p[5]);rect(c,sx-1,sy-9,2,1,'#fff2c8');
      }
      for(let n=0;n<2;n++){
        const xx=x+a*(n*.16-.08), yy=y+b*(n*.16-.08);
        const tip=point(xx+a*.12,yy+b*.12);
        line(c,point(xx-b*.14,yy-a*.14),tip,'#b7eee0',2);
        line(c,tip,point(xx+b*.14,yy+a*.14),'#b7eee0',2);
      }
    }
  }
  function weather(c,d,t) {
    const kind=d.biome;
    const rain=kind==='dock'||kind==='canal'||kind==='market';
    const seed=d.id*113;
    for(let i=0;i<(rain?39:18);i++){
      const x=(noise(i+741+seed)*640+640-(t*(rain?18:7))%640)%640;
      const y=(noise(i+532+seed)*380+t*(rain?73:9))%380;
      if(rain)line(c,[x,y],[x-1,y+3],'#d2e0d02b');
      else rect(c,x,y,i%4===0?2:1,1,kind==='factory'?'#efbc875b':'#dadeb84d');
    }
  }
  function dockCrane(c){crane(c,169,120,63,'#ad9c7c');wetLight(c,499,65,67,39,'#d59b5b24');}
  return {backdrop,ground,prop,thresholds,weather,dockCrane};
};
