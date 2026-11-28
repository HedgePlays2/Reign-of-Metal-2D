(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W=960,H=540, WORLD=7200, FLOOR=455;
  ctx.imageSmoothingEnabled=false;
  const $=id=>document.getElementById(id);
  const ui={score:$('score'),rings:$('rings'),time:$('time'),lives:$('lives'),start:$('start-screen'),pause:$('pause-screen'),over:$('game-over')};
  const keys={left:false,right:false,down:false,jump:false};
  let running=false,paused=false,last=0,elapsed=0,camera=0,score=0,rings=0,lives=3,checkpoint=120,invuln=0;
  const platforms=[
    {x:0,y:FLOOR,w:720,h:90},{x:790,y:FLOOR,w:620,h:90},{x:1480,y:FLOOR,w:800,h:90},
    {x:2370,y:FLOOR,w:800,h:90},{x:3260,y:FLOOR,w:3940,h:90},
    {x:340,y:365,w:190,h:18},{x:590,y:310,w:150,h:18},{x:930,y:365,w:180,h:18},
    {x:1190,y:320,w:170,h:18},{x:1590,y:365,w:190,h:18},{x:1860,y:300,w:190,h:18},
    {x:2160,y:355,w:170,h:18},{x:2510,y:365,w:190,h:18},{x:2800,y:305,w:190,h:18},
    {x:3100,y:360,w:190,h:18},{x:3500,y:355,w:200,h:18},{x:3800,y:300,w:180,h:18},{x:4210,y:365,w:200,h:18},{x:4490,y:305,w:190,h:18},{x:4800,y:355,w:210,h:18},{x:5130,y:300,w:190,h:18},{x:5430,y:365,w:210,h:18},{x:5740,y:315,w:190,h:18},{x:6040,y:355,w:220,h:18},{x:6380,y:300,w:200,h:18},{x:6700,y:355,w:220,h:18}
  ];
  const ringSpots=[];
  function ringLine(x,y,n,dx=28,dy=0){for(let i=0;i<n;i++)ringSpots.push({x:x+i*dx,y:y+i*dy,got:false});}
  ringLine(170,400,8);ringLine(370,325,6);ringLine(610,270,5);ringLine(850,400,7);ringLine(950,325,6);ringLine(1200,275,6);ringLine(1510,400,7);ringLine(1640,325,6);ringLine(1880,255,7);ringLine(2180,315,6);ringLine(2430,400,8);ringLine(2550,325,6);ringLine(2830,260,7);ringLine(3130,320,6);ringLine(3330,400,8);ringLine(3540,315,7);ringLine(3830,255,7);ringLine(4230,325,7);ringLine(4510,260,7);ringLine(4830,310,8);ringLine(5160,255,7);ringLine(5460,320,8);ringLine(5770,270,7);ringLine(6070,310,8);ringLine(6410,255,7);ringLine(6730,310,8);
  const springs=[{x:700,y:425},{x:1380,y:425},{x:2280,y:425},{x:3190,y:425},{x:4140,y:425},{x:5000,y:425},{x:5900,y:425},{x:6600,y:425}];
  const enemies=[{x:560,y:425,min:500,max:680,v:1.1,alive:true},{x:1110,y:425,min:1000,max:1300,v:-1.2,alive:true},{x:2010,y:425,min:1920,max:2200,v:1.3,alive:true},{x:2900,y:425,min:2820,max:3100,v:-1.1,alive:true},{x:3650,y:425,min:3500,max:3900,v:1.4,alive:true},{x:4380,y:425,min:4250,max:4680,v:1.2,alive:true},{x:5270,y:425,min:5180,max:5580,v:-1.3,alive:true},{x:6160,y:425,min:6100,max:6520,v:1.2,alive:true},{x:6860,y:425,min:6770,max:7040,v:-1.4,alive:true}];
  const player={x:100,y:390,vx:0,vy:0,w:30,h:42,onGround:false,facing:1,rolling:false};
  function reset(){player.x=100;player.y=390;player.vx=0;player.vy=0;camera=0;elapsed=0;score=0;rings=0;lives=3;checkpoint=120;invuln=0;ringSpots.forEach(r=>r.got=false);enemies.forEach(e=>e.alive=true);running=true;paused=false;ui.start.classList.add('hidden');ui.over.classList.add('hidden');ui.pause.classList.add('hidden');}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
  function drawBackground(){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#173b36');sky.addColorStop(.65,'#34735b');sky.addColorStop(1,'#8ab66a');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    // distant industrial skyline
    for(let i=0;i<12;i++){let x=((i*190-camera*.18)%1500+1500)%1500-150;let h=90+(i*47%120);rect(x,330-h,100,h,'#244c43');rect(x+12,330-h+14,12,h-20,'#326254');rect(x+60,330-h+25,18,8,'#a1d76a');}
    // giant factory pipes
    ctx.fillStyle='#1d4038';ctx.fillRect(0,365, W,25);
    for(let i=0;i<9;i++){let x=((i*150-camera*.35)%1100+1100)%1100-80;rect(x,260,26,105,'#28564a');rect(x-7,255,40,12,'#4e8063');rect(x+7,280,5,55,'#73a36c');}
    // clouds
    for(let i=0;i<5;i++){let x=((i*260-camera*.1)%1200+1200)%1200-100;rect(x,100+i%2*45,75,16,'#a5c78a');rect(x+20,88+i%2*45,55,15,'#a5c78a');}
  }
  function drawTerrain(){
    platforms.forEach(p=>{let x=p.x-camera;if(x+p.w<0||x>W)return;rect(x,p.y,p.w,p.h,'#263d34');rect(x,p.y,p.w,8,'#9bce65');rect(x,p.y+8,p.w,5,'#527e4d');for(let xx=0;xx<p.w;xx+=32){rect(x+xx,p.y+20,2,p.h-20,'#1a2c26');rect(x+xx+8,p.y+34,12,3,'#385647');}});
    // machinery in foreground
    for(let i=0;i<13;i++){let x=i*360-camera*.95;if(x<-80||x>W+80)continue;rect(x,415,52,40,'#293a34');rect(x+7,421,38,6,'#9a5a3b');rect(x+13,434,8,8,'#e7bd57');rect(x+31,434,8,8,'#e7bd57');}
  }
  function drawRing(r){let x=r.x-camera;if(r.got||x<-20||x>W+20)return;ctx.strokeStyle='#fff0a1';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,r.y,7,10,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#e6aa32';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,r.y,4,7,0,0,Math.PI*2);ctx.stroke();}
  const sonicSheet=new Image();
  let sonicSheetReady=false;
  sonicSheet.onload=()=>{sonicSheetReady=true;};
  sonicSheet.src='assets/sonic-sprites.svg';
  function drawSonic(){
    let x=player.x-camera,y=player.y;
    if(invuln>0&&Math.floor(invuln/5)%2===0)return;
    const speed=Math.abs(player.vx);
    let row=player.rolling?3:(!player.onGround?3:(speed>4?2:(speed>.45?1:0)));
    let rate=row===2?17:(row===1?9:(row===3?7:3));
    let frame=Math.floor(elapsed*rate)%4;
    ctx.save();
    if(player.facing<0){ctx.translate(x+player.w/2,y+player.h/2);ctx.scale(-1,1);ctx.translate(-(x+player.w/2),-(y+player.h/2));}
    if(sonicSheetReady){
      ctx.drawImage(sonicSheet,frame*48,row*48,48,48,x-9,y-4,48,48);
    }else{
      rect(x+4,y+5,22,29,'#1679e8');rect(x+1,y+2,20,8,'#1679e8');rect(x+13,y+13,14,8,'#f1c59a');rect(x+18,y+9,7,6,'#fff');rect(x+20,y+10,3,4,'#17232a');rect(x+1,y+31,15,7,'#e33c32');rect(x+15,y+31,16,7,'#e33c32');
    }
    ctx.restore();
  }
  function drawEnemy(e){if(!e.alive)return;let x=e.x-camera;rect(x-14,e.y-23,28,22,'#b64b37');rect(x-18,e.y-15,36,8,'#d86b42');rect(x-10,e.y-27,7,6,'#f3d56d');rect(x+4,e.y-27,7,6,'#f3d56d');rect(x-10,e.y-1,8,7,'#39443c');rect(x+5,e.y-1,8,7,'#39443c');}
  function drawSpring(s){let x=s.x-camera;rect(x-14,s.y-8,28,8,'#d44a38');rect(x-10,s.y-15,20,7,'#f0d45e');rect(x-12,s.y,24,7,'#7a3430');}
  function drawCheckpoint(){let x=checkpoint-camera;rect(x,365,5,90,'#d7e4d5');rect(x+5,366,34,22,'#8dff54');rect(x+5,388,22,5,'#316a37');}
  function draw(){
    drawBackground();drawTerrain();drawCheckpoint();springs.forEach(drawSpring);ringSpots.forEach(drawRing);enemies.forEach(drawEnemy);drawSonic();
    // finish gate marker
    let fx=7100-camera;if(fx>-40&&fx<W+40){rect(fx,320,8,135,'#d6e8d2');rect(fx+8,320,54,34,'#8dff54');rect(fx+8,354,34,5,'#244c36');}
  }
  function collide(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
  function update(dt){
    if(!running||paused)return;elapsed+=dt/1000;if(invuln>0)invuln-=dt/16;
    const accel=player.onGround?.72:.38,max=player.rolling?10:7.5;
    if(keys.left){player.vx-=accel;player.facing=-1;}if(keys.right){player.vx+=accel;player.facing=1;}
    if(!keys.left&&!keys.right)player.vx*=player.onGround?.82:.985;
    player.vx=Math.max(-max,Math.min(max,player.vx));
    player.rolling=keys.down&&player.onGround&&Math.abs(player.vx)>1.2;
    if(keys.jump&&player.onGround){player.vy=-12.5;player.onGround=false;keys.jump=false;}
    player.x+=player.vx;player.x=Math.max(0,Math.min(WORLD-player.w,player.x));
    player.vy+=.58;player.vy=Math.min(14,player.vy);player.y+=player.vy;player.onGround=false;
    let box={x:player.x,y:player.y,w:player.w,h:player.h};
    platforms.forEach(p=>{if(collide(box,p)&&player.vy>=0&&box.y+box.h-player.vy<=p.y+10){player.y=p.y-player.h;player.vy=0;player.onGround=true;box.y=player.y;}});
    if(player.y>H+80){hurt(true);}
    ringSpots.forEach(r=>{if(!r.got&&Math.abs((player.x+15)-r.x)<23&&Math.abs((player.y+20)-r.y)<27){r.got=true;rings++;score+=100;}});
    springs.forEach(s=>{if(Math.abs(player.x+15-s.x)<23&&player.y+player.h>s.y-15&&player.y+player.h<s.y+12&&player.vy>=0){player.vy=-17;player.onGround=false;}});
    enemies.forEach(e=>{if(!e.alive)return;e.x+=e.v;if(e.x<e.min||e.x>e.max)e.v*=-1;let eb={x:e.x-14,y:e.y-25,w:28,h:30};if(collide(box,eb)){if(player.vy>1&&player.y+player.h-10<e.y-8){e.alive=false;player.vy=-8;score+=500;}else if(invuln<=0)hurt(false);}});
    if(player.x>checkpoint)checkpoint=player.x;
    camera=Math.max(0,Math.min(WORLD-W,player.x-W*.38));
    if(player.x>7080){running=false;ui.pause.classList.add('hidden');ui.start.classList.remove('hidden');ui.start.querySelector('.eyebrow').textContent='ZONE CLEAR';ui.start.querySelector('h1').innerHTML='FACTORY <span>BREACHED</span>';ui.start.querySelector('.subtitle').textContent='NICE RUN, SPEEDSTER.';ui.start.querySelector('.intro').textContent='You conquered the extended Ironwood Works run. More zones and Metal Sonic are next.';ui.start.querySelector('#start-button').textContent='PLAY AGAIN  ↻';}
    updateHud();
  }
  function hurt(fall){if(invuln>0)return;if(rings>0&&!fall){rings=Math.max(0,rings-10);invuln=100;player.vy=-5;player.vx=-player.facing*4;return;}lives--;if(lives<=0){running=false;ui.over.classList.remove('hidden');}else{player.x=checkpoint;player.y=350;player.vx=0;player.vy=-5;invuln=110;}updateHud();}
  function updateHud(){ui.score.textContent=String(score).padStart(6,'0');ui.rings.textContent=String(rings).padStart(2,'0');ui.time.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');ui.lives.textContent='♥ '.repeat(lives).trim();}
  function frame(t){let dt=Math.min(32,t-last||16);last=t;update(dt);draw();requestAnimationFrame(frame);}
  function setKey(k,v){keys[k]=v;}
  window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','z','Z','Escape'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a')setKey('left',true);if(e.key==='ArrowRight'||e.key==='d')setKey('right',true);if(e.key==='ArrowDown'||e.key==='s')setKey('down',true);if(e.key===' '||e.key==='z'||e.key==='Z'||e.key==='ArrowUp')setKey('jump',true);if(e.key==='Escape'&&running){paused=!paused;ui.pause.classList.toggle('hidden',!paused);}});
  window.addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')setKey('left',false);if(e.key==='ArrowRight'||e.key==='d')setKey('right',false);if(e.key==='ArrowDown'||e.key==='s')setKey('down',false);});
  document.querySelectorAll('[data-key]').forEach(btn=>{const k=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);setKey(k,true);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>btn.addEventListener(ev,e=>{e.preventDefault();setKey(k,false);}));});
  $('start-button').addEventListener('click',()=>{reset();$('start-screen').querySelector('.eyebrow').textContent='A NEW 2D ADVENTURE';$('start-screen').querySelector('h1').innerHTML='REIGN <span>OF METAL</span>';$('start-screen').querySelector('.subtitle').textContent='THE FACTORY IS ALIVE.';$('start-screen').querySelector('.intro').textContent="Eggman's machines have taken over Ironwood. Run fast, find the hidden routes, and shut the factory down.";});
  $('resume-button').addEventListener('click',()=>{paused=false;ui.pause.classList.add('hidden');});
  $('retry-button').addEventListener('click',()=>{reset();});
  $('start-screen').querySelector('#start-button').focus();
  draw();requestAnimationFrame(frame);
})();