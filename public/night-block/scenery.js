/* Pixel scenery and objects for the connected night districts. */
'use strict';
window.NightScenery = function({point,diamonds,rect,polygon,line,solid,deck,face,noise,wetLight,tenement}) {
  // Sky, horizon, pavement, secondary stone, trim, emitted light.
  const colours = {
    dock:['#0c161e','#35494e','#36454b','#45545a','#677f82','#d4ac78'],
    coast:['#0c1828','#394c5a','#47565a','#536260','#819c9b','#d0bf96'],
    fair:['#141321','#423d50','#534d4e','#625855','#a59b8c','#d6bc91'],
    market:['#15161e','#51424a','#51494b','#5c5251','#968174','#d5b587'],
    factory:['#17151d','#594947','#48474b','#585256','#957c69','#d9b18b'],
    garden:['#0c171d','#384a45','#384c46','#465951','#7e9180','#afbea3'],
    rail:['#121925','#434754','#464953','#545864','#89949e','#cec6aa'],
    rooftop:['#111526','#49495b','#464855','#555967','#9398a7','#d1bda8'],
    canal:['#0a1721','#334b53','#3e5355','#4b6160','#739fa2','#bad5ca'],
    archive:['#181621','#49414d','#4c464d','#5b5056','#9b8c7f','#d5c8a1'],
  };
  function mast(c,x,y,h,tint) {
    line(c,[x-9,y],[x-2,y-h],'#24303a',3);line(c,[x+9,y],[x+2,y-h],'#25323b',3);
    for(let i=4;i<h-6;i+=9) {
      const wide=8*(1-i/h);
      line(c,[x-wide,y-i],[x+wide,y-i-8],tint);line(c,[x+wide,y-i],[x-wide,y-i-8],tint);
    }
  }
  function crane(c,x,y,h,tint) {
    mast(c,x,y,h,tint);
    const yy=y-h;
    polygon(c,[[x-27,yy-6],[x-12,yy-13],[x+61,yy-11],[x+62,yy-7]],'#1c2a33');
    line(c,[x-12,yy-13],[x+61,yy-11],tint,2);line(c,[x+1,yy-38],[x+51,yy-12],tint);
    line(c,[x,yy-38],[x,yy-8],'#374750',2);rect(c,x-22,yy-7,20,9,'#38474d');
    rect(c,x-18,yy-6,7,4,'#948874');rect(c,x-9,yy-6,4,4,'#53686f');
    line(c,[x+50,yy-9],[x+50,yy+18],'#25313b');rect(c,x+48,yy+17,5,3,tint);
  }
  function awning(c,x,y,z,tint) {
    for(let i=0;i<10;i++) {
      const xx=x+i*.18, color=i%2?tint:'#7a7a7b';
      const a=point(xx,y,z), b=point(xx+.18,y,z), f=point(xx+.18,y+.56,z-5), g=point(xx,y+.56,z-5);
      polygon(c,[a,b,f,g],color);polygon(c,[g,f,[f[0],f[1]+3],[g[0],g[1]+3]],i%2?'#5a4747':'#606264');
    }
    for(const xx of [x+.05,x+1.73])line(c,point(xx,y+.5,z-5),point(xx,y+.5),'#3b3a3f',2);
    solid(c,x,y,x+1.8,y+.48,8,0,['#6d6965','#493f40','#39353b']);
    for(let i=0;i<12;i++){const [sx,sy]=point(x+.12+i*.14,y+.28,10+(i%3));rect(c,sx,sy,3,3,i%3===0?'#827662':'#665558');}
  }
  function greenhouse(c,x,y) {
    const a=point(x,y,27), b=point(x+2.6,y,27), ridge=point(x,y+.55,47), end=point(x+2.6,y+.55,47);
    const front=point(x,y+1.1,27), far=point(x+2.6,y+1.1,27);
    solid(c,x,y,x+2.6,y+1.1,27,0,['#4a6469','#385055','#2e454a']);
    polygon(c,[a,b,end,ridge],'#567379');polygon(c,[ridge,end,far,front],'#4a676d');
    for(let i=0;i<=5;i++){
      const xx=x+i*.52;
      line(c,point(xx,y,27),point(xx,y+.55,47),'#758c88');line(c,point(xx,y+.55,47),point(xx,y+1.1,27),'#768988');
      line(c,point(xx,y+1.1,27),point(xx,y+1.1,1),'#657779',2);
      for(let j=0;j<3;j++){const [sx,sy]=point(xx-.07,y+1.1,4+j*4);rect(c,sx-2,sy,4,4,'#2d4442');}
    }
    line(c,ridge,end,'#87938f',2);line(c,front,far,'#758684',2);
  }
  function chimney(c,x,y,h,accent) {
    const [sx,sy]=point(x,y);rect(c,sx-6,sy-h,12,h,'#454045');rect(c,sx+3,sy-h,4,h,'#35343d');
    for(let i=0;i<h;i+=9) {rect(c,sx-6,sy-i,13,1,'#5c575a');rect(c,sx-4+(i%2)*5,sy-i-8,1,7,'#4c494e');}
    rect(c,sx-8,sy-h-1,16,4,accent);
    for(let i=0;i<23;i++){const wx=sx-i*1.8,wy=sy-h-8-i*1.8;rect(c,wx-noise(i+88)*8,wy,7+i*.6,3+noise(i+94)*5,'#706f7640');}
  }
  function stacks(c,x,y,len) {
    solid(c,x,y,x+len,y+.48,39,0,['#716d6b','#473f3f','#38353a']);
    for(let s=0;s<3;s++) {
      for(let i=.07;i<len-.1;i+=.12){
        const f=noise(i*52+s*214);
        face(c,x+i,y+.49,11+s*12,.095,7+Math.floor(3*f),'x',['#6c605a','#556269','#5c4c52','#605f67'][Math.floor(f*4)]);
      }
      face(c,x,y+.49,3+s*12,len,2,'x','#79746e');
    }
  }
  function gantry(c,x,y,col) {
    for(const xx of [x,x+3.3]) {
      solid(c,xx,y,xx+.2,y+.28,41,0,['#62686e','#434f56','#333d45']);
      line(c,point(xx,y,28),point(xx+.49,y,41),col,2);
    }
    solid(c,x-.14,y-.1,x+3.7,y+.35,45,40,['#555f65','#3c4950','#303c43']);
    for(let n=0;n<4;n++){const [sx,sy]=point(x+.22+n*.87,y+.38,38);rect(c,sx-1,sy,5,2,col);}
  }
  function dish(c,x,y,wide) {
    rect(c,x-2,y-22,4,24,'#575e68');
    polygon(c,[[x-wide,y-38],[x-wide+4,y-23],[x+3,y-14],[x+wide,y-18]],'#67727f');
    line(c,[x-wide,y-38],[x+wide,y-18],'#8c8e8f',2);
    line(c,[x,y-26],[x+3,y-42],'#6d7379',2);rect(c,x+2,y-44,4,4,'#91837e');
  }
  function aqueduct(c,x,y) {
    for(let j=0;j<5;j++){
      const xx=x+j*.75;
      solid(c,xx,y,xx+.22,y+.53,35,-15,['#5c696c','#414f56','#323f48']);
      line(c,point(xx+.1,y+.55,24),point(xx+.35,y+.55,32),'#5f6d6f',3);
    }
    solid(c,x-.07,y-.05,x+3.52,y+.57,36,30,['#65767c','#415158','#3c4a52']);
    deck(c,x-.07,y+.10,x+3.51,y+.43,37,'#5a7882');
  }
  function distantAbbey(c,x,y) {
    const col='#26323e', highlight='#55565b';
    polygon(c,[[x-35,y],[x-33,y-18],[x-23,y-20],[x-22,y-36],[x-19,y-35],[x-19,y-45],
      [x-17,y-36],[x-14,y-36],[x-12,y-23],[x-6,y-22],[x+3,y-40],[x+8,y-35],
      [x+12,y-48],[x+15,y-53],[x+16,y-46],[x+19,y-47],[x+19,y-28],[x+25,y-22],
      [x+32,y-20],[x+35,y-9],[x+43,y-8],[x+43,y]],col);
    for(let i=0;i<6;i++){
      const xx=x-27+i*10, h=i%2?8:5;
      rect(c,xx,y-h-7,2,h,i%3===0?'#817467':highlight);
    }
  }
  function atmosphere(c,d,p) {
    const seed=d.id*89;
    const sky=c.createLinearGradient(0,0,0,235);
    sky.addColorStop(0,p[0]);sky.addColorStop(.67,p[1]);sky.addColorStop(1,p[2]);
    rect(c,0,0,640,380,sky);
    const mx=30+noise(seed+37)*565,my=21+noise(seed+19)*53;
    window.NightAsh.eclipse(c,mx,my,17,p[0]);
    for(let i=0;i<75;i++){const ex=noise(seed+i+9)*640,ey=noise(seed+172+i)*100;rect(c,ex,ey,8+noise(i)*69,1,p[5]+'0d');}
    distantAbbey(c,130+(d.col*99)%390,120);
    for(let layer=0;layer<2;layer++)for(let i=0;i<44;i++){
      const x=i*16-7,w=8+noise(i+seed)*17,top=42+layer*36+noise(i*4+seed+layer*108)*57;
      rect(c,x,top,w,165-top,layer?'#26313b':p[4]+'3d');
      if(layer)for(let r=top+4;r<148;r+=7)for(let wx=x+2;wx<x+w-3;wx+=6)if(noise(wx+r)>.58)rect(c,wx,r,2,2,p[5]+'33');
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
  // The same distant headland follows the player down the four coastal paths.
  function seaHorizon(c,d,p) {
    const sky=c.createLinearGradient(0,0,0,160);
    sky.addColorStop(0,p[0]); sky.addColorStop(.70,p[1]); sky.addColorStop(1,'#687071');
    rect(c,0,0,640,380,sky);
    const fair=d.biome==='fair', phase=fair?d.col:d.row;
    const sunX=497-phase*19, sunY=45+phase*2;
    window.NightAsh.eclipse(c,sunX,sunY,22,p[0]);
    distantAbbey(c,175-phase*8,135);
    for(let i=0;i<62;i++){
      const x=noise(i+11)*640, y=noise(i+70)*110;
      rect(c,x,y,4+noise(i+31)*75,1+i%2,'#adb0b41d');
    }
    for(let i=0;i<35;i++) {
      const x=noise(i+271)*640,y=noise(i+93)*63;
      rect(c,x,y,1+i%2,1,'#b4c6c36b');
    }
    for(let layer=0;layer<2;layer++){
      const ridge=[[0,159]];
      for(let x=0;x<=648;x+=8){
        const shift=x+phase*34;
        const y=Math.round((layer?130:107)+13*Math.sin(shift*.014)+10*Math.cos(shift*.034+layer));
        ridge.push([x,y],[x+8,y]);
      }
      ridge.push([648,159]);polygon(c,ridge,layer?'#25313b':'#47515d');
    }
    const water=c.createLinearGradient(0,144,0,380);
    water.addColorStop(0,fair?'#42404b':'#40545a');
    water.addColorStop(.57,fair?'#282938':'#253943');water.addColorStop(1,'#0e1c28');
    rect(c,0,144,640,236,water);
    for(let i=0;i<440;i++) {
      const x=noise(i+27)*640,y=146+noise(i+128)*236;
      rect(c,x,y,4+noise(i+197)*15,1,p[4]+(i%4?'22':'48'));
    }
    for(let i=0;i<100;i++){
      const y=145+noise(i+15)*167,spread=6+(y-145)*.58;
      const x=sunX+(noise(i+99)-.5)*spread;
      rect(c,x,y,2+noise(i+223)*(4+spread*.21),1,'#b3abb84b');
    }
    for(let i=0;i<6;i++) {
      const x=124-i*11-phase*9,y=46+i*3+Math.sin(i)*3;
      line(c,[x-4,y-2],[x,y],'#4b5762');line(c,[x,y],[x+3,y-3],'#4b5762');
    }
  }

  function lighthouse(c,x,base,scale) {
    c.save();c.translate(x,base);c.scale(scale,scale);
    polygon(c,[[-19,0],[-18,-5],[-11,-8],[-9,-73],[8,-73],[12,-8],[23,-6],[24,0]],'#343e49');
    polygon(c,[[-11,-9],[-8,-72],[5,-72],[8,-9]],'#8e9090');
    for(const z of [-58,-30]){
      polygon(c,[[-9,z],[6,z],[7,z+11],[-10,z+11]],'#6e4a4e');
      rect(c,6,z,3,11,'#563b43');
    }
    rect(c,-2,-47,3,6,'#2f3844');rect(c,-3,-15,6,8,'#343e4a');
    rect(c,-14,-75,28,4,'#323b47');
    rect(c,-9,-88,18,13,'#8f8b78');rect(c,-6,-86,11,8,'#a0a396');
    for(const xx of [-9,-1,7])rect(c,xx,-87,2,12,'#3e4148');
    polygon(c,[[-13,-88],[-9,-92],[-3,-96],[3,-96],[12,-89],[12,-87]],'#5b3f48');
    rect(c,-1,-100,2,5,'#2e3442');
    polygon(c,[[4,-84],[122,-101],[110,-70],[4,-79]],'#a0a49331');
    rect(c,-14,-83,1,9,'#353e4b');rect(c,13,-83,1,9,'#353e4b');
    line(c,[-6,-61],[2,-55],'#2b3640',2);line(c,[2,-55],[-2,-47],'#2b3640',2);
    polygon(c,[[7,-82],[21,-75],[15,-72],[19,-60],[12,-66],[12,-72],[7,-70]],'#3c393f');
    rect(c,-14,-81,28,1,'#353e4b');c.restore();
  }

  function canvasTent(c,x,y,w,h) {
    rect(c,x-2,y-h-9,2,h,'#39353f');
    polygon(c,[[x,y-h-15],[x+13,y-h-12],[x,y-h-7]],'#968872');
    for(let i=0;i<7;i++) {
      if(i===2){line(c,[x,y-h],[x-w*.12,y-16],'#49464a');continue;}
      const edge=x-w/2+i*w/7, tint=i%2?'#979185':'#77565e';
      polygon(c,[[x,y-h],[edge+w/7,y-15],[edge,y-15]],tint);
      rect(c,edge,y-15,w/7+1,13,i%2?'#777673':'#634651');
      rect(c,edge+1,y-15,w/7-2,4,tint);
    }
    polygon(c,[[x-7,y-2],[x-1,y-21],[x+7,y-2]],'#353545');
  }

  function ferrisWheel(c,x,y,r) {
    // Empty gondolas are painted separately with level roofs, independent of their spoke angles.
    for(const offset of [-3,3]){
      line(c,[x+offset,y-1],[x+offset-13,y+r+11],'#343b4c',3);
      line(c,[x+offset,y-1],[x+offset+15,y+r+11],'#343b4c',3);
    }
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8, b=(i+1)*Math.PI/8;
      const px=x+Math.round(Math.cos(a)*r),py=y+Math.round(Math.sin(a)*r);
      const nx=x+Math.round(Math.cos(b)*r),ny=y+Math.round(Math.sin(b)*r);
      const ax=x+Math.round(Math.cos(a)*(r-4)),ay=y+Math.round(Math.sin(a)*(r-4));
      if(i===11||i===12){
        if(i===11)line(c,[px,py],[px+2,py+12],'#7a7975');
        continue;
      }
      line(c,[px,py],[nx,ny],'#464759',3);line(c,[ax,ay],[nx,ny],'#8f8676');
      if(i%2===0){
        if(i===14){line(c,[x,y],[ax,ay+6],'#69676b');continue;}
        line(c,[x,y],[px,py],'#625f6e',2);line(c,[px,py],[px,py+4],'#313647');
        rect(c,px-4,py+4,9,6,i%4===0?'#82615e':'#4f727c');
        rect(c,px-3,py+5,7,2,'#9a9486');
      }
      rect(c,px-1,py-1,3,2,'#9e998b');
    }
    rect(c,x-3,y-3,7,6,'#8c7d6e');
  }

  function tideMast(c,x,y,h) {
    rect(c,x-2,y-h,4,h,'#384551');rect(c,x-2,y-h,1,h,'#7d7f7f');
    for(let i=0;i<h;i+=9)rect(c,x+1,y-i-1,4,1,'#989b97');
    for(let i=0;i<3;i++){
      const yy=y-h+3+i*12,w=21-4*i;
      polygon(c,[[x+2,yy],[x+8,yy-2],[x+w,yy+2],[x+11,yy+6],[x+2,yy+5]],i%2?'#98907b':'#775453');
    }
  }

  function drownedArches(c,x,y,n) {
    for(let i=0;i<n;i++) {
      const xx=x+i*23, rise=18+(i%3)*3, tint='#343f46';
      // Several spans have collapsed into the surf.
      rect(c,xx,y-rise,6,rise,tint);
      rect(c,xx+1,y-rise,2,rise-1,'#596160');
      if(i===1||i===4){rect(c,xx+5,y-rise,7,3,tint);continue;}
      polygon(c,[[xx,y-rise],[xx+8,y-rise-6],[xx+18,y-rise-7],[xx+25,y-rise-3],
        [xx+24,y-rise+1],[xx+17,y-rise-2],[xx+11,y-rise-1],[xx+5,y-rise+5]],tint);
      rect(c,xx+8,y-rise-6,10,1,'#6d7470');
    }
  }
  function coastScene(c,d) {
    const lighthouseX=[490,134,69,42][d.row];
    // Snapped mooring posts and seaward chains anchor the outer edge of the causeway.
    for(const base of [24,596]) {
      const x=base+d.row*(base>300?4:-3), y=240+d.row*4;
      polygon(c,[[x-7,y],[x-5,y-36],[x-1,y-39],[x,y-47],[x+4,y-42],[x+5,y-14],[x+6,y]],'#2e3c42');
      line(c,[x-3,y-35],[x-4,y-3],'#646b67',2);rect(c,x-6,y-22,12,3,'#777368');
      line(c,[x+4,y-21],[x+17,y-10],'#334146',2);
      for(let i=0;i<6;i++)rect(c,x-7-i,y+i*2,14+i*2,1,'#b4c0b02f');
    }
    drownedArches(c,345-d.row*21,155,6);
    // Riprap at the foot of the beacon tapers into the water beyond the headland.
    for(let i=0;i<13;i++) {
      const x=lighthouseX+(i-6)*7, top=151-(6-Math.abs(i-6))*1.9-noise(i+84)*4;
      polygon(c,[[x-6,154],[x-5,top+2],[x,top],[x+5,top+2],[x+8,153]],i%2?'#45545e':'#4f5e66');
      rect(c,x-4,top+2,6,1,'#6e797b');rect(c,x-3,154+i%2,9,1,'#7b8e90');
    }
    lighthouse(c,lighthouseX,142,[.53,1.25,.70,.42][d.row]);
    if(d.id===20){
      tideMast(c,123,162,82);tideMast(c,160,150,65);
      for(let n=0;n<3;n++){const xx=104+n*30;rect(c,xx,158,3,13,'#36444c');}
      rect(c,102,156,93,3,'#6b6a6b');
    } else if(d.id===22){
      for(let n=0;n<3;n++){
        const x=81+n*49,y=187-n*16;
        streetBoat(c,x,y);
        polygon(c,[[x-13,y-58],[x-14,y-16],[x-38,y-10]],n%2?'#806567':'#919390');
        polygon(c,[[x-11,y-53],[x-9,y-15],[x+14,y-12]],'#6f878f');
      }
    } else if(d.id===23){
      for(let j=0;j<30;j++){
        const x=9+noise(j+83)*95,y=167+noise(j+55)*56;
        rect(c,x,y,9+noise(j)*16,2,'#6e7c7e');rect(c,x,y+2,9,1,'#7d8685');
      }
      for(let i=0;i<8;i++){
        const x=20+i*7,y=202-i*2,h=5+Math.sin(i*Math.PI/8)*12;
        line(c,[x,y],[x-4,y-4],'#9a9a8b',2);
        line(c,[x-4,y-4],[x-3,y-h],'#b2b2a1',2);
        line(c,[x-3,y-h],[x+2,y-h-3],'#8c958f',2);
        rect(c,x,y-1,6,2,'#7b817c');
      }
    }
  }

  function fairScene(c,d) {
    // A boardwalk threads past the same wheel on the way to its base.
    const wheelX=560-d.col*62;
    for(const base of [43,577]){
      const x=base+d.col*(base>300?3:-3),y=269;
      polygon(c,[[x-10,y],[x-11,y-36],[x-7,y-43],[x-5,y-42],[x-4,y-66],[x,y-65],
        [x+2,y-45],[x+7,y-46],[x+9,y-28],[x+6,y-26],[x+8,y-4]],'#222c36');
      line(c,[x-6,y-3],[x-8,y-33],'#48515a',2);
      rect(c,x-7,y-7,13,3,'#66615b');
      for(let i=0;i<6;i++)rect(c,x-8-i*2,y+1+i*2,15+i,1,'#76778142');
    }
    const wheelY=96-d.col*4, radius=18+d.col*5, foundation=wheelY+radius+11;
    for(const dx of [-14,12]){
      rect(c,wheelX+dx,foundation,3,166-foundation,'#4d4d5e');
      line(c,[wheelX+dx,foundation+4],[wheelX-dx,162],'#5d5a69',2);
    }
    rect(c,wheelX-23,foundation,46,4,'#595362');rect(c,wheelX-23,foundation,46,1,'#8a807c');
    ferrisWheel(c,wheelX,wheelY,radius);
    for(let i=0;i<9;i++){
      const x=i*78-6,y=164+Math.sin(i*.6)*4;
      rect(c,x,y,6,25,'#403e4f');rect(c,x+2,y,2,23,'#605b6a');
      rect(c,x,y,78,4,'#56505d');rect(c,x,y,78,1,'#827677');
      for(let j=0;j<3;j++)rect(c,x+j*26,y-6,2,6,'#505162');
      rect(c,x,y-6,78,1,'#615c6d');
      line(c,[x+5,y+14],[x+20,y+3],'#535162',2);
    }
    for(let j=0;j<7;j++) {
      const x=14+j*91, y=152+(j%3)*2;
      if(j===2||j===5){drownedArches(c,x,y,2);continue;}
      const wall=j%2?'#685b67':'#5a5d6c';
      rect(c,x,y-14,28,16,wall);
      polygon(c,[[x-3,y-14],[x+4,y-22],[x+21,y-22],[x+30,y-14]],'#575162');
      rect(c,x-3,y-14,33,2,'#706872');rect(c,x+4,y-10,10,6,'#958c81');
      rect(c,x+8,y-10,1,6,wall);rect(c,x+19,y-8,5,10,'#464758');
    }
    if(d.id===24){
      canvasTent(c,113,163,104,47);rect(c,86,136,54,21,'#5a4854');
      rect(c,91,139,27,12,'#353749');rect(c,94,139,21,2,'#978d78');
      for(let i=0;i<4;i++)rect(c,124+i*4,140,2,9,'#949080');
    } else if(d.id===25){
      for(let i=0;i<3;i++)canvasTent(c,58+i*52,170-i*8,44,29+i*7);
    } else if(d.id===26){
      const x=130,y=144;
      polygon(c,[[x-53,y-38],[x-16,y-48],[x,y-64],[x+16,y-48],[x+52,y-38]],'#7a5d61');
      for(let i=0;i<6;i++)polygon(c,[[x,y-61],[x-48+i*17,y-38],[x-40+i*17,y-38]],'#958d80');
      rect(c,x-53,y-38,106,5,'#908679');
      for(let i=0;i<5;i++){
        const xx=x-42+i*21, yy=y-8-(i%2)*4;
        rect(c,xx,y-33,2,30,'#8c8479');rect(c,xx-5,yy-3,11,4,'#897d81');
        rect(c,xx+3,yy-7,4,6,'#948f8c');rect(c,xx-4,yy+1,2,4,'#84787b');
      }
      rect(c,x-50,y-1,102,5,'#654b58');
    } else if(d.id===27){
      rect(c,72,55,92,66,'#373848');rect(c,76,59,84,56,'#8f8d8a');
      polygon(c,[[77,107],[107,76],[132,109]],'#566672');polygon(c,[[106,110],[139,81],[159,110]],'#666b74');
      rect(c,84,121,5,27,'#3f3f4e');rect(c,149,121,5,27,'#3f3f4e');
      for(let i=0;i<5;i++)rect(c,81+i*17,117,5,2,'#988d7d');
    } else if(d.id===28){
      for(let i=0;i<6;i++){
        const x=66+i*21,y=79+Math.sin(i*.5)*8;
        line(c,[x,y-13],[x,y],'#464755');
        polygon(c,[[x-8,y+4],[x-2,y],[x+6,y+2],[x+9,y],[x+9,y+7],[x+5,y+5],[x-3,y+8]],i%2?'#8c7c6e':'#778589');
        rect(c,x-4,y+3,2,2,'#3f4150');
      }
    } else {
      canvasTent(c,108,160,67,35);canvasTent(c,470,158,86,44);
    }
    for(let i=0;i<39;i++){
      const x=i*17,y=23+Math.round(13*Math.abs(Math.sin(i*Math.PI/12)));
      const next=23+Math.round(13*Math.abs(Math.sin((i+1)*Math.PI/12)));
      line(c,[x,y],[x+17,next],'#3e4051');
      if(i===9||i===10||i===27){line(c,[x,y],[x-1,y+11],'#4c4c56');continue;}
      if(i%6===0){rect(c,x,y+1,1,3,'#413e4e');rect(c,x-1,y+4,4,4,i%4?'#9c907a':'#947f83');}
    }
  }
  function crackedBell(c,x,y,r) {
    // The lip is split into two pieces, leaving daylight inside the casting.
    c.save();c.translate(x,y);c.scale(r/25,r/25);
    rect(c,-3,-30,6,7,'#8b8170');
    polygon(c,[[-19,7],[-15,2],[-11,-14],[-8,-21],[-3,-24],[4,-24],[11,-20],[15,-12],
      [17,0],[24,8],[24,12],[5,14],[10,4],[5,-1],[7,-7],[2,-13],[4,-4],[0,1],[4,6],[-1,15],[-22,13],[-24,9]],'#6d6253');
    polygon(c,[[-23,9],[-14,5],[-10,-14],[-6,-21],[-2,-22],[-5,-11],[-7,2],[-12,8]],'#aca184');
    polygon(c,[[10,-18],[15,-11],[17,0],[22,6],[16,6],[12,1]],'#443f3d');
    line(c,[-20,10],[-3,12],'#d0bb8d',2);line(c,[8,11],[22,9],'#a48d69',2);
    line(c,[-11,-7],[-2,-6],'#a39578');line(c,[9,-6],[13,-7],'#8b7b63');
    rect(c,-1,13,4,6,'#36393a');rect(c,-3,18,8,4,'#83725c');c.restore();
  }
  function bellFoundry(c) {
    tenement(c,-3.1,3.7,1.7,1.9,47,34);
    tenement(c,7.1,-3.6,1.9,2.4,54,91);
    chimney(c,7.6,-2.2,69,'#877262');
    const x=380, y=124;
    for(const side of [-1,1]){
      const xx=x+side*81;
      polygon(c,[[xx-18,y],[xx-14,y-49],[xx-9,y-68],[xx-4,y-66],[xx-2,y-85],[xx+1,y-87],
        [xx+5,y-75],[xx+12,y-69],[xx+16,y-39],[xx+19,y]],'#363b40');
      rect(c,xx-7,y-60,4,43,'#222c32');rect(c,xx+2,y-61,3,13,'#555755');
      line(c,[xx,y-71],[x+side*46,y-65],'#625f5a',2);
      for(let j=0;j<8;j++)rect(c,xx-13,y-j*7,21-j,1,'#494c4c');
    }
    // A broken bell-cote frames the kiln. The forecourt below has room to dodge.
    polygon(c,[[x-65,y],[x-65,y-74],[x-51,y-76],[x-49,y-93],[x-40,y-98],[x-33,y-94],
      [x-27,y-103],[x-22,y-104],[x-22,y-88],[x-8,y-86],[x-1,y-97],[x+1,y-111],
      [x+6,y-110],[x+8,y-99],[x+21,y-101],[x+24,y-84],[x+37,y-82],[x+42,y-89],
      [x+51,y-86],[x+54,y-81],[x+61,y-83],[x+61,y]],'#293039');
    for(let row=0;row<13;row++)for(let j=0;j<11;j++){
      const xx=x-61+j*11+(row%2)*4, yy=y-3-row*6;
      rect(c,xx,yy,7+(j%3),1,noise(row*72+j)>.8?'#505252':'#373e42');
    }
    polygon(c,[[x-29,y],[x-29,y-57],[x-23,y-71],[x-13,y-80],[x,y-87],[x+15,y-79],
      [x+25,y-68],[x+29,y-56],[x+29,y]],'#151d25');
    for(let i=0;i<5;i++){
      const xx=x-37+i*7,yy=y-58-i*6;
      rect(c,xx,yy,6,6,'#71716a');rect(c,x+32-i*7,yy,6,6,'#595b58');
    }
    for(const offset of [-39,31]){
      rect(c,x+offset,y-60,9,60,'#4a5051');rect(c,x+offset+1,y-60,2,59,'#69706c');
      for(let j=0;j<8;j++)rect(c,x+offset,y-j*8,9,1,'#33393c');
    }
    rect(c,x-29,y-68,56,4,'#5e5048');rect(c,x-27,y-68,52,1,'#86765f');
    for(const off of [-9,6])for(let j=0;j<3;j++)rect(c,x+off+(j%2),y-64+j*4,2,4,'#887964');
    crackedBell(c,x,y-30,23);
    const bank=point(-1.9,5.3);
    crackedBell(c,bank[0],bank[1]-11,15);
    for(let i=0;i<3;i++){
      const [sx,sy]=point(1.4+i*.9,-1.2);
      rect(c,sx-5,sy-23,10,22,'#343941');
      polygon(c,[[sx-5,sy-23],[sx-1,sy-32],[sx+3,sy-28],[sx+5,sy-23]],'#545752');
      rect(c,sx-2,sy-17,3,8,'#c09164');
    }
  }
  function backdrop(c,d) {
    const p=colours[d.biome]||colours.dock;
    if (d.biome==='coast'||d.biome==='fair') {
      seaHorizon(c,d,p);
      if(d.biome==='coast') coastScene(c,d); else fairScene(c,d);
      return;
    }
    atmosphere(c,d,p);
    if(d.id===8){bellFoundry(c);return;}
    const shift=(d.id%3)*.18;
    tenement(c,-3.7,3.8-shift,2.1,2.1,39+9*(d.id%3),d.id*81);
    tenement(c,5.9,-3.9,2.3,2.3,52+7*(d.id%4),d.id*17,true);
    if(d.biome==='market'){
      for(let i=0;i<3;i++)awning(c,1.7+i*2,-1.5,24,[p[4],'#465a63','#705e53'][i]);
      for(let i=0;i<8;i++){const x=20+i*29,y=44+Math.sin(i*.5)*10;line(c,[x,y-7],[x,y],'#262a31');rect(c,x-4,y,8,8,'#7d5753');rect(c,x-2,y+1,4,6,'#937d70');rect(c,x,y+9,1,3,'#72655e');}
    } else if(d.biome==='garden'){
      greenhouse(c,4.5+shift,-1.72);greenhouse(c,-2.8,4.8);
      for(let i=0;i<11;i++){const x=i*15+4,y=78+noise(i+65)*114;tree(c,x,y,.9+noise(i)*.28,p[4]);}
    } else if(d.biome==='factory'){
      for(let i=0;i<4;i++)chimney(c,3.1+i*1.24,-1.7,34+noise(d.id+i)*76,p[4]);
      crane(c,119,157,79,'#7e726c');gantry(c,6,-1.3,p[5]);
    } else if(d.biome==='rail'){
      gantry(c,3.18,-1.3,p[5]);gantry(c,6.9,-1.3,p[5]);
      for(let i=0;i<4;i++){
        const xx=-2.5,yy=1.6+i*1.25;
        solid(c,xx,yy,xx+.78,yy+1.18,17,2,['#5b656a','#435059','#303d48']);
        for(let j=0;j<4;j++)face(c,xx+.79,yy+.09+j*.29,14,.19,5,'y','#8b8170');
      }
    } else if(d.biome==='rooftop'){
      const [x,y]=point(6.9,-2.7,60);dish(c,x,y,19);mast(c,125,123,96,p[4]);dish(c,114,108,15);
      line(c,[99,47],[211,33],'#363b4b');line(c,[211,33],[330,49],'#363b4b');
    } else if(d.biome==='archive'){
      for(let i=0;i<3;i++)stacks(c,.4+i*2.85,-1.31,2.42);
      for(let i=0;i<4;i++){const [sx,sy]=point(-1,3+i);rect(c,sx-3,sy-34,6,30,'#626061');rect(c,sx-5,sy-36,10,3,'#757476');}
    } else if(d.biome==='canal'){
      aqueduct(c,1.5,-1.25);aqueduct(c,5.7,-1.25);crane(c,112,159,47,'#617d83');
    } else {crane(c,117,152,77,p[4]);crane(c,519,122,81,p[4]);}
    districtLandmark(c,d.id,p);
  }
  function clockTower(c,sx,sy,tint) {
    polygon(c,[[sx-15,sy],[sx-14,sy-80],[sx+9,sy-80],[sx+10,sy]],'#3f434a');
    polygon(c,[[sx+9,sy],[sx+9,sy-80],[sx+19,sy-84],[sx+19,sy-5]],'#30343e');
    polygon(c,[[sx-19,sy-80],[sx-4,sy-102],[sx+2,sy-102],[sx+16,sy-81]],'#3a454f');
    for(let yy=sy-5;yy>sy-63;yy-=8)rect(c,sx-12,yy,19,1,'#626060');
    const x=sx-3,y=sy-69;
    polygon(c,[[x-8,y-4],[x-4,y-8],[x+4,y-8],[x+8,y-4],[x+8,y+4],[x+4,y+8],[x-4,y+8],[x-8,y+4]],tint);
    line(c,[x,y],[x-1,y-5],'#2f363d',2);line(c,[x,y],[x+4,y+1],'#2f363d',2);
    rect(c,sx-1,sy-108,2,6,'#898377');
  }
  function waterwheel(c,x,y) {
    c.save();c.translate(x,y);c.scale(.76,1);
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6,n=angle+Math.PI/6;
      const a=[19*Math.cos(angle),19*Math.sin(angle)],b=[19*Math.cos(n),19*Math.sin(n)];
      line(c,[0,0],a,'#534b47',2);line(c,a,b,'#7a7068',3);
      rect(c,a[0]-2,a[1]-2,5,5,'#7f7b74');
    }
    rect(c,-3,-3,6,6,'#414a52');c.restore();
  }
  function streetBoat(c,x,y) {
    polygon(c,[[x-45,y-5],[x-16,y-13],[x+45,y+8],[x+31,y+15],[x+10,y+17]],'#1c2935');
    polygon(c,[[x-44,y-7],[x-17,y-15],[x+43,y+6],[x+31,y+10],[x+13,y+11]],'#64605f');
    polygon(c,[[x-29,y-7],[x-14,y-10],[x-2,y-6],[x-9,y-2]],'#394b55');
    for(let i=0;i<3;i++){rect(c,x+3+i*7,y-4+i*2,6,6,'#534b49');rect(c,x+4+i*7,y-4+i*2,5,2,'#726961');}
    rect(c,x-12,y-36,2,27,'#44505a');line(c,[x-11,y-34],[x-32,y-6],'#505d65');
  }
  function balloon(c,x,y,p) {
    const shape=[[x-12,y-6],[x-8,y-14],[x,y-17],[x+8,y-14],[x+12,y-7],[x+11,y+2],[x+4,y+9],[x-3,y+10],[x-11,y+3]];
    polygon(c,shape,p[5]);polygon(c,[[x-1,y-16],[x+3,y-14],[x+5,y-4],[x+3,y+9],[x,y+10],[x+1,y-3]],p[4]);
    line(c,[x-5,y+8],[x-2,y+15],p[4]);line(c,[x+5,y+8],[x+2,y+15],p[4]);rect(c,x-3,y+15,6,4,'#4b4d56');
    line(c,[x,y+19],[x-29,y+81],p[4]);
  }
  function districtLandmark(c,id,p) {
    switch(id){
      case 1: // A terrace of saplings rises above the nursery.
        gantry(c,-2,4,p[5]);
        for(let j=0;j<6;j++){const [x,y]=point(-1.9+j*.50,4,44);tree(c,x,y,.60,'#596860');}
        break;
      case 2:
        tenement(c,2,-2.6,1.25,1.65,97,73,true);stacks(c,2,-.94,1.25);break;
      case 3:
        mast(c,405,98,96,'#787375');for(let k=0;k<3;k++)rect(c,392+k*2,11+k*12,27-k*4,2,p[5]);break;
      case 4:greenhouse(c,1.1,-1.8);break;
      case 5:
        for(let k=0;k<5;k++){const x=50+k*30;line(c,[x,53],[x+31,48],'#5f6778');rect(c,x+6,52,8,12,['#6b636e','#8c8e8b','#5c6c78'][k%3]);}
        dish(c,478,57,14);break;
      case 6:streetBoat(c,82,230);streetBoat(c,554,246);break;
      case 7:
        for(let k=0;k<3;k++)awning(c,-2.9,4.3+k*1.35,22+k*2,['#705558','#4e6367','#776d64'][k]);break;
      case 9:waterwheel(c,420,91);waterwheel(c,445,104);break;
      case 10:crane(c,395,96,60,'#7e726c');crane(c,557,134,89,'#7e726c');break;
      case 11:
        for(let i=0;i<5;i++){const [x,y]=point(1.9+i*1.2,-.65,30);rect(c,x-3,y-17,6,42,'#57585a');rect(c,x-5,y-17,10,4,'#777570');}
        break;
      case 12:
        for(let i=0;i<4;i++)awning(c,1.6+i*1.8,-1.4,36,'#5a6971');break;
      case 13:aqueduct(c,-2.1,5.6);break;
      case 14:greenhouse(c,2.6,-.99);greenhouse(c,5.24,-.99);break;
      case 15:
        mast(c,472,118,62,p[4]);rect(c,462,52,16,10,'#29303a');rect(c,464,54,4,4,'#775d5a');rect(c,471,54,4,4,'#5d686b');break;
      case 16:
        for(let i=0;i<9;i++){const x=230+i*18,y=17+noise(i+29)*32;polygon(c,[[x,y],[x+9,y-3],[x+14,y+8],[x+4,y+12]],i%2?'#7f7f80':'#606269');}
        break;
      case 17:clockTower(c,378,139,p[5]);break;
      case 18:balloon(c,380,44,p);balloon(c,220,21,p);break;
      case 19:
        for(let i=0;i<21;i++){const x=39+noise(i+7)*82,y=200+noise(i+17)*43;rect(c,x,y,10,2,'#495f61');rect(c,x+3,y-2,4,3,'#7f7c81');}
        break;
    }
  }
  function boardwalk(c,d,p) {
    const right=d.width-.5, bottom=d.height-.5;
    solid(c,-.5,-.5,right,bottom,0,-9,[p[2],'#665d61','#535662']);
    for(let x=0;x<d.width;x++){
      for(let y=0;y<d.height;y++){
        const seed=x*13+y*113+d.id;
        if(d.biome==='fair') {
          // Short planks run along the pier, with joints staggered by row.
          for(let j=0;j<4;j++){
            const yy=y-.49+j*.25;
            deck(c,x-.49,yy,x+.49,yy+.224,0,noise(seed+j)>.57?p[3]:p[2]);
            for(const xx of [x-.42,x+.40]){
              const [sx,sy]=point(xx,yy+.1);rect(c,sx,sy,1,1,'#655d67');
            }
          }
        } else {
          const sandy=noise(seed*.9);
          deck(c,x-.49,y-.49,x+.49,y+.49,0,sandy>.72?'#576466':sandy>.40?'#45565b':'#4c5b60');
          for(let j=0;j<9;j++){
            const [sx,sy]=point(x+noise(seed+j*3)-.5,y+noise(seed+j*7)-.5);
            rect(c,sx,sy,2,1,j%3?'#394a50':'#737d77');
          }
        }
      }
    }
    for(let x=-.25;x<right;x+=.77){
      const [sx,sy]=point(x,bottom,-8);
      rect(c,sx-2,sy,5,9,'#474f58');rect(c,sx-1,sy,1,7,'#83867e');
    }
    // Follow the inlaid stripe from one end of the promenade to the next.
    const horizontal=d.biome==='fair';
    for(const edge of [-.41,.41]){
      if(horizontal)deck(c,-.49,3+edge,right,3+edge+.055,0,'#9d8a73');
      else deck(c,2+edge,-.49,2+edge+.055,bottom,0,'#919789');
    }
    for(let n=0;n<(horizontal?d.width:d.height);n++){
      const [x,y]=horizontal?point(n,3):point(2,n);
      rect(c,x-2,y,5,1,horizontal?'#aaa08b':'#929e96');
    }
  }

  function foundryRing(c) {
    for(const r of [1.85,2.00]){
      for(let i=0;i<32;i++){
        if(i===9||i===19||i===24)continue;
        const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
        line(c,point(4.9+Math.cos(a)*r,2.6+Math.sin(a)*r),
          point(4.9+Math.cos(b)*r,2.6+Math.sin(b)*r),r<2?'#66645f':'#8a7965');
      }
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,x=4.9+Math.cos(a)*2.12,y=2.6+Math.sin(a)*2.12;
      polygon(c,diamonds(x,y,.08),'#a29a84');
    }
  }
  function ground(c,d) {
    const p=colours[d.biome]||colours.dock;
    if(d.biome==='coast'||d.biome==='fair'){boardwalk(c,d,p);return;}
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
    if(d.biome==='rail'||(d.biome==='factory'&&d.id!==8)){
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
    if(d.id===8)foundryRing(c);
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
    if(kind==='bollard'){
      solid(c,x-.18,y-.15,x+.18,y+.15,5,0,['#656a6d','#424b53','#36414b']);
      rect(c,sx-4,sy-11,9,8,'#32414d');rect(c,sx-3,sy-10,3,6,'#526371');
      rect(c,sx-6,sy-13,12,4,'#33414d');rect(c,sx-4,sy-14,8,2,'#717b7e');
      rect(c,sx-5,sy-6,12,2,'#787167');
    }
    if(kind==='grass'){
      for(let j=0;j<12;j++){
        const bias=noise(x*31+y*6+j),xx=sx+Math.round((bias-.5)*17);
        const top=sy-4-Math.round(noise(j+x)*9), lean=Math.round((bias-.5)*9);
        line(c,[xx,sy-(j%3)],[xx+lean,top],j%3===0?'#777f74':'#44585b',2);
        if(j%4===0)rect(c,xx+lean-1,top-2,3,3,'#828176');
      }
    }
    if(kind==='parasol'){
      const top=sy-15;
      rect(c,sx-1,top+2,2,14,'#403f4f');rect(c,sx-4,sy-1,8,2,'#4c4b59');
      const tints=(x+y)%2?['#83666d','#97928b']:['#59717b','#88908e'];
      for(let i=0;i<6;i++){
        const left=sx-14+i*4.66;
        if(i===(x+y)%6){line(c,[sx,top-7],[left,top+3],'#514d4e');continue;}
        polygon(c,[[sx,top-7],[left+4.66,top+1],[left,top+1]],tints[i%2]);
        rect(c,left,top+1,4.66,2,tints[i%2]);
      }
      if((x+y)%3===0)polygon(c,[[sx+6,top+1],[sx+11,top+1],[sx+9,top+7]],'#6e6465');
      rect(c,sx-1,top-8,2,2,'#969388');
    }
    if(kind==='kiosk'){
      solid(c,x-.26,y-.22,x+.24,y+.24,14,0,['#69656c','#6a585e','#514856']);
      face(c,x-.20,y+.245,12,.37,7,'x','#373849');
      face(c,x-.19,y+.25,11,.32,2,'x','#958c7e');
      solid(c,x-.29,y-.27,x+.29,y+.29,16,14,['#92877f','#5b4e5b','#544e5b']);
      for(let j=0;j<3;j++)deck(c,x-.26+j*.18,y-.26,x-.18+j*.18,y+.26,17,'#725a63');
      if((x+y)%2)deck(c,x-.05,y-.12,x+.10,y+.14,18,'#433f4a');
      else line(c,point(x-.21,y+.25,5),point(x+.12,y+.25,12),'#8a796c',2);
    }
    if(kind==='tree'){tree(c,sx,sy,.91,biome==='archive'?'#616260':'#4d6160');}
    if(kind==='crate'){
      solid(c,x-.26,y-.23,x+.25,y+.23,14,0,['#64615d','#514c4a','#434246']);
      for(const xx of [x-.23,x+.16])face(c,xx,y+.235,14,.07,14,'x','#787670');
      line(c,point(x-.18,y+.238,2),point(x+.15,y+.238,12),'#726f68',2);
      deck(c,x-.26,y-.13,x+.25,y-.08,15,'#47484a');
    }
    if(kind==='vent'){
      solid(c,x-.28,y-.26,x+.28,y+.26,11,0,['#5b666f','#404f59','#33404b']);
      for(let n=-.20;n<.24;n+=.08)deck(c,x+n,y-.18,x+n+.045,y+.18,12,'#273641');
      face(c,x-.18,y+.27,9,.26,3,'x','#726b62');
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
  const gates={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
  function thresholds(c,d) {
    for(const dir of Object.keys(d.exits)){
      if(d.exits[dir]==null)continue;
      const {x,y}=window.NightWorld.portalFor(d.id,dir);
      const [a,b]=gates[dir],p=colours[d.biome]||colours.dock;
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
    if(kind==='coast'||kind==='fair') {
      for(let i=0;i<22;i++){
        const x=(noise(i+seed)*58+t*(i%3+2))%58+(i%2?579:0), y=192+noise(seed+i+19)*133;
        rect(c,x,y,5+i%6,1,'#9bb2ac49');
      }
      return;
    }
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
