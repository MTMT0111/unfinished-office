/* Original night district, drawn on a 640 x 380 pixel stage. */
(() => {
  'use strict';
  const W = 640, H = 380, ox = 285, oy = 111, dx = 30, dy = 14;
  const sceneCache = new WeakMap();
  const bridgeMotion = new WeakMap();
  const point = (x, y, z = 0) => [Math.round(ox + (x - y) * dx), Math.round(oy + (x + y) * dy - z)];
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
  function sign(c, x,y,z, text, tint, bg, reversed = false, size = 9) {
    const [sx,sy]=point(x,y,z);
    c.save(); c.translate(sx,sy); c.transform(1,reversed ? -dy/dx : dy/dx,0,1,0,0);
    c.font='bold '+size+'px monospace';
    const w=Math.ceil(c.measureText(text).width)+8;
    rect(c,-1,-size-2,w+2,size+7,'#111b20');
    rect(c,0,-size-1,w,size+5,bg); rect(c,0,-size-1,w,1,tint);
    c.fillStyle=tint; c.fillText(text,4,0);
    c.restore();
  }

  function tenement(c, x,y,w,d,h, seed, amber = false) {
    const roof=amber?'#56504a':'#354a4f', left=amber?'#49413c':'#2b3b42', right=amber?'#332e32':'#22323a';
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
          face(c,ix,iy,z-1,.17,4,side.axis,r>.83?'#d2ae75':r>.61?(amber?'#a08261':'#64888a'):'#39494b');
          if(r>.66) {
            const [mx,my]=side.at(n+.105);
            face(c,mx,my,z-1,.027,5,side.axis,'#2a363b');
          }
        }
      }
    }
    solid(c,x-.04,y-.04,x+w+.04,y+d+.04,h+2,h-1,[roof,'#566366','#3a474b']);
    if(h>34) {
      solid(c,x+.2,y+.2,x+w*.56,y+d*.60,h+6,h+2,['#47575a','#364347','#283b40']);
      const a=point(x+.45,y+.42,h+6), b=point(x+.45,y+.42,h+14);
      line(c,a,b,'#82918a'); line(c,[b[0]-3,b[1]+3],[b[0]+3,b[1]+3],'#7b8781');
    }
  }

  function skyline(c) {
    const sky=c.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#19282f'); sky.addColorStop(.40,'#576969'); sky.addColorStop(.74,'#263c41'); sky.addColorStop(1,'#132630');
    rect(c,0,0,W,H,sky);
    // Horizontally broken cloud strata surround the inverted office towers.
    for(let i=0;i<95;i++){
      const x=noise(i)*W,y=noise(i+404)*166;
      rect(c,x,y,6+noise(i+87)*48,1,i%3===0?'#b8b99620':'#b7d9cb0d');
    }
    for(let i=0;i<49;i++){
      const x=i*15-35, w=10+Math.floor(noise(i+55)*25), top=94-noise(i+67)*52;
      rect(c,x,top,w,104,'#344750');
      for(let yy=top+4;yy<117;yy+=6)for(let xx=x+3;xx<x+w-1;xx+=6){
        if(noise(xx+yy)>.50)rect(c,xx,yy,2,2,noise(xx*yy)>.8?'#a0a593':'#596b6b');
      }
    }
    // A suspended block hangs from the top of the frame, its roofline facing the street.
    for(let i=0;i<15;i++){
      const x=62+i*32+noise(i+82)*9, w=12+noise(i+42)*20;
      const length=(i===8||i===11)?51:7+noise(i+5)*33;
      polygon(c,[[x,-1],[x+w,-1],[x+w,length-3],[x,length+5]],'#2c3b40');
      polygon(c,[[x+w,-1],[x+w+8,-1],[x+w+8,length-7],[x+w,length-3]],'#202f36');
      for(let row=0;row<length-6;row+=5)
        for(let col=2;col<w-2;col+=5)
          rect(c,x+col,row-col*.16,2,2,noise(i+row+col)>.77?'#a3a28a':'#506366');
      line(c,[x,length+5],[x+w,length-3],'#96a391');
      if(length>40){rect(c,x+6,length+4,2,6,'#768888');rect(c,x+7,length+14,2,2,'#b3b7a0');}
    }
    const water=c.createLinearGradient(0,180,0,H);
    water.addColorStop(0,'#263c42');water.addColorStop(1,'#111f2a');
    rect(c,0,178,W,H-178,water);
    for(let i=0;i<550;i++){
      const x=noise(i+300)*W,y=179+noise(i+1198)*200;
      rect(c,x,y,2+noise(i+235)*14,1,i%6===0?'#64847a48':'#475d6144');
    }
    // Blocks wrap the playable quay. All occupied facades stand beyond its rear boundary.
    tenement(c,-5.2,-1,2.9,1.4,75,111);
    tenement(c,-3.5,.8,1.85,2.2,59,49);
    tenement(c,-2,2.35,1.35,2.75,56,215);
    tenement(c,-2.9,4.98,2.25,2.4,72,102);
    tenement(c,-2.9,7.55,2.1,1.6,56,15);
    sign(c,-.61,6.95,20,'NIGHT MAIL','#e5c28a','#394345',true);
    sign(c,-.61,4.7,21,'夜班电台','#c2ffe1','#23423d',true);
    tenement(c,1.5,-3.6,2.4,2.1,59,51);
    tenement(c,4.0,-4.3,1.4,2.4,81,404,true);
    tenement(c,5.5,-3.7,2.8,2.8,68,22,true);
    tenement(c,8.4,-4.5,2.25,3.1,87,59,true);
    sign(c,5.64,-.86,24,'回声印刷','#ffdd96','#733f32');
    sign(c,8.5,-1.35,28,'TRANSIT','#e6bba2','#524448');
    // Projecting vintage sign and cross-street power leads.
    const [sx,sy]=point(8.0,-.8,72);
    rect(c,sx-2,sy,12,35,'#242e34'); rect(c,sx,sy,8,33,'#8d5445');
    for(let i=0;i<3;i++){rect(c,sx+2,sy+4+i*9,4,5,'#edc99a');rect(c,sx+3,sy+5+i*9,2,2,'#8b5144');}
    const wire=(a,b,drop)=>{
      c.beginPath();c.strokeStyle='#182c32';c.lineWidth=1;c.moveTo(...a);
      c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+drop,...b);c.stroke();
    };
    wire([0,70],[162,37],19);wire([0,74],[162,40],18);
    wire([473,29],[638,42],19);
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
    const stones=['#455355','#424f53','#3e4d50','#405054','#475456','#3f4e51'];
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
    // Painted lines, tram rail and dock hazard marks follow the perspective of the quay.
    for(let x=-.25;x<=8.25;x+=.59){
      if(x>3.1&&x<4.5)continue;
      deck(c,x,3.62,Math.min(x+.27,x<4?3.48:8.46),3.66,0,'#b7ac82');
    }
    for(const yy of [5.73,6.09]) {
      deck(c,4.52,yy,8.48,yy+.1,0,'#1d3038');
      deck(c,4.52,yy,8.48,yy+.026,1,'#9caaa3');
    }
    for(const xx of [3.39,4.49])for(let y=-.48;y<6.49;y+=.34){
      deck(c,xx,y,xx+.095,y+.19,0,'#baa978');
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
    wetLight(c,111,123,115,64,'rgba(38,166,145,.26)');
    wetLight(c,487,108,124,88,'rgba(222,114,43,.33)');
    const lamps=[[.4,4.6,'#6fd7ce'],[6.15,.15,'#f8ac6a'],[7.8,4.7,'#93cabd']];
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
  function sprite(c,x,y,ghost,step,time) {
    const [sx,sy]=point(x,y);
    polygon(c,diamonds(x+.09,y+.025,ghost?.10:.16),'#1d303c9c');
    const float=ghost?Math.round(Math.sin(time*2.6)*1.2):Math.round(Math.sin(Math.PI*step));
    const yy=sy-float, walk=Math.sin(Math.PI*2*step);
    if(ghost){
      polygon(c,[[sx-5,yy-5],[sx-5,yy-13],[sx-3,yy-16],[sx+2,yy-16],[sx+5,yy-13],[sx+5,yy-8],[sx+8,yy-5],[sx+4,yy-5],[sx+2,yy-2],[sx,yy-5],[sx-3,yy-3]],'#264e58');
      polygon(c,[[sx-4,yy-7],[sx-4,yy-12],[sx-2,yy-15],[sx+2,yy-15],[sx+4,yy-12],[sx+4,yy-8],[sx+6,yy-6],[sx+2,yy-6],[sx,yy-4],[sx-2,yy-7]],'#97dace');
      rect(c,sx-3,yy-13,3,5,'#d3f3da');rect(c,sx,yy-12,1,2,'#345861');rect(c,sx+3,yy-12,1,2,'#345861');
    } else {
      rect(c,sx-4,yy-8,3,7+Math.round(walk),'#192b34');rect(c,sx+1,yy-8,3,7-Math.round(walk),'#25323a');
      rect(c,sx-5,yy-2+Math.round(walk),4,2,'#93a8a0');rect(c,sx+1,yy-2-Math.round(walk),4,2,'#495b5a');
      polygon(c,[[sx-4,yy-17],[sx+3,yy-17],[sx+6,yy-7],[sx-5,yy-7]],'#282e35');
      polygon(c,[[sx-3,yy-16],[sx+2,yy-16],[sx+4,yy-9],[sx-4,yy-9]],'#d59367');
      rect(c,sx-4,yy-15,3,6,'#f3be82');rect(c,sx+2,yy-15,3,5,'#b46d51');
      rect(c,sx+2,yy-13,4,5,'#65504a');rect(c,sx+3,yy-13,3,2,'#d9af75');
      rect(c,sx-3,yy-23,7,7,'#1e3036');rect(c,sx-2,yy-22,5,5,'#e4c8a1');
      rect(c,sx-4,yy-24,7,3,'#343c3e');rect(c,sx-5,yy-23,9,2,'#52605a');
      rect(c,sx+1,yy-20,1,1,'#393c3b');rect(c,sx-3,yy-17,6,2,'#f2d0a1');
    }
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
    const sx=((clientX-r.left)*W/r.width-ox)/dx, sy=((clientY-r.top)*H/r.height-oy)/dy;
    const x=Math.floor((sy+sx)/2+.5), y=Math.floor((sy-sx)/2+.5);
    return x>=0&&x<9&&y>=0&&y<7?{x,y}:null;
  }
  function draw(canvas,s,time=0) {
    if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
    const c=canvas.getContext('2d'); c.imageSmoothingEnabled=false;
    let plate=sceneCache.get(canvas);
    if(!plate){
      plate=document.createElement('canvas');plate.width=W;plate.height=H;
      const bg=plate.getContext('2d');skyline(bg);pavement(bg);streetLight(bg);sceneCache.set(canvas,plate);
    }
    c.drawImage(plate,0,0);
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
    bridge(c,currentRow());
    if(!s.finished){
      const [tx,ty]=s.kept?[7,5]:[6,1];
      const color=s.kept?'#a9f0dd':'#ffd29b';
      const corners=diamonds(tx,ty,.44);
      for(let i=0;i<4;i++){
        const corner=corners[i], other=corners[(i+1)%4];
        line(c,corner,[corner[0]*.62+other[0]*.38,corner[1]*.62+other[1]*.38],color);
      }
    }
    if(Number.isInteger(s.lightRow)&&s.lightRow>=0&&s.lightRow<=6&&s.lightRow!==targetRow)lightBridge(c,s.lightRow,time);
    const things=[
      {depth:5,paint:()=>handwheel(c,2,3,(currentRow()-1)*.7)},
      {depth:7,paint:()=>press(c,s.kept)},
      {depth:12,paint:()=>terminal(c,s.finished)}
    ];
    for(const lamp of s.lamps||[])things.push({depth:lamp.x+lamp.y-.05,paint:()=>light(c,lamp.x,lamp.y)});
    for(const key of ['ghost','player']){
      if(!s[key])continue;
      const start=(key==='ghost'?s.ghostFrom:s.from)||s[key], end=s[key];
      const progress=Number.isFinite(s.walk)?Math.max(0,Math.min(1,s.walk)):1;
      let x=start.x+(end.x-start.x)*progress,y=start.y+(end.y-start.y)*progress;
      if(key==='ghost'&&s.player&&s[key].x===s.player.x&&s[key].y===s.player.y){x-=.18;y+=.10;}
      things.push({depth:x+y+.32,paint:()=>sprite(c,x,y,key==='ghost',progress,time)});
    }
    if(s.finished)things.push({depth:14,paint:()=>train(c,time===0?1:time-movement.arrival)});
    things.sort((a,b)=>a.depth-b.depth).forEach(item=>item.paint());
    for(let i=0;i<45;i++) {
      const x=(noise(i+741)*W+W-(time*18)%W)%W,y=(noise(i+532)*H+time*73)%H;
      line(c,[x,y],[x-1,y+3],'#c7decd28');
    }
    // Weathering on the foreground edge of the flooded street.
    for(let i=0;i<14;i++){
      const xx=(i*71+27)%W,yy=327+(i*31)%51;
      rect(c,xx+Math.sin(time+i)*2,yy,3+(i%5),1,'#7b939144');
    }
  }
  window.NightArt=Object.freeze({draw,cellAt});
})();
