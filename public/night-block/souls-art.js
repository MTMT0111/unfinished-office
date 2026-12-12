/* Moonlit harbour architecture, encounter silhouettes and combat effects. */
(() => {
  'use strict';

  function eclipse(c,x,y,r,skyColour='#171822') {
    const glow=c.createRadialGradient(x,y,r-2,x,y,r*2.6);
    glow.addColorStop(0,'#df92566e');glow.addColorStop(.23,'#ab6c4940');glow.addColorStop(.68,'#97583f14');glow.addColorStop(1,'transparent');
    c.fillStyle=glow;c.fillRect(x-r*3,y-r*3,r*6,r*6);
    for(let v=-r;v<=r;v++){
      const half=Math.round(Math.sqrt(r*r-v*v));
      c.fillStyle=v>r*.5?'#ffd192':'#c49276';c.fillRect(x-half,y+v,2*half+1,1);
      if(Math.abs(v+.9)<r-1){
        const dark=Math.round(Math.sqrt((r-1)*(r-1)-(v+.9)*(v+.9)));
        c.fillStyle=skyColour;c.fillRect(x-dark,y+v,2*dark+1,1);
      }
    }
    c.fillStyle='#ffe4ab';c.fillRect(x-3,y+r,7,1);
  }

  function create({point,diamonds,rect,polygon,line,solid,deck,face,noise,wetLight}) {
    const stone=['#5a5c63','#3b424e','#292e3a'];
    const cap=['#68696b','#464a55','#333842'];
    const masonry=['#6b6870','#494955','#303541'];
    function iron(c,a,b,w=1) {line(c,a,b,'#1d2430',w+1);line(c,a,b,'#81817a',w);}
    function chippedTower(c,x,y,w,h,seed) {
      const d=w*.8;
      solid(c,x,y,x+w,y+d,h,-5,stone);
      for(let z=0;z<h-4;z+=6){
        face(c,x,y+d,z,w,1,'x','#29323c');face(c,x+w,y,z,d,1,'y','#202a34');
        for(let k=.04+(z%12?.15:0);k<w-.05;k+=.32){
          face(c,x+k,y+d,z+5,.013,5,'x','#343a44');
          if(noise(z+k+seed)>.56)face(c,x+k,y+d,z+5,Math.min(.18,w-k),2,'x','#87818236');
        }
      }
      for(const z of [h*.29,h*.66,h-2]){
        face(c,x-.03,y+d+.025,z+2,w+.06,3,'x',cap[1]);
        face(c,x+w+.025,y-.03,z+2,d+.06,3,'y',cap[2]);
        face(c,x-.03,y+d+.025,z+2,w+.06,1,'x',cap[0]);
      }
      // Lancet apertures, sloped buttresses and a partly collapsed crenellation.
      for(let i=.14;i<w-.12;i+=.36){
        const a=point(x+i,y+d,h*.78), b=point(x+i+.20,y+d,h*.78);
        polygon(c,[[a[0],a[1]+3],[(a[0]+b[0])/2,a[1]-1],[b[0],b[1]+3],[b[0],b[1]+15],[a[0],a[1]+15]],'#1f2531');
        rect(c,a[0]+2,a[1]+4,2,9,noise(i+seed)>.6?'#c69c6c':'#5e6570');
      }
      for(let i=.06;i<w-.12;i+=.32){
        const broken=noise(seed+i)<.24;
        solid(c,x+i,y+d-.12,x+i+.18,y+d+.04,h+(broken?2:6),h,cap);
      }
      // A broken ribbed vault is visible in the open crown of the tower.
      for(let k=.20;k<w-.1;k+=.30){
        const start=point(x+k,y+.08,h+2),end=point(x+k,y+d-.08,h+2);
        const span=noise(seed+k)>.44?.78:.43;
        const ridge=[Math.round(start[0]+(end[0]-start[0])*span),Math.round(start[1]+(end[1]-start[1])*span-4)];
        line(c,start,ridge,'#333844',2);
        line(c,[start[0],start[1]-1],[ridge[0],ridge[1]-1],'#797677');
      }
      for(const offset of [.06,w-.15]){
        const xx=x+offset;
        solid(c,xx,y+d,xx+.12,y+d+.24,h*.59,-4,masonry);
        const a=point(xx,y+d,h*.70),b=point(xx+.12,y+d,h*.70);
        polygon(c,[a,b,point(xx+.12,y+d+.24,h*.55),point(xx,y+d+.24,h*.55)],cap[0]);
      }
    }
    function gateEffigy(c,x,y){
      c.save();c.translate(x,y);
      polygon(c,[[-12,-1],[-8,-5],[6,-5],[11,-1],[10,1],[-9,2]],'#373943');
      polygon(c,[[-10,-3],[-6,-7],[5,-7],[9,-3],[3,-1]],'#727078');
      polygon(c,[[-7,-6],[-5,-20],[-6,-27],[-2,-34],[4,-34],[8,-25],[6,-21],[6,-14],[9,-6]],'#404650');
      polygon(c,[[-6,-25],[-3,-32],[1,-32],[4,-28],[0,-28],[-1,-24]],'#9a9490');
      polygon(c,[[-5,-22],[-1,-25],[2,-21],[-2,-14],[-4,-7],[-7,-7]],'#77757a');
      polygon(c,[[-1,-23],[4,-25],[3,-19],[7,-20],[9,-17],[4,-15],[1,-17]],'#858087');
      polygon(c,[[2,-17],[4,-14],[3,-6],[0,-9],[-1,-6]],'#60616b');
      line(c,[9,-3],[9,-26],'#777674',2);rect(c,8,-29,4,3,'#aca190');rect(c,7,-31,7,2,'#78747a');
      rect(c,13,-31,1,4,'#b9ac93');rect(c,11,-27,5,6,'#4d4d56');rect(c,12,-26,3,3,'#d4a977');
      c.restore();
    }
    function spire(c,x,y,w,h) {
      polygon(c,[[x-w,y],[x-w+2,y-h*.35],[x-2,y-h*.67],[x,y-h],[x+2,y-h*.67],[x+w-2,y-h*.34],[x+w,y]],'#424352');
      polygon(c,[[x,y-h],[x+2,y-h*.67],[x+w,y],[x+1,y]],'#2a303e');
      rect(c,x-1,y-h-4,2,5,'#b8a796');
    }
    function arch(c,x,y,z,length,i,axis) {
      // Build the two piers and individual voussoirs around a pointed, open arch.
      const pos=(n,up)=>axis==='x'?point(x+n,y,up):point(x,y+n,up);
      const tint=['#77757a','#64656b','#777478','#555963'];
      const stones=axis==='x'?[x+length,y+.25]:[x+.25,y+length];
      const piers=axis==='x'?[[x,y],[x+length-.21,y]]:[[x,y],[x,y+length-.21]];
      for(const [xx,yy] of piers){
        solid(c,xx,yy,xx+.24,yy+.27,z-8,-5,stone);
        for(let h=0;h<z-10;h+=6){
          face(c,xx,yy+.271,h,.24,1,'x','#282e39');
          face(c,xx+.24,yy,h,.27,1,'y','#282e39');
        }
        solid(c,xx-.04,yy-.03,xx+.28,yy+.30,z-7,z-11,cap);
      }
      for(let n=0;n<12;n++){
        const u=n/12,v=(n+1)/12;
        const arc=t=>z-10+Math.pow(Math.sin(t*Math.PI),.71)*17;
        if(i%4!==1)polygon(c,[pos(u*length,arc(u)+4),pos(v*length,arc(v)+4),pos(v*length,z+12),pos(u*length,z+12)],stone[1]);
        polygon(c,[pos(u*length,arc(u)),pos(v*length,arc(v)),pos(v*length,arc(v)+5),pos(u*length,arc(u)+5)],tint[(n+i)%4]);
      }
      line(c,pos(.03,z-6),pos(.03,z-1),'#9d9691',1);
      if(i%4!==1){
        solid(c,x,y,stones[0],stones[1],z+14,z+10,masonry);
        for(let q=0;q<3;q++){
          const [px,py]=pos(.15+q*.32,z+14);rect(c,px,py-5+(q%2),4,6-q%2,'#4b4d58');
        }
      }
    }
    function skyline(c) {
      const sky=c.createLinearGradient(0,0,0,150);
      sky.addColorStop(0,'#131724');sky.addColorStop(.45,'#46424e');sky.addColorStop(.77,'#76606a');sky.addColorStop(1,'#9c7975');
      rect(c,0,0,640,380,sky);
      for(let i=0;i<110;i++)rect(c,noise(i+10)*640,noise(i+122)*88,1+i%3,1,'#c6afa447');
      eclipse(c,322,36,21,'#25232d');
      for(let i=0;i<45;i++){
        const x=noise(i+33)*640,y=noise(i+17)*96;
        rect(c,x,y,5+noise(i+8)*62,1+i%2,i%4?'#b8a09b1c':'#191b2d3e');
      }
      // Distant drowned abbeys and broken crossing are lit from behind by the eclipse.
      for(let layer=0;layer<2;layer++){
        const base=78+layer*22, wall=layer?'#3c3d49':'#57505d';
        for(let i=0;i<35;i++){
          const xx=i*20+noise(i+layer*17)*7,h=4+noise(i*17+91+layer)*22;
          rect(c,xx,base-h,12+noise(i)*12,h+20,wall);
          if(i%4===1||i%7===0)polygon(c,[[xx,base-h],[xx+4,base-h-6],[xx+6,base-h-18],[xx+9,base-h-6],[xx+13,base-h]],wall);
        }
      }
      const water=c.createLinearGradient(0,99,0,380);
      water.addColorStop(0,'#57535d');water.addColorStop(.35,'#303d49');water.addColorStop(1,'#162331');
      rect(c,0,99,640,281,water);
      for(let i=0;i<670;i++){
        const x=noise(i+300)*640,y=99+noise(i+1198)*282;
        rect(c,x,y,2+noise(i+235)*16,1,i%6?'#77808a30':'#b0a39e40');
      }
      for(let i=0;i<130;i++){
        const y=noise(i+90)*253;rect(c,302+(noise(i+24)-.5)*(12+y*.49),100+y,2+noise(i)*10,1,'#cea78850');
      }
      for(let i=0;i<8;i++){
        const xx=158+i*39;
        if(i===3||i===5)continue;
        rect(c,xx,87,6,16,'#454551');rect(c,xx-2,85,10,3,'#757078');
        polygon(c,[[xx,83],[xx+8,78],[xx+18,72],[xx+26,77],[xx+35,83],[xx+35,87],[xx+23,81],[xx+17,77],[xx+10,82],[xx+5,88]],'#53505c');
      }
      // The abbey wall rises from a flooded embankment, where collapsed masonry breaks the surface.
      solid(c,-2.85,-2.25,-1.01,8.8,-8,-27,['#464652','#333b47','#2b3441']);
      solid(c,-1.10,-2.40,9.8,-.90,-8,-25,['#4c4851','#373c47','#2d3340']);
      for(let i=0;i<190;i++){
        const a=noise(i+17),b=noise(i+5),left=i%2===0;
        const xx=left?-2.65+a*1.5:-1+a*10.6,yy=left?-1.9+b*10.45:-2.32+b*1.33;
        const [px,py]=point(xx,yy,-7);
        rect(c,px,py,1+noise(i+77)*4,1,i%3?'#565565':'#777179');
        if(i%9===0)line(c,[px,py],[px+4,py-2],'#313948');
      }
      for(let i=0;i<33;i++){
        const xx=i*.36-1.1,yy=-.76+noise(i)*.38,z=-14+noise(i+12)*7;
        solid(c,xx,yy,xx+.16,yy+.14,z,z-4,['#63616a','#494753','#38434f']);
      }
      // Old tide-lock supports stand half-submerged beneath the flying buttresses.
      for(const [u,v,h] of [[-1.24,.3,32],[-1.24,4.52,32],[4.45,-1.26,31],[7.92,-1.26,31]]){
        const [px,py]=point(u,v);
        polygon(c,[[px-18,py-h-6],[px-14,py-h-6],[px+2,py-16],[px+9,py-11],[px+9,py-7],[px+1,py-11]],'#565867');
        polygon(c,[[px-18,py-h-6],[px-18,py-h-3],[px+1,py-9],[px+9,py-5],[px+9,py-7],[px+1,py-11]],'#77727b');
      }
      // The quay stands inside the shell of a gatehouse; gaps reveal the tidal basin.
      for(let i=0;i<5;i++)arch(c,-1.3,i*1.62-1.15,38,1.64,i,'y');
      for(let i=0;i<4;i++)arch(c,1.4+i*1.84,-1.24,38,1.86,i,'x');
      chippedTower(c,-2.9,-1.6,1.50,80,2);chippedTower(c,-2.66,3.45,1.44,69,5);
      chippedTower(c,-2.58,6.86,1.58,61,9);
      chippedTower(c,3.7,-2.94,1.76,79,18);chippedTower(c,7.84,-2.65,1.69,68,13);
      for(const [x,y,z] of [[-1.88,-.98,80],[-1.92,3.91,69],[4.5,-2.51,79],[8.59,-2.2,68]]){
        const [sx,sy]=point(x,y,z);spire(c,sx,sy,11,27);spire(c,sx-14,sy+4,4,13);
      }
      gateEffigy(c,132,108);
      // The chapel's rose window faces the quay, set flush into the masonry.
      const [wx,wy]=point(4.56,-1.53,43);
      c.save();c.translate(wx,wy);c.transform(1,.46,0,1,0,0);
      const disc=(r,col)=>{const v=[];for(let k=0;k<12;k++){const a=k*Math.PI/6;v.push([Math.cos(a)*r,Math.sin(a)*r]);}polygon(c,v,col);};
      disc(10,'#817978');disc(8,'#282c38');
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,co=Math.cos(a),si=Math.sin(a);
        polygon(c,[[co*3,si*3],[co*5-si*1.5,si*5+co*1.5],[co*7,si*7],[co*5+si*1.5,si*5-co*1.5]],i%2?'#9f8177':'#ad9c88');
      }
      disc(2,'#b6a18e');c.restore();
      // Torn ochre banners hang in the shelter of the surviving stonework.
      for(const [x,y,z,w,h] of [[-1.15,3.1,38,11,30],[5,-1.19,49,15,32],[8.25,-1.16,41,12,26]]){
        const [px,py]=point(x,y,z);
        rect(c,px-3,py-1,w+6,2,'#777777');
        polygon(c,[[px,py],[px+w,py],[px+w-1,py+h-7],[px+w-4,py+h-10],[px+w-5,py+h],[px+4,py+h-5],[px+1,py+h-1]],'#75494b');
        rect(c,px+3,py+2,1,h-10,'#b29577');rect(c,px+w-3,py+1,1,h-11,'#ac876e');
        polygon(c,[[px+w/2,py+5],[px+w/2+3,py+10],[px+w/2,py+15],[px+w/2-3,py+10]],'#d2b28a');
      }
      for(const [a,b] of [[[18,64],[159,54]],[[433,62],[592,73]]]){
        for(let n=0;n<52;n++){const u=n/52,xx=a[0]+(b[0]-a[0])*u,yy=a[1]+(b[1]-a[1])*u+Math.sin(u*Math.PI)*11;
          rect(c,xx,yy,3,n%2?1:2,'#262a33');if(n%3===0)rect(c,xx,yy,1,1,'#9c8d86');}
      }
    }
    function wreck(c) {
      const x=97,y=305;
      polygon(c,[[x-56,y-8],[x-41,y-16],[x-17,y-12],[x-10,y-16],[x+8,y-8],[x+22,y-11],[x+48,y-2],[x+30,y+5],[x+5,y+8],[x-28,y+2]],'#1e2c38');
      for(let i=0;i<7;i++){
        const xx=x-39+i*10,yy=y-8+i*1.2;
        polygon(c,[[xx,yy],[xx-6,yy-11-i%4],[xx-3,yy-13-i%4],[xx+3,yy]],i%2?'#665f60':'#756762');
      }
      line(c,[x-8,y-8],[x-25,y-48],'#4e4c52',3);
      line(c,[x-25,y-47],[x+20,y-1],'#7c7372');
      polygon(c,[[x-23,y-43],[x+10,y-10],[x-11,y-23],[x-10,y-17],[x-19,y-30]],'#797276');
      for(let i=0;i<5;i++)rect(c,x-44+i*15,y+4+i%3,13,1,'#9a99934f');
    }
    function floorScars(c,d) {
      for(let i=0;i<Math.ceil(d.width*d.height/7);i++){
        const x=Math.floor(noise(d.id+i*41+13)*d.width),y=Math.floor(noise(d.id*2+i*37+61)*d.height);
        if(!d.id&&x===4)continue;
        const [sx,sy]=point(x,y);
        for(let k=0;k<4;k++){
          const ax=sx-10+k*4, ay=sy+((k+i)%2)*2;
          line(c,[ax,ay],[ax+4,sy+((k+1+i)%2)*2],'#272d37');
          rect(c,ax+1,ay+1,3,1,'#8a838136');
        }
      }
    }
    function danger(c,view) {
      if(!view)return;
      const enemy=view.enemies.find(e=>e.phase==='windup'||e.phase==='strike');
      const impact=enemy?.phase==='strike',charge=enemy?.progress||0;
      for(const {x,y} of view.danger){
        const corners=diamonds(x,y,.47), [sx,sy]=point(x,y);
        polygon(c,corners,impact?'#ff82658c':'#cd4e4590');
        corners.forEach((a,i)=>line(c,a,corners[(i+1)%4],impact?'#fff1af':'#ffae79',2));
        // The mark has a shape as well as a hue. Its bars grow inwards through the wind-up.
        for(const side of [-1,1]){
          const xx=sx+side*(8-Math.round(charge*4));
          line(c,[xx-side*4,sy-2],[xx,sy+1],'#ffe1a6',2);
          line(c,[xx,sy+1],[xx-side*4,sy+4],'#ffe1a6',2);
        }
      }
    }
    function bonfire(c,x,y,t,lit) {
      const [px,py]=point(x,y);
      wetLight(c,px,py,26,11,lit?'#f3924b86':'#be693664');
      polygon(c,diamonds(x,y,.28),'#393742');
      for(let i=0;i<9;i++){
        const a=i*Math.PI*2/9,xx=px+Math.cos(a)*9,yy=py+Math.sin(a)*4;
        rect(c,xx-2,yy-2,5,3,i%2?'#746863':'#8b796a');rect(c,xx-1,yy-2,3,1,'#bc9980');
      }
      for(let i=0;i<4;i++)line(c,[px-7+i*3,py-1],[px+i*2,py-7],'#694d43',2);
      for(let i=0;i<4;i++) {
        const xx=px-5+i*3,h=8+Math.round((Math.sin(t*5+i*2)+1)*(i===2?4:2));
        polygon(c,[[xx-3,py-3],[xx-2,py-7],[xx+1,py-h],[xx+1,py-h-3],[xx+4,py-7],[xx+2,py-3]],i%2?'#dc7545':'#eb9653');
        polygon(c,[[xx-1,py-3],[xx,py-h+3],[xx+2,py-3]],'#ffe4a0');
      }
      iron(c,[px+1,py-6],[px+4,py-20]);line(c,[px,py-18],[px+7,py-17],'#aa9781',2);
      rect(c,px+4,py-23,2,4,'#534951');
      for(let i=0;i<4;i++){
        const a=(t*.72+i*.24)%1;
        rect(c,px+Math.sin(t+i*4+a*4)*4,py-7-Math.round(a*19),1,2,a>.70?'#bd826a':'#ffe1a3');
      }
    }
    function drop(c,o,t){
      const [x,y]=point(o.x,o.y),lift=Math.round(Math.sin(t*2)*2);
      wetLight(c,x,y-3,16,9,'#d7db9272');
      polygon(c,diamonds(o.x,o.y,.23),'#b4b77862');
      for(let i=0;i<5;i++){
        const xx=x-6+i*3,yy=y-6+lift-(i%2)*4;
        polygon(c,[[xx-2,yy],[xx-2,yy-4],[xx+2,yy-10],[xx+1,yy-5],[xx+3,yy-4],[xx+1,yy]],i%2?'#aab88d':'#f3e4ab');
      }
    }
    function sweep(c,x,y,r,start,end,colour) {
      const vertices=[];
      for(let i=0;i<=10;i++){
        const a=start+(end-start)*i/10,rr=r*(.87+.13*i/10);
        vertices.push([Math.round(x+Math.cos(a)*rr),Math.round(y+Math.sin(a)*rr*.63)]);
      }
      for(let i=10;i>=0;i--){
        const a=start+(end-start)*i/10,rr=r*(.84+.16*i/10)-1-i*.3;
        vertices.push([Math.round(x+Math.cos(a)*rr),Math.round(y+Math.sin(a)*rr*.63)]);
      }
      polygon(c,vertices,colour);
    }
    function bellWarden(c,e,t) {
      const charge=e.phase==='windup',strike=e.phase==='strike',p=e.progress,heavy=e.style==='sweep';
      const lean=charge?-2:strike?3:0;
      // Tarnished bell-metal greaves and the split tabard sit beneath the ring of the cuirass.
      for(const [x,k] of [[-8,1],[6,-1]]){
        const shift=Math.round(Math.sin(e.walk*Math.PI*2)*2*k);
        rect(c,x-3,-15+shift,7,11,'#313640');rect(c,x-2,-13+shift,5,5,'#676773');
        rect(c,x-2,-5+shift,8,4,'#343744');rect(c,x-1,-2+shift,7,1,'#9d9589');
      }
      c.translate(lean,0);
      // Broken sanctuary rods, a heavy shoulder chain and embers frame the keeper's crown.
      for(const [xx,yy] of [[-14,-30],[10,-32]]){
        line(c,[xx,yy],[xx-3,yy-11],'#665e62',2);
        polygon(c,[[xx-5,yy-9],[xx-3,yy-15],[xx,yy-10],[xx-1,yy-7]],'#c2a584');
      }
      if(charge){
        for(let i=0;i<7;i++){
          const a=Math.PI+(i/6)*Math.PI,rr=19-p*2;
          const xx=Math.cos(a)*rr,yy=-35+Math.sin(a)*rr;
          rect(c,xx,yy,1+i%2,2,i%2?'#b87f63':'#f4bb88');
        }
      }
      polygon(c,[[-13,-34],[-16,-30],[-17,-16],[-20,-5],[-16,-7],[-15,-3],[-10,-7],[-7,-5],[-5,-8],[-2,-9],[5,-8],[12,-5],[11,-13],[15,-9],[11,-27],[9,-34]],'#322e3f');
      polygon(c,[[-12,-32],[-14,-27],[-14,-16],[-18,-7],[-12,-10],[-10,-8],[-6,-18],[-4,-29]],'#66505b');
      polygon(c,[[-7,-30],[7,-31],[13,-27],[11,-16],[5,-11],[-5,-14],[-10,-20]],'#56535d');
      for(let i=0;i<3;i++){
        polygon(c,[[-7,-28+i*4],[3,-24+i*4],[11,-28+i*4],[10,-25+i*4],[3,-21+i*4],[-7,-25+i*4]],i%2?'#907c6e':'#aaa08a');
      }
      polygon(c,[[-5,-14],[3,-12],[8,-15],[7,-6],[4,-8],[2,-4],[-1,-7],[-3,-5]],'#895348');rect(c,0,-13,2,7,'#c7936b');
      // Cast bell helmet. Its broken skirt, eye slit and clapper are visible at gameplay scale.
      const yy=charge?-1:0;
      c.save();c.translate(0,yy);
      polygon(c,[[-16,-31],[-15,-34],[-12,-37],[-11,-45],[-9,-49],[-6,-51],[0,-52],[5,-51],[9,-48],[10,-45],[10,-37],[13,-33],[15,-32],[15,-30],[8,-30],[5,-32],[3,-29],[-2,-29],[-4,-32],[-7,-30]],'#272731');
      polygon(c,[[-13,-33],[-10,-37],[-9,-46],[-6,-49],[0,-50],[6,-48],[8,-44],[8,-37],[12,-33],[8,-33],[5,-34],[1,-31],[-3,-32],[-6,-33],[-9,-31]],'#95816e');
      polygon(c,[[-9,-37],[-8,-45],[-6,-48],[-2,-49],[-4,-44],[-4,-38]],'#c5ad8a');
      polygon(c,[[3,-48],[7,-46],[8,-37],[11,-34],[4,-35],[2,-38]],'#625b5a');
      rect(c,-10,-37,19,2,'#554c4f');rect(c,-13,-34,24,1,'#cbb18d');
      polygon(c,[[-2,-47],[1,-44],[-1,-41],[3,-39],[1,-35],[1,-39],[-3,-41],[-1,-44]],'#493e43');
      rect(c,-4,-54,6,4,'#6b5b57');rect(c,-2,-56,3,3,'#b2a08b');
      rect(c,-2,-31,7,3,'#1c2028');rect(c,0,-31,5,1,charge?'#fff4b7':'#ec9467');
      c.restore();
      polygon(c,[[-15,-28],[-12,-32],[-6,-33],[-3,-30],[-4,-26],[-12,-24],[-16,-25]],'#857b76');
      rect(c,-12,-31,7,2,'#c2ad92');
      polygon(c,[[-16,-24],[-10,-25],[-9,-15],[-14,-9],[-17,-15]],'#5b5c65');rect(c,-15,-21,2,7,'#aba18c');
      for(let i=0;i<6;i++){
        const xx=-12+i*2,yy=-25+Math.round(Math.sin(i/5*Math.PI)*4);
        rect(c,xx,yy,3,2,i%2?'#b99c7d':'#6a625d');rect(c,xx+1,yy+1,1,1,'#434150');
      }
      line(c,[-10,-12],[-13,-6],'#9f8771');
      polygon(c,[[-15,-6],[-12,-7],[-10,-5],[-9,-2],[-16,-3]],'#bb936d');
      // Two-handed bell hammer. A lifted head cues a sweep; a drawn-back shaft cues a thrust.
      const wind=charge?p:0;
      const rotation=heavy?(charge?-.45-wind*.9:strike?-.95+p*2.6:.34):(charge?-.71:strike?1.1:.22);
      c.save();c.translate(9,-24);c.rotate(rotation);
      rect(c,0,-3,4,12,'#7c7168');rect(c,1,-2,2,4,'#c2ab8b');
      iron(c,[2,5],[11,-18],2);
      polygon(c,[[6,-14],[6,-21],[11,-25],[17,-23],[19,-20],[18,-15],[12,-11]],'#a18a70');
      polygon(c,[[11,-23],[16,-22],[18,-20],[16,-15],[11,-13],[9,-17]],'#625963');
      rect(c,7,-21,4,2,'#d4b588');rect(c,14,-17,2,1,'#c5a281');c.restore();
      if(strike)sweep(c,5,-24,35,heavy?-1.7:-.5,heavy?1.7:0.5,'#ffd1a5');
      if(charge){
        const sparkX=heavy?5:15,sparkY=-45;
        rect(c,sparkX,sparkY,1,5,'#ffd0a6');rect(c,sparkX-2,sparkY+2,5,1,'#ffd0a6');
      }
    }
    function hollow(c,e) {
      const charge=e.phase==='windup',strike=e.phase==='strike',recover=e.phase==='recover';
      const lift=Math.round(Math.sin(e.walk*Math.PI*2)*2);
      rect(c,-5,-8+lift,4,8,'#424954');rect(c,2,-9-lift,4,9,'#383941');
      rect(c,-5,-1+lift,5,1,'#a5a59b');rect(c,3,-1-lift,5,1,'#817e78');
      const yOffset=recover?3:0;
      c.save();c.translate(strike?2:0,yOffset);
      polygon(c,[[-5,-20],[-8,-16],[-7,-9],[-10,-4],[-6,-6],[-4,-5],[-1,-9],[2,-5],[5,-7],[7,-6],[6,-16],[4,-20]],'#394151');
      polygon(c,[[-4,-20],[3,-19],[5,-16],[3,-11],[-4,-12],[-6,-17]],'#777078');
      line(c,[-5,-18],[4,-13],'#b7a18b',2);
      polygon(c,[[-6,-20],[-5,-25],[-3,-27],[3,-28],[5,-26],[5,-20],[2,-18]],'#676775');
      polygon(c,[[-5,-23],[-3,-26],[2,-26],[0,-23]],'#aca69d');
      rect(c,0,-22,6,3,'#262931');rect(c,2,-22,3,1,charge?'#ffe3ae':'#ee976c');
      polygon(c,[[-4,-20],[2,-19],[1,-16],[-2,-15],[-4,-17]],'#89504c');
      c.save();c.translate(4,-14);c.rotate(charge?-.83-e.progress*.35:strike?1.0:recover?.7:.2);
      line(c,[-3,9],[5,-12],'#ad9277',2);
      polygon(c,[[3,-10],[4,-17],[8,-23],[8,-15],[6,-10]],charge?'#ffd1a9':'#bab9b2');
      rect(c,2,-6,4,4,'#8f7e73');c.restore();
      if(strike)sweep(c,3,-12,20,-1.45,.7,'#ffca91');
      c.restore();
    }
    function enemy(c,e,t) {
      const f=Number.isFinite(e.walk)?e.walk:1;
      const x=(e.fromX??e.x)+(e.x-(e.fromX??e.x))*f,y=(e.fromY??e.y)+(e.y-(e.fromY??e.y))*f;
      const [sx,sy]=point(x,y),boss=e.boss;
      polygon(c,diamonds(x+.05,y+.04,boss?.32:.18),'#11182195');
      c.save();c.translate(sx,sy);c.scale(e.facing==='left'||e.facing==='down'?-1:1,1);
      if(e.phase==='hurt'){
        c.translate(-2,0);line(c,[-10,-18],[11,-36],'#ffe9ae',2);line(c,[-6,-32],[10,-18],'#bb6d63');
      }
      if(boss){c.scale(1.18,1.18);bellWarden(c,e,t);}else hollow(c,e);
      c.restore();
      if(e.hp<e.maxHp&&e.hp>0&&!boss){
        rect(c,sx-7,sy-34,15,3,'#201d26');rect(c,sx-6,sy-33,Math.ceil(13*e.hp/e.maxHp),1,'#dc8d70');
      }
    }
    function ashFall(c,d,t) {
      for(let i=0;i<18;i++){
        const x=(noise(i+d.id*111)*640+(t*(2+i%3)))%640;
        const y=(noise(i+831)*380+t*(4+i%5))%380;
        rect(c,x+Math.sin(t*.4+i)*3,y,1+i%2,1,i%6?'#c4b8ad71':'#dfa37a94');
      }
    }
    return {skyline,wreck,floorScars,danger,bonfire,drop,enemy,ashFall,sweep};
  }
  window.NightAsh=Object.freeze({create,eclipse});
})();
