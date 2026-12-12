(() => {
  'use strict';
  const spots=[
    {district:0,x:3,y:6,fish:'sprat',name:'银鲱',color:'#a1d6cb'},
    {district:21,x:12,y:7,fish:'mackerel',name:'青花鱼',color:'#8eb8df'},
    {district:23,x:5,y:8,fish:'ray',name:'斑点鳐',color:'#dba387'},
  ];
  const sprites={
    sprat:['............1...','.........1221...','1....122222221..','211122333322421.','122223333332221.','21111222222211..','1.....111221....','.........11.....'],
    mackerel:['..........11......','.........121.11...','1....112112112211.','211122212212222421','122233333333332221','21112223333332211.','1....1112222111...','.........121......','..........1.......'],
    ray:['......11......','...1122211....','112232223211..','1223224222211.','.1122223222211','...112222111..','.....11221....','.......121....','........11....','.........1....','..........11..'],
  };
  function readBook(raw){
    const book={};
    for(const {fish} of spots){
      if(Number.isSafeInteger(raw?.[fish]) && raw[fish]>0)book[fish]=raw[fish];
    }
    return book;
  }
  function fishSprite(c,spot,x,y,pixel,unknown=false){
    const colors=unknown?['','#30454b','#30454b','#30454b','#30454b']:['','#354c52',spot.color,'#e5dfbd','#192e37'];
    for(const [row,line] of sprites[spot.fish].entries())for(let i=0;i<line.length;i++){
      if(line[i]==='.')continue;
      c.fillStyle=colors[Number(line[i])];c.fillRect(x+i*pixel,y+row*pixel,pixel,pixel);
    }
  }
  function drawPier(c,x,y,spot,time){
    const box=(dx,dy,w,h,color)=>{c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h);};
    box(-10,-1,18,3,'#23353b');box(-8,-8,9,8,'#875d49');box(-7,-9,8,2,'#deb487');
    box(-7,-6,6,2,'#b88565');box(-11,-5,4,6,'#639b9c');box(-12,-6,5,2,'#92ccc2');
    for(let k=0;k<8;k++)box(-4+2*k,-8-k*2,3,2,k<3?'#bc8a60':'#e5c095');
    box(10,-21,1,13,'#b9c7b9');const bob=Math.round(Math.sin(time*2));
    box(9,-9+bob,3,5,'#d46952');box(9,-6+bob,3,2,'#ffdab0');
  }

  function create({state,caught,closed}){
    const panel=document.createElement('dialog');
    panel.id='tide-pool';panel.setAttribute('aria-label','岸边垂钓');
    panel.innerHTML=`<header><span class="tide-mark" aria-hidden="true"></span><div class="tide-catches" role="group" aria-label="鱼谱"></div><button class="tide-close" aria-label="收起鱼竿"></button></header>
      <canvas class="tide-water" width="240" height="110" aria-hidden="true"></canvas>
      <button class="tide-action" aria-label="抛线"></button><span role="status" class="sr"></span>`;
    document.body.append(panel);
    const paint=(el,icon)=>window.NightIcon.paint(el,icon);
    const water=panel.querySelector('.tide-water'), c=water.getContext('2d');
    const action=panel.querySelector('.tide-action'),close=panel.querySelector('.tide-close');
    const live=panel.querySelector('[role="status"]');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    paint(panel.querySelector('.tide-mark'),'fish');paint(close,'close');
    const collection=spots.map(spot=>{
      const slot=document.createElement('span');slot.setAttribute('role','img');
      const sprite=document.createElement('canvas');sprite.width=36;sprite.height=22;
      const count=document.createElement('i');slot.append(sprite,count);
      panel.querySelector('.tide-catches').append(slot);
      return {slot,sprite,count,spot};
    });
    let site,phase='ready',timer=0,frame=0,phaseTime=0,lastDraw=0;
    function book(){
      for(const {slot,sprite,count,spot} of collection){
        const qty=state.catchBook[spot.fish]||0,ctx=sprite.getContext('2d');
        ctx.clearRect(0,0,36,22);fishSprite(ctx,spot,0,0,2,!qty);
        count.textContent=qty?String(qty):'';
        slot.setAttribute('aria-label',spot.name+'，已钓到 '+qty+' 尾');
      }
    }
    function line(x0,y0,x1,y1,color){
      const steps=Math.max(1,Math.abs(x1-x0),Math.abs(y1-y0));
      c.fillStyle=color;
      for(let i=0;i<=steps;i++)c.fillRect(Math.round(x0+(x1-x0)*i/steps),Math.round(y0+(y1-y0)*i/steps),1,1);
    }
    function paintWater(now){
      const t=reduced.matches?0:now/1000;
      const area=site.district,salt=area===23;
      const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
      rect(0,0,240,110,salt?'#37313d':'#282b3b');
      rect(0,17,240,15,salt?'#65505a':'#444856');rect(0,30,240,13,'#746570');
      rect(143,8,12,13,'#d9b9a3');rect(141,10,16,8,'#d9b9a3');
      rect(141,7,11,10,'#302d3a');rect(140,9,14,6,'#302d3a');
      for(let i=0;i<14;i++){
        const x=i*19-5, h=area===0?3+(i*13)%18:3+(i*7)%8;
        rect(x,39-h,22,h+2,'#353744');
        if(area===0)rect(x+5,40-h,3,3,i%3?'#72807c':'#e1bb8a');
      }
      if(area===21){
        rect(28,14,5,22,'#d1c4a5');rect(28,23,5,4,'#ae6c5d');rect(26,12,9,4,'#334651');rect(28,9,5,4,'#edc884');
      }
      rect(0,39,240,15,'#46545c');rect(0,54,240,18,'#343e4a');
      rect(0,72,240,17,'#2c3440');rect(0,89,240,21,'#242c37');
      for(let i=0;i<77;i++){
        const x=(i*47+Math.floor(t*(2+i%3)))%246-6,y=40+(i*17)%69;
        rect(x,y,2+i%7,1,y<52?'#758082':i%4?'#485664':'#596a74');
      }
      for(let y=41;y<92;y+=4){
        const x=145+Math.sin(y*2+t)*6;rect(x,y,3+y%11,1,y<60?'#c1b392':'#7b9186');
      }
      // Pier planks, coiled rope and a rod stay visible during the whole cast.
      rect(0,94,56,16,'#5c4a43');rect(0,92,54,3,'#a48260');
      for(let i=0;i<5;i++)rect(i*12,96,2,14,'#382f32');
      rect(8,83,5,23,'#79624d');rect(7,82,7,3,'#ba966d');
      const hooked=phase==='caught', dipped=phase==='bite', waiting=phase==='wait';
      const tipX=hooked?62:waiting||dipped?89:72,tipY=hooked?7:waiting?37:dipped?42:16;
      line(14,98,tipX,tipY,'#d9b488');line(14,99,tipX-2,tipY+2,'#a5805a');
      line(13,97,34,79,'#f1c68c');
      if(waiting||dipped){
        const elapsed=reduced.matches?1:Math.min(1,(now-phaseTime)/260);
        const fx=waiting?Math.round(tipX+(143-tipX)*elapsed):143;
        const fy=dipped?77:Math.round(tipY+(68-tipY)*elapsed-13*Math.sin(elapsed*Math.PI)+Math.sin(t*4));
        line(tipX,tipY,fx,fy,'#abb9a3');
        rect(fx-1,fy-3,3,5,dipped?'#ffcb84':'#e97c60');rect(fx-1,fy+2,3,2,'#e9e6cb');
        if(dipped){
          rect(fx-12,fy+2,7,2,'#b9e3d1');rect(fx+6,fy+2,7,2,'#bedcc8');
          rect(fx-8,fy-7,2,4,'#d7e4cc');rect(fx+6,fy-9,2,5,'#d7e4cc');
          rect(fx+1,fy-24,3,10,'#ffcf89');rect(fx+1,fy-12,3,3,'#ffcf89');
        }
      } else if(hooked){
        line(tipX,tipY,106,51,'#aebdaa');
        c.save();c.translate(104+sprites[site.fish][0].length*3,40);c.scale(-1,1);
        fishSprite(c,site,0,0,3);c.restore();
        for(const [x,y] of [[100,36],[169,56],[130,74]]){
          rect(x-2,y,5,1,'#ffe4a4');rect(x,y-2,1,5,'#ffe4a4');
        }
      } else {
        line(tipX,tipY,tipX+7,tipY+20,'#aebdaa');rect(tipX+6,tipY+17,3,5,'#e5946f');
        if(phase==='escaped'){
          rect(133,72,7,1,'#b1d4c5');rect(147,72,7,1,'#b1d4c5');rect(139,74,9,1,'#a3cdbc');
        }
      }
    }
    function animate(now){
      frame=0;if(!panel.open||document.hidden)return;
      if(now-lastDraw>70){paintWater(now);lastDraw=now;}
      if(!reduced.matches)frame=requestAnimationFrame(animate);
    }
    function change(next){
      clearTimeout(timer);phase=next;phaseTime=performance.now();panel.dataset.phase=phase;
      const facts={ready:['fishCast','抛线'],wait:['recall','浮标在水面，等待咬钩'],bite:['fish','浮标下沉，立即收竿'],
        escaped:['reset','鱼已游走，再抛一次'],caught:['fishCast','钓到'+site.name+'，再次抛线']};
      const [icon,label]=facts[phase];paint(action,icon);action.setAttribute('aria-label',label);live.textContent=label;
      paintWater(phaseTime);
    }
    function reel(){
      if(!panel.open||document.hidden)return;
      if(phase==='wait'){change('escaped');return;}
      if(phase==='bite'){caught(site);book();change('caught');return;}
      change('wait');
      timer=setTimeout(()=>{
        change('bite');
        timer=setTimeout(()=>change('escaped'),reduced.matches?3300:1650);
      },1300+Math.random()*1400);
    }
    function stop(){clearTimeout(timer);cancelAnimationFrame(frame);}
    function show(siteToFish){
      site=siteToFish;book();panel.showModal();change('ready');action.focus({preventScroll:true});
      frame=requestAnimationFrame(animate);
    }
    action.addEventListener('click',reel);water.addEventListener('click',reel);
    close.addEventListener('click',()=>panel.close());
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'||e.key==='Tab')return;
      e.stopPropagation();
      if(e.key.toLowerCase()==='e'){
        e.preventDefault();if(!e.repeat)reel();
      }
    });
    panel.addEventListener('close',()=>{stop();closed();document.getElementById('street').focus({preventScroll:true});});
    document.addEventListener('visibilitychange',()=>{
      if(!panel.open)return;
      stop();
      if(document.hidden){if(phase==='wait'||phase==='bite')change('ready');}
      else frame=requestAnimationFrame(animate);
    });
    window.addEventListener('pagehide',stop);
    return {show,get open(){return panel.open;}};
  }
  window.NightFishing=Object.freeze({spots,readBook,drawPier,create});
})();
