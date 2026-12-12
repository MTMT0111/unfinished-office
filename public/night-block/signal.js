(() => {
  'use strict';
  const stations = [
    {district:0, x:3, y:2, frequency:[1,3,2], color:'#f3c589'},
    {district:7, x:5, y:3, frequency:[4,2,3], color:'#e69c7b'},
    {district:12, x:3, y:1, frequency:[2,1,4], color:'#acbce0'},
    {district:20, x:7, y:4, frequency:[4,3,5], color:'#84c9d5'},
    {district:29, x:8, y:4, frequency:[3,5,1], color:'#d9a1c9'},
  ];
  const initial = [0,0,0];
  const dialsFor = (station,signals) => signals?.[station.district] || initial;
  const isTuned = (station,signals) => station.frequency.every((v,i) => dialsFor(station,signals)[i] === v);
  function readSave(raw) {
    const records = {};
    for (const {district} of stations) {
      const values = raw?.[district];
      if (Array.isArray(values) && values.length === 3 &&
          values.every(v => Number.isInteger(v) && v >= 0 && v < 6)) records[district] = values.slice();
    }
    return records;
  }

  // Stagger the steel cabinet, dial face and beacon vertically at the tile centre.
  function drawTower(ctx,x,y,station,signals,time) {
    const lit = isTuned(station,signals);
    const dot = (dx,dy,w,h,color) => {ctx.fillStyle=color;ctx.fillRect(x+dx,y+dy,w,h);};
    dot(-9,-1,19,3,'#172b31');dot(-7,-3,4,4,'#4f6060');dot(4,-3,4,4,'#465658');
    dot(-8,-16,16,14,'#263a40');dot(-7,-16,12,13,'#50615d');dot(-6,-14,10,6,'#18363d');
    dot(-5,-13,8,1,lit?'#94efd0':station.color);dot(-4,-12,1,2,'#ebdcc1');
    dot(-6,-6,2,2,'#e9c18b');dot(-1,-6,2,2,'#95998f');dot(4,-15,3,10,'#3a4c4a');
    dot(-8,-17,15,2,'#acac95');dot(3,-28,2,11,'#667e79');dot(2,-30,4,3,'#2a393e');
    dot(3,-31,2,2,lit?'#99ffe4':'#f6b581');
    const hue=lit?'#a3f5d8':station.color;
    const wave=Math.floor(time*1.2)%3;
    dot(-1,-32,2,4,hue);dot(7,-32,2,4,hue);
    if(wave!==1){dot(-4,-34,2,7,hue);dot(10,-34,2,7,hue);}
    if(wave===2){dot(-7,-36,1,10,hue);dot(14,-36,1,10,hue);}
  }

  function createConsole({state,turn,travel,closed}) {
    const panel = document.createElement('dialog');
    panel.id = 'signal-console';
    panel.setAttribute('aria-label','夜航电台');
    panel.innerHTML = `
      <div class="signal-lid">
        <span class="signal-badge" aria-hidden="true"></span>
        <output class="signal-frequency"></output>
        <button class="signal-close" type="button" aria-label="关闭电台"></button>
      </div>
      <div class="signal-scope"><canvas width="264" height="68" aria-hidden="true"></canvas></div>
      <div class="signal-dials" role="group" aria-label="旋动旋钮让青色指针与黄色刻线对齐"></div>
      <div class="signal-route" role="group" aria-label="选择已经接通的电台出发"></div>
      <p class="sr" role="status"></p>`;
    document.body.append(panel);
    const nameOf = station => window.NightWorld.districts[station.district].name;
    const paintIcon = (el,name) => window.NightIcon.paint(el,name);
    const screen=panel.querySelector('canvas'), frequency=panel.querySelector('output');
    const close=panel.querySelector('.signal-close'), route=panel.querySelector('.signal-route');
    const status=panel.querySelector('[role="status"]');
    paintIcon(panel.querySelector('.signal-badge'),'signal');paintIcon(close,'close');
    let current;
    // Each pair of traces shares its baseline. Identical traces light their channel.
    function scope(values) {
      const c=screen.getContext('2d');
      c.fillStyle='#102b2b';c.fillRect(0,0,264,68);
      for(let x=2;x<264;x+=7){
        for(let y=4;y<68;y+=7){c.fillStyle='#37534b';c.fillRect(x,y,1,1);}
      }
      for(let i=0;i<3;i++){
        const start=7+86*i, target=current.frequency[i], level=values[i];
        const drawWave=(setting,reference)=>{
          c.fillStyle=reference?'#e5b377':level===target?'#b9ffce':'#71c7b7';
          for(let dx=0;dx<76;dx++){
            if(reference&&dx%4===3)continue;
            const phase=dx/75*Math.PI*2*(setting+1);
            const y=32-Math.round(Math.sin(phase)*15);
            c.fillRect(start+dx,y,1,reference?1:2);
          }
        };
        drawWave(target,true);drawWave(level,false);
        for(let mark=0;mark<6;mark++){
          c.fillStyle=mark===target?'#efb879':'#52695c';c.fillRect(start+7+mark*12,57,5,2);
          if(mark===level){c.fillStyle=level===target?'#bbffcd':'#8ad7c3';c.fillRect(start+8+mark*12,52,3,4);}
        }
      }
    }
    const knobs = initial.map((_,i)=>{
      const button=document.createElement('button');button.type='button';button.dataset.dial=i;
      button.innerHTML='<span class="signal-crown"><i></i></span><span class="signal-value"></span>';
      button.addEventListener('click',()=>{
        if(isTuned(current,state.signals))return;
        turn(current,i);
        render();
        if(isTuned(current,state.signals)){
          status.textContent=nameOf(current)+'电台已接通。';
          (stops.find(stop=>!stop.disabled)||close).focus({preventScroll:true});
        }
      });
      panel.querySelector('.signal-dials').append(button);return button;
    });
    const stops=stations.map(station=>{
      const button=document.createElement('button');button.type='button';button.dataset.destination=station.district;
      route.append(button);
      button.addEventListener('click',()=>{
        if(!isTuned(current,state.signals)||!isTuned(station,state.signals)||station===current)return;
        panel.close();travel(station);
      });
      return button;
    });
    function render() {
      const values=dialsFor(current,state.signals), tuned=isTuned(current,state.signals);
      panel.style.setProperty('--station-tone',current.color);
      panel.dataset.tuned=String(tuned);panel.dataset.station=String(current.district);
      frequency.textContent=values.join(' · ');
      frequency.setAttribute('aria-label',nameOf(current)+'，当前频段 '+values.join('，'));
      scope(values);
      for(const [i,knob] of knobs.entries()){
        knob.disabled=tuned;knob.dataset.aligned=String(values[i]===current.frequency[i]);
        knob.style.setProperty('--angle',(values[i]*48-120)+'deg');
        knob.setAttribute('aria-label','旋钮 '+(i+1)+'，刻度 '+values[i]+'，目标 '+current.frequency[i]);
        knob.querySelector('.signal-value').textContent='0'+values[i];
      }
      for(const [i,stop] of stops.entries()){
        const dest=stations[i], here=dest===current, ready=isTuned(dest,state.signals);
        stop.disabled=here||!tuned||!ready;
        stop.dataset.here=String(here);stop.dataset.ready=String(ready);stop.style.setProperty('--stop-tone',dest.color);
        const area=window.NightWorld.districts[dest.district];
        paintIcon(stop,area.biome);
        stop.setAttribute('aria-label',(here?'当前电台，':ready?'前往':'待接通，')+area.name);
        stop.title=stop.getAttribute('aria-label');
      }
    }
    close.addEventListener('click',()=>panel.close());
    panel.addEventListener('close',()=>{closed();document.getElementById('street').focus({preventScroll:true});});
    panel.addEventListener('keydown',e=>{
      // Keep the world's atlas shortcut and movement bindings outside this dialog.
      if(e.key.toLowerCase()!=='escape'&&e.key!=='Tab')e.stopPropagation();
    });
    return {
      get open(){return panel.open;},
      show(station){
        current=station;render();status.textContent='旋动三个旋钮，让青色指针对齐金色刻线。';
        panel.showModal();
        (knobs.find(k=>!k.disabled)||stops.find(b=>!b.disabled)||close).focus({preventScroll:true});
      },
    };
  }
  window.NightSignal=Object.freeze({stations,isTuned,readSave,drawTower,createConsole});
})();
