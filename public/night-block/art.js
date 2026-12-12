/* Original night district, drawn on a 640 x 380 pixel stage. */
(() => {
  'use strict';
  const W = 640, H = 380;
  const originalView = {ox:285, oy:111, dx:30, dy:14};
  const estuaryView = {ox:267, oy:105, dx:23, dy:10.5};
  const viewFor = district => district?.width > 9 ? estuaryView : originalView;
  const canvasDistrict = new WeakMap();
  let projection = originalView;
  function projected(view,x,y,z=0) {
    return [Math.round(view.ox+(x-y)*view.dx), Math.round(view.oy+(x+y)*view.dy-z)];
  }
  const project = (district,x,y,z=0) => projected(viewFor(district),x,y,z);
  const sceneCache = new WeakMap();
  const bridgeMotion = new WeakMap();
  const point = (x,y,z=0) => projected(projection,x,y,z);
  const diamonds = (x, y, r, z = 0) => [point(x-r,y-r,z),point(x+r,y-r,z),point(x+r,y+r,z),point(x-r,y+r,z)];

  function noise(i) {
    const n = Math.sin(i * 73.157 + 17.81) * 43758.5453;
    return n - Math.floor(n);
  }
  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function polygon(c, vertices, color) {
    c.fillStyle = color;
    c.beginPath();
    vertices.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath(); c.fill();
  }
  function line(c, a, b, color, width = 1) {
    c.beginPath(); c.strokeStyle = color; c.lineWidth = width;
    c.moveTo(...a); c.lineTo(...b); c.stroke();
  }
  function deck(c, x0, y0, x1, y1, z, color) {
    polygon(c,[point(x0,y0,z),point(x1,y0,z),point(x1,y1,z),point(x0,y1,z)],color);
  }
  function solid(c, x0,y0,x1,y1, top, bottom, colors) {
    const a=point(x0,y1,top), b=point(x1,y1,top), d=point(x1,y0,top);
    polygon(c,[a,b,point(x1,y1,bottom),point(x0,y1,bottom)], colors[1]);
    polygon(c,[b,d,point(x1,y0,bottom),point(x1,y1,bottom)], colors[2]);
    deck(c,x0,y0,x1,y1,top,colors[0]);
  }
  function face(c, x,y,z,w,h, axis, color) {
    const a=point(x,y,z), b=axis==='x'?point(x+w,y,z):point(x,y+w,z);
    polygon(c,[a,b,[b[0],b[1]+h],[a[0],a[1]+h]],color);
  }
  function tenement(c, x,y,w,d,h, seed, amber = false) {
    const roof=amber?'#92675d':'#526474', left=amber?'#73514d':'#394e60', right=amber?'#523e44':'#293e51';
    solid(c,x,y,x+w,y+d,h,-12,[roof,left,right]);
    const fronts=[
      {axis:'x',length:w,at:n=>[x+n,y+d]},
      {axis:'y',length:d,at:n=>[x+w,y+n]}
    ];
    for(const side of fronts) {
      for(let z=9;z<h-4;z+=13) {
        const [ex,ey]=side.at(0);
        face(c,ex,ey,z+3,side.length,1,side.axis,amber?'#5e5147':'#435155');
        for(let k=0,n=.11;n<side.length-.21;k++,n+=.38){
          const [wx,wy]=side.at(n), r=noise(seed+k*19+z*23+(side.axis==='y'?304:0));
          face(c,wx,wy,z,.24,7,side.axis,'#182629');
          const [ix,iy]=side.at(n+.03);
          face(c,ix,iy,z-1,.17,4,side.axis,r>.81?'#ffce90':r>.55?(amber?'#c09577':'#81aca7'):'#415263');
          if(r>.66) {
            const [mx,my]=side.at(n+.105);
            face(c,mx,my,z-1,.027,5,side.axis,'#2a363b');
          }
        }
      }
    }
    solid(c,x-.04,y-.04,x+w+.04,y+d+.04,h+2,h-1,[roof,'#566366','#3a474b']);
    // Seams, vents and individual rooftop fittings make the warehouses readable in silhouette.
    for(let n=.26;n<w-.1;n+=.45)deck(c,x+n,y+.06,x+n+.02,y+d-.07,h+2,amber?'#ae7867':'#667a82');
    if(seed%3===0){
      const [tx,ty]=point(x+w*.66,y+d*.43,h+2);
      for(const a of [-7,6])rect(c,tx+a,ty-8,2,8,'#374652');
      polygon(c,[[tx-10,ty-21],[tx-6,ty-25],[tx+6,ty-25],[tx+10,ty-21],[tx+9,ty-9],[tx+5,ty-7],[tx-6,ty-7],[tx-10,ty-9]],'#846b60');
      rect(c,tx-6,ty-21,3,13,'#ac8870');rect(c,tx+5,ty-21,3,13,'#695b5a');
      rect(c,tx-10,ty-19,20,1,'#54535b');rect(c,tx-10,ty-11,20,1,'#585761');
      rect(c,tx-6,ty-25,12,1,'#c29b82');rect(c,tx-3,ty-28,4,3,'#64616a');
    }else if(seed%3===1) {
      for(let i=0;i<2;i++){
        const nx=x+w*.59+i*.28,ny=y+d*.5;
        solid(c,nx,ny,nx+.24,ny+.28,h+12+i*5,h+2,['#8f9390','#5f676b','#485660']);
        solid(c,nx-.035,ny-.035,nx+.275,ny+.315,h+13+i*5,h+11+i*5,['#889298','#9b9d93','#65747c']);
        deck(c,nx+.035,ny+.035,nx+.20,ny+.22,h+13+i*5,'#37434e');
      }
    }
    const drainA=point(x+w*.91,y+d+.02,h-1),drainB=point(x+w*.91,y+d+.02,-7);
    line(c,drainA,drainB,amber?'#a17765':'#70848a',2);
    for(let sy=drainA[1]+7;sy<drainB[1];sy+=17)rect(c,drainA[0]-2,sy,4,2,'#41464c');
    for(let z=18;z<h-8;z+=22){
      if(seed%2===0){
        // A landing and fire-escape flight project from the front wall.
        const xa=x+.11,xb=x+.65,yy=y+d+.18;
        deck(c,xa,y+d+.02,xb,yy,z,amber?'#453d40':'#304352');
        line(c,point(xa,yy,z+4),point(xb,yy,z+4),'#8d9290');
        for(const n of [xa,xa+.27,xb])line(c,point(n,yy,z),point(n,yy,z+4),'#626f73');
        const stairA=point(xb,yy,z),stairB=point(x+.15,yy,z-12);
        line(c,stairA,stairB,'#56646a',2);
        for(let i=0;i<5;i++){const f=i/5;rect(c,stairA[0]+(stairB[0]-stairA[0])*f,stairA[1]+(stairB[1]-stairA[1])*f,4,1,'#9b9e93');}
      }else{
        const [xx,yy]=point(x+w,y+d*.35,z);
        rect(c,xx,yy,8,5,'#2e424e');rect(c,xx,yy,8,1,'#84908b');
        for(let i=0;i<5;i+=2)rect(c,xx+i+1,yy+2,1,2,'#61727a');
      }
    }
    if(h>34) {
      solid(c,x+.2,y+.2,x+w*.56,y+d*.60,h+6,h+2,[amber?'#83625b':'#5a6d77',amber?'#695050':'#455968','#34444e']);
      const a=point(x+.45,y+.42,h+6), b=point(x+.45,y+.42,h+14);
      line(c,a,b,'#82918a'); line(c,[b[0]-3,b[1]+3],[b[0]+3,b[1]+3],'#7b8781');
    }
  }

  function pavement(c) {
    for(const [start,end] of [[-.5,3.5],[4.5,8.5]]){
      solid(c,start,-.5,end,6.5,0,-44,['#3a494c','#24343a','#202d35']);
      for(let x=start+.15;x<end;x+=.48) {
        face(c,x,6.5,-3,.28,24,'x','#2d3c41');face(c,x,6.5,-24,.21,7,'x','#192a32');
        face(c,x,6.5,-3,.025,27,'x','#637172');
      }
      for(let y=-.4;y<6.5;y+=.48){
        face(c,end,y,-2,.33,24,'y','#2e3c41');face(c,end,y,-10,.19,5,'y','#172930');
      }
      deck(c,start,-.5,end,6.5,0,'#38474a');
    }
    const stones=['#515560','#474d59','#444c57','#4a505c','#53585f','#48505d'];
    for(let x=0;x<=8;x++)for(let y=0;y<=6;y++){
      if(x===4)continue;
      const n=x*17+y*71;
      deck(c,x-.49,y-.49,x+.49,y+.49,0,stones[Math.floor(noise(n+24)*stones.length)]);
      deck(c,x-.48,y+.25,x+.47,y+.27,0,'#39484c');
      for(let k=0;k<8;k++) {
        const px=x+noise(n+k*7)-.5, py=y+noise(n+k*19+321)-.5;
        const [sx,sy]=point(px,py);
        rect(c,sx,sy,1+noise(k*11+n)*5,1, k%4===0?'#8c9a8e49':'#22343a55');
      }
    }
    // Berthing ladders and rubber fenders hang below the edge of the quay.
    for(const xx of [1.4,7.8]){
      const [px,py]=point(xx,6.51);
      for(const bx of [-3,3]){rect(c,px+bx,py,1,31,'#aba08a');rect(c,px+bx+1,py,1,31,'#576364');}
      for(let j=3;j<31;j+=5)rect(c,px-3,py+j,7,1,'#a19681');
    }
    for(const xx of [.24,2.75,5.15,6.65]){
      const [px,py]=point(xx,6.51);
      rect(c,px,py+1,1,4,'#9b9585');
      rect(c,px-3,py+5,7,10,'#1b303d');rect(c,px-2,py+4,5,2,'#424f54');
      rect(c,px-1,py+8,3,3,'#5e6967');rect(c,px-2,py+14,5,2,'#25363e');
    }
    // Markings are painted onto the quay, with the same projection as its tiles.
    const [markX,markY]=point(.26,1.5);
    c.save();c.translate(markX,markY);c.transform(1,.46,-.77,.38,0,0);
    const berth=['11100111','10100001','10100010','10100100','11100100'];
    berth.forEach((row,j)=>[...row].forEach((bit,i)=>{if(bit==='1')rect(c,i*2,j*3,2,3,'#d3c095a8');}));
    c.restore();
    // Painted lines, tram rail and dock hazard marks follow the perspective of the quay.
    for(let x=-.25;x<=8.25;x+=.59){
      if(x>3.1&&x<4.5)continue;
      deck(c,x,3.62,Math.min(x+.27,x<4?3.48:8.46),3.66,0,'#938c7a');
    }
    for(const yy of [5.73,6.09]) {
      deck(c,4.52,yy,8.48,yy+.1,0,'#1d3038');
      deck(c,4.52,yy,8.48,yy+.026,1,'#9caaa3');
    }
    for(const xx of [3.39,4.49])for(let y=-.48;y<6.49;y+=.34){
      deck(c,xx,y,xx+.095,y+.19,0,'#a39881');
    }
    for(const [x,y] of [[1.1,1.4],[3,4.4],[5.4,2.5],[7.9,4.25]]) {
      deck(c,x-.19,y-.18,x+.19,y+.18,0,'#22343a');
      for(let k=-.13;k<.18;k+=.08) deck(c,x+k,y-.14,x+k+.02,y+.14,0,'#657370');
    }
    for(const [x,y,color] of [[-.2,3.8,'#86c7ad33'],[.1,5.7,'#b78e533d'],[6.7,.2,'#efb57247'],[8.1,1.7,'#b58b673a']]){
      const [sx,sy]=point(x,y);
      for(let i=0;i<41;i++){
        const yy=noise(i+143)*31,xx=(noise(i+43)-.5)*(7+yy*.7);
        rect(c,sx+xx-yy*.8,sy+yy,2+noise(i+99)*7,1,color);
      }
    }
    for(const [x,y] of [[-.45,.3],[-.45,4.95],[8.39,.45]]){
      const [sx,sy]=point(x,y);
      rect(c,sx-3,sy-4,6,5,'#202d32');rect(c,sx,sy-30,2,27,'#202b31');
      rect(c,sx-1,sy-30,8,2,'#768686');rect(c,sx+4,sy-28,4,3,'#f1d99e');
      polygon(c,[[sx+5,sy-25],[sx+8,sy-25],[sx+17,sy+2],[sx-4,sy+6]],'#efcf8321');
    }
  }
  function wetLight(c,sx,sy,width,height,color) {
    c.save();
    c.translate(sx,sy); c.scale(width,height);
    const glow=c.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,color);glow.addColorStop(1,'transparent');
    c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
  }
  function streetLight(c) {
    // Sign light spills over the facades and breaks into streaks on the wet quay.
    wetLight(c,111,123,115,64,'rgba(95,122,162,.21)');
    wetLight(c,487,108,124,88,'rgba(151,116,116,.20)');
    const lamps=[[.4,4.6,'#9daccb'],[6.15,.15,'#ab9d97'],[7.8,4.7,'#95a6b8']];
    for(const [x,y,tint] of lamps){
      const [sx,sy]=point(x,y);
      wetLight(c,sx,sy,48,19,tint+'38');
      for(let n=0;n<80;n++){
        const spread=noise(n*13+17), yy=noise(n*5+13)*22;
        rect(c,sx+(spread-.5)*(13+yy*1.4)-yy*.86,sy+yy,2+noise(n+9)*6,1,tint+'48');
      }
    }
    const shade=c.createLinearGradient(0,0,W,H);
    shade.addColorStop(0,'#03152150');shade.addColorStop(.5,'#00000000');shade.addColorStop(1,'#0b101e38');
    rect(c,0,0,W,H,shade);
  }
  function handwheel(c, x,y,t) {
    solid(c,x-.28,y-.17,x+.05,y+.09,5,0,['#73867b','#394a4d','#202f35']);
    const [sx,sy]=point(x-.12,y-.05);
    rect(c,sx-2,sy-16,4,12,'#465d5d'); rect(c,sx-1,sy-17,2,4,'#e1ad73');
    const a=sx+1,b=sy-16;
    c.beginPath();c.strokeStyle='#e6ad76';c.lineWidth=2;c.arc(a,b,6,0,Math.PI*2);c.stroke();
    for(let i=0;i<3;i++){
      const ang=i*Math.PI*2/3+t;
      line(c,[a,b],[Math.round(a+5*Math.cos(ang)),Math.round(b+5*Math.sin(ang))],'#c28c63');
    }
    rect(c,a-1,b-1,3,3,'#f3ce8d');
  }
  function press(c,kept) {
    const x=6,y=1;
    solid(c,x-.30,y-.28,x+.02,y+.10,14,1,['#7c8275','#485e5b','#2c4145']);
    const [sx,sy]=point(x-.12,y-.07);
    rect(c,sx-8,sy-20,14,11,'#23363a');rect(c,sx-7,sy-19,12,3,'#e3c28e');
    rect(c,sx-6,sy-15,9,3,'#93a99a');rect(c,sx-9,sy-9,14,3,'#8b9e92');
    rect(c,sx-5,sy-9,7,kept?2:7,'#f1ddac');
    rect(c,sx-4,sy-7,4,1,'#6a7467');rect(c,sx+4,sy-18,2,2,kept?'#879796':'#fce8b1');
  }
  function terminal(c,finished) {
    const [x,y]=point(7.11,4.86);
    rect(c,x-2,y-22,3,22,'#434e4c');rect(c,x-8,y-28,17,8,'#222e35');
    rect(c,x-7,y-27,15,6,finished?'#d0ab79':'#92baac');
    rect(c,x-4,y-25,5,1,'#2d4442');rect(c,x+2,y-26,3,3,'#456059');
    rect(c,x-4,y-1,8,2,'#2d3a3b');
  }
  function light(c,x,y) {
    const [sx,sy]=point(x+.02,y-.07);
    polygon(c,diamonds(x+.02,y-.07,.38),'#ffd78d20');
    rect(c,sx-4,sy-2,8,2,'#49453a');rect(c,sx-3,sy-10,6,8,'#574a38');
    rect(c,sx-2,sy-9,4,5,'#ffc97c');rect(c,sx-1,sy-8,2,4,'#fff3c3');
    rect(c,sx-4,sy-11,8,2,'#313a3b');rect(c,sx-1,sy-13,2,2,'#dcc392');
  }
  function bridge(c,row) {
    solid(c,3.47,row-.42,4.53,row+.42,1,-4,['#536c6c','#334c52','#243e45']);
    for(let i=0;i<7;i++){
      deck(c,3.49+i*.146,row-.39,3.54+i*.146,row+.39,2,i%2?'#758982':'#69817e');
    }
    for(const edge of [-.39,.39]){
      const a=point(3.49,row+edge,4),b=point(4.51,row+edge,4);
      line(c,a,b,'#b2daca',1);
      for(const xx of [3.52,4.49]){
        const [sx,sy]=point(xx,row+edge);rect(c,sx-1,sy-6,3,6,'#394d50');rect(c,sx-1,sy-7,3,2,'#c6ecdc');
      }
    }
  }
  function lightBridge(c,row,time) {
    for(let i=0;i<7;i++){
      const lift=2+Math.round(Math.sin(time*2.3+i*.55));
      deck(c,3.52+i*.14,row-.32,3.63+i*.14,row+.32,lift,'#a77c48');
      deck(c,3.52+i*.14,row-.29,3.61+i*.14,row+.29,lift+1,'#ffdc8c');
    }
  }
  const pixels={point,diamonds,rect,polygon,line,solid,deck,face,noise,wetLight,tenement};
  const scenery=window.NightScenery(pixels);
  const ash=window.NightAsh.create(pixels);
  const coatColours={
    n:'#232734',p:'#444a59',b:'#606778',h:'#a3a7ad',d:'#292c37',
    f:'#a88d81',s:'#6e5e62',g:'#d9b58b',a:'#916258',r:'#67454b',
    t:'#a47c61',l:'#dcc299',k:'#51454b',v:'#82716b',w:'#d0b297'
  };
  // The paper keeper wears a hooded cloak and carries the last harbour lantern.
  const frontCoat=[
    '.......nn......','.....nbbnn.....','....nbhhbbn....','...nbhbppbbn...',
    '...nbpdddnbn...','..nbpdggddbn...','..nbpdssddbn...','..nbbpdspbbn...',
    '...nbbggbbn....','..nnhhbbhtnn...','.nbrllttllrbn..','.naranbrraawn..',
    '.naraarnrabpn..','.naraakrrarbn..','.narrakggkrbnn.','nraarakrrkrran.',
    'nraararrakrran.','nrarraarrkrrnn.','nrrararrakran..','nnnrnrrnrnnn...'
  ];
  const backCoat=[
    '.......nn......','.....nbbnn.....','....nbhhbbn....','...nbhhbbbbn...',
    '...nbhbbpbbn...','..nbhbbbppbn...','..nbbbbppbbn...','..nbbbppbbbn...',
    '...nbbppbbn....','..nnhhbbhtnn...','.nbrllllltbbn..','.narraarrabrn..',
    '.narrarrakbbn..','.naraararkbbn..','.naraaraggkban.','nrrararapppban.',
    'nraraarappkran.','nrarraarrkrrnn.','nrrararrakran..','nnnrnrrnrnnn...'
  ];
  const ghostBody=[
    '....nnnn....','..nnhhhhn...','.nhhhhhlln..','.nhhhlllln..','nhhllllllln.','nhlllllllln.',
    'nhllllllnln.','nhllllllnln.','nllllllllln.','.nlllltlln..','.ntttttttn..','..nltlltln..',
    '..nttnnntn..','.nnnn...nn..'
  ];
  const spriteFrames=new Map();
  function spriteFrame(ghost,back){
    const key=(ghost?'spirit':'courier')+(back?'Back':'Front');
    if(spriteFrames.has(key))return spriteFrames.get(key);
    const rows=ghost?ghostBody:back?backCoat:frontCoat;
    const colours=ghost?{n:'#39616d',h:'#d9ffe1',l:'#8cdecf',t:'#69acb0'}:coatColours;
    const frame=document.createElement('canvas');frame.width=rows[0].length;frame.height=rows.length;
    const g=frame.getContext('2d');
    rows.forEach((row,j)=>[...row].forEach((v,i)=>{
      if(v==='.')return;
      const hiddenEye=ghost&&back&&i>=7&&(j===6||j===7)&&v==='n'&&i<10;
      rect(g,i,j,1,1,colours[hiddenEye?'l':v]);
    }));
    spriteFrames.set(key,frame);
    return frame;
  }
  function sprite(c,x,y,ghost,step,time,facing,combat) {
    const [sx,sy]=point(x,y);
    const reverse=facing==='down'||facing==='left', back=facing==='up'||facing==='left';
    const stride=Math.round(Math.sin(2*Math.PI*step)*1.5);
    polygon(c,diamonds(x+.04,y+.04,ghost?.115:.14),'#1528358c');
    c.save();c.translate(sx,sy);c.scale(reverse?-1:1,1);
    if(ghost){
      c.drawImage(spriteFrame(true,back),-6,-19+Math.round(Math.sin(time*2.1)));
    }else{
      const rise=step>0&&step<1?Math.round(Math.sin(Math.PI*step)):0;
      const action=combat?.hero||'idle', phase=combat?.heroProgress||0;
      if(action==='dead'){
        c.translate(-3,0);c.rotate(-1.38);c.scale(.88,.88);c.globalAlpha=.82;
      }else if(action==='roll'){
        for(let j=0;j<3;j++)rect(c,-9-j*4,-2-(j%2),2+j,1,'#d5cdb88e');
        c.translate(0,-8);c.rotate((phase-.05)*Math.PI*2);c.scale(.86,.69);c.translate(0,10);
      }else if(action==='hurt'){
        c.translate(-2,0);line(c,[-6,-10],[9,-25],'#ffe6ad',2);
      }
      for(const [x0,y0] of [[-4,stride],[1,-stride]]){
        rect(c,x0,-8,4,6+y0,'#414655');rect(c,x0,-3+y0,5,3,'#252e3b');rect(c,x0+1,-1+y0,4,1,'#c4b59f');
      }
      c.drawImage(spriteFrame(false,back),-7,-26-rise);
      // A small light identifies the player among the dark armour silhouettes.
      line(c,[-6,-12],[-9,-10],'#96877a');rect(c,-11,-10,5,6,'#40363b');
      rect(c,-10,-9,3,4,'#efa65e');rect(c,-9,-8,1,2,'#fff0ae');
      rect(c,-11,-5,5,1,'#be9978');
      if(action==='attack'){
        const angle=-1.55+phase*2.85;c.save();c.translate(4,-13);
        c.rotate(angle);polygon(c,[[0,-1],[13,-2],[20,-1],[14,1],[0,1]],'#e4e5d6');
        rect(c,0,-3,2,7,'#bfa47c');rect(c,-3,-1,4,2,'#685b58');c.restore();
        ash.sweep(c,3,-14,20,angle-.95,angle,'#eddaba');
      }else if(action!=='roll'&&action!=='dead'){
        line(c,[2,-10],[11,-5],'#494854',3);line(c,[3,-11],[11,-6],'#c3c5be');
        rect(c,2,-12,2,4,'#b29573');
      }
    }
    c.restore();
  }
  function routeArrow(c,district,dir,time) {
    const portal=window.NightWorld.portalFor?.(district.id,dir);
    if(!portal||district.exits[dir]==null)return;
    const {x,y}=portal, corners=diamonds(x,y,.41);
    polygon(c,corners,'#f6b65542');
    corners.forEach((a,i)=>line(c,a,corners[(i+1)%4],'#ffcf80',1));
    const [xx,yy]=point(x,y,9+Math.round((Math.sin(time*3)+1)*2));
    polygon(c,[[xx-4,yy-4],[xx+4,yy-4],[xx+4,yy-2],[xx,yy+2],[xx-4,yy-2]],'#ffce79');
    rect(c,xx-2,yy-5,4,1,'#fff3ae');
  }
  function train(c,time) {
    const shift=Math.min(time*1.2,1);
    const x=9.32-shift*2.21,y=5.93;
    solid(c,x,y-.27,x+1.71,y+.22,15,4,['#748781','#6f564c','#484b49']);
    face(c,x,y+.23,12,1.71,5,'x','#293e42');
    for(let i=0;i<6;i++)face(c,x+.08+i*.27,y+.24,12,.18,4,'x','#ecc98b');
    face(c,x,y+.25,6,1.71,1,'x','#dcaa78');
  }
  function cellAt(canvas, clientX, clientY) {
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return null;
    const district=canvasDistrict.get(canvas);
    const {ox,oy,dx,dy}=viewFor(district);
    const sx=((clientX-r.left)*W/r.width-ox)/dx, sy=((clientY-r.top)*H/r.height-oy)/dy;
    const x=Math.floor((sy+sx)/2+.5), y=Math.floor((sy-sx)/2+.5);
    return x>=0&&x<(district?.width??9)&&y>=0&&y<(district?.height??7)?{x,y}:null;
  }
  function draw(canvas,s,time=0) {
    if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
    const c=canvas.getContext('2d'); c.imageSmoothingEnabled=false;
    const district=window.NightWorld?.districts[s.district??0]||{id:0,biome:'dock',objects:[],exits:{}};
    projection=viewFor(district);
    canvasDistrict.set(canvas,district);
    const home=district.id===0;
    let plates=sceneCache.get(canvas);
    if(!plates){plates=new Map();sceneCache.set(canvas,plates);}
    let plate=plates.get(district.id);
    if(!plate){
      plate=document.createElement('canvas');plate.width=W;plate.height=H;
      const bg=plate.getContext('2d');
      if(home){ash.skyline(bg);pavement(bg);streetLight(bg);}
      else {scenery.backdrop(bg,district);scenery.ground(bg,district);}
      ash.floorScars(bg,district);
      if(home)ash.wreck(bg);
      scenery.thresholds(bg,district);
      plates.set(district.id,plate);
    }
    c.drawImage(plate,0,0);
    const combat=s.combatView;
    if(s.routeExit)routeArrow(c,district,s.routeExit,time);
    const targetRow=s.bridge==='south'?5:1;
    let movement=bridgeMotion.get(canvas);
    if(!movement||time<movement.start){
      movement={row:targetRow,origin:targetRow,start:time,arrival:s.finished?time:null};
      bridgeMotion.set(canvas,movement);
    }
    if(!s.finished)movement.arrival=null;
    else if(movement.arrival===null)movement.arrival=time;
    function currentRow() {
      if(!time)return movement.row;
      const t=Math.min(1,Math.max(0,(time-movement.start)/.39));
      return movement.origin+(movement.row-movement.origin)*t*t*(3-2*t);
    }
    if(movement.row!==targetRow){movement.origin=currentRow();movement.start=time;movement.row=targetRow;}
    if(home)bridge(c,currentRow());
    if(home&&!s.finished){
      const [tx,ty]=s.kept?[7,5]:[6,1];
      const color=s.kept?'#a9f0dd':'#ffd29b';
      const corners=diamonds(tx,ty,.44);
      for(let i=0;i<4;i++){
        const corner=corners[i], other=corners[(i+1)%4];
        line(c,corner,[corner[0]*.62+other[0]*.38,corner[1]*.62+other[1]*.38],color);
      }
    }
    if(home&&Number.isInteger(s.lightRow)&&s.lightRow>=0&&s.lightRow<=6&&s.lightRow!==targetRow)lightBridge(c,s.lightRow,time);
    ash.danger(c,combat);
    const things=home?[
      {depth:5,paint:()=>handwheel(c,2,3,(currentRow()-1)*.7)},
      {depth:7,paint:()=>press(c,s.kept)},
      {depth:12,paint:()=>terminal(c,s.finished)}
    ]:[];
    if(combat){
      if(combat.fire){
        const {x,y}=combat.fire;
        things.push({depth:x+y+.14,paint:()=>ash.bonfire(c,x,y,time,s.souls?.checkpoint===district.id)});
      }
      if(combat.drop && combat.drop.district===district.id){
        const drop=combat.drop;
        things.push({depth:drop.x+drop.y+.12,paint:()=>ash.drop(c,drop,time)});
      }
      for(const enemy of combat.enemies){
        if(enemy.hp<=0)continue;
        const t=Number.isFinite(enemy.walk)?enemy.walk:1;
        const start=(enemy.fromX??enemy.x)+(enemy.fromY??enemy.y);
        const depth=start+(enemy.x+enemy.y-start)*t+.27;
        things.push({depth,paint:()=>ash.enemy(c,enemy,time)});
      }
    }
    const radio=window.NightSignal?.stations.find(station=>station.district===district.id);
    if(radio)things.push({depth:radio.x+radio.y+.1,paint:()=>window.NightSignal.drawTower(c,...point(radio.x,radio.y),radio,s.signals,time)});
    const pier=window.NightFishing?.spots.find(spot=>spot.district===district.id);
    if(pier)things.push({depth:pier.x+pier.y+.09,paint:()=>window.NightFishing.drawPier(c,...point(pier.x,pier.y),pier,time)});
    for(const object of district.objects){
      const id=district.id+':'+object.x+','+object.y;
      if(s.collected?.includes(id)||s.cleared?.includes(id))continue;
      things.push({depth:object.x+object.y,paint:()=>scenery.prop(c,object,time,district.biome)});
    }
    for(const lamp of s.lamps||[])things.push({depth:lamp.x+lamp.y-.05,paint:()=>light(c,lamp.x,lamp.y)});
    for(const key of ['ghost','player']){
      if(!s[key])continue;
      const start=(key==='ghost'?s.ghostFrom:s.from)||s[key], end=s[key];
      const progress=Number.isFinite(s.walk)?Math.max(0,Math.min(1,s.walk)):1;
      let x=start.x+(end.x-start.x)*progress,y=start.y+(end.y-start.y)*progress;
      if(key==='ghost'&&s.player&&s[key].x===s.player.x&&s[key].y===s.player.y){x-=.18;y+=.10;}
      if(key==='ghost'&&combat?.fire){
        const gap=Math.hypot(x-combat.fire.x,y-combat.fire.y);
        const overlap=Math.max(0,1-gap/.68);
        x-=.29*overlap;y+=.23*overlap;
      }
      const heading=key==='ghost'&&(end.x!==start.x||end.y!==start.y)?
        (end.x>start.x?'right':end.x<start.x?'left':end.y>start.y?'down':'up'):s.facing||'right';
      things.push({depth:x+y+.32,paint:()=>sprite(c,x,y,key==='ghost',progress,time,heading,combat)});
    }
    if(home&&s.finished)things.push({depth:14,paint:()=>train(c,time===0?1:time-movement.arrival)});
    things.sort((a,b)=>a.depth-b.depth).forEach(item=>item.paint());
    scenery.weather(c,district,time);
    ash.ashFall(c,district,time);
    // Weathering on the foreground edge of the flooded street.
    for(let i=0;i<14;i++){
      const xx=(i*71+27)%W,yy=327+(i*31)%51;
      rect(c,xx+Math.sin(time+i)*2,yy,3+(i%5),1,'#7b939144');
    }
  }
  window.NightArt=Object.freeze({draw,cellAt,project});
})();
