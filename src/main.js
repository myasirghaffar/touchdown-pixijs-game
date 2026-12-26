import { Application, Assets, Container, FillGradient, Graphics, Sprite, Text, Rectangle } from 'pixi.js';
import { SYMBOLS, INITIAL_GRID, pickSymbol, findWins, cascade } from './logic.js';
import './style.css';
import { loadSpineSymbols } from './spine.js';
import { GameSounds } from './sound.js';

const app = new Application();
const sounds = new GameSounds();
const stage = document.querySelector('#stage');
const controls = document.querySelector('#controls');
const dialog = document.querySelector('#dialog');
const announcement = document.querySelector('#announcement');
const loader = document.querySelector('#loader');
const loadingStatus = document.querySelector('#loading-status');
const loadingFill = document.querySelector('#loading-fill');
const loadingTrack = document.querySelector('#loading-track');
const loadingPercent = document.querySelector('#loading-percent');
const loadingStartedAt = performance.now();
const state = {
  grid:[...INITIAL_GRID], balance:113.08, bet:1, fast:false, auto:false, sound:false,
  golden:false, freeSpins:0, bonusMultiplier:1, spinning:false, presenting:false, status:'DEMO PLAY  ◆  NO CASH VALUE',
  spinCount:0
};
const money = n => n.toFixed(2);
const round = n => Math.round((n+Number.EPSILON)*100)/100;
let mobile = false, layout, scene, reelLayer, mask, labels, glow, textures, background;
let ready = false, busyTimer;
let spineSymbols = {};
const controlButtons = new Map();
const media = matchMedia('(max-width: 820px)');
function updateLoading(progress,message) {
  const value=Math.max(0,Math.min(100,Math.round(progress)));
  loadingFill.style.width=`${value}%`;
  loadingTrack.setAttribute('aria-valuenow',String(value));
  loadingPercent.textContent=`${value}%`;
  loadingStatus.textContent=message;
}
async function finishLoading() {
  const minimumVisibleMs=1500;
  const remainingMs=minimumVisibleMs-(performance.now()-loadingStartedAt);
  if(remainingMs>0) await new Promise(resolve=>setTimeout(resolve,remainingMs));
  updateLoading(100,'Game ready');
  requestAnimationFrame(()=>loader.classList.add('is-done'));
  setTimeout(()=>loader.remove(),400);
}
const desktopLayout = {
  width:1132,height:675, grid:{x:272,y:185,w:600,h:272},
  buttons:{
    'bet-minus':[450,624,40,40],'bet-plus':[632,624,40,40],
    bonus:[34,249,112,112],auto:[1025,94,49,49],spin:[1000,175,99,98],
    fast:[1025,288,49,49],sound:[1025,370,49,49],menu:[1025,452,49,49],
    bet:[430,494,288,34],settings:[1062,621,47,47]
  }
};
const portraitLayout = {
  width:430,height:831, grid:{x:65,y:167,w:299,h:260},
  buttons:{
    'bet-minus':[138.6,787,38,40],'bet-plus':[257.6,787,38,40],
    bonus:[40,539,80,80],spin:[166,530,96,96],auto:[325,546,48,48],
    fast:[117,643,44,44],sound:[196,643,44,44],menu:[272,643,44,44],
    bet:[120,456,190,27]
  }
};
function text(value,x,y,size,color='#ffdc30',anchor=.5,extra={}) {
  const obj = new Text({text:value,style:{
    fontFamily:'Arial Narrow, Helvetica Neue, Arial, sans-serif',fontSize:size,
    fontWeight:'bold',fill:color, ...extra
  }});
  obj.anchor.set(anchor,.5); obj.position.set(x,y); return obj;
}
function sprite(name) { return new Sprite(textures[name]); }
function addText(parent,...args) { const t=text(...args);parent.addChild(t);return t; }
function circleControl(parent,x,y,r,icon,label,big=false) {
  const g=new Graphics();
  g.circle(x,y+5,r+3).fill({color:0x031c13,alpha:.85});
  g.circle(x,y,r+2).fill(0xcda321);
  g.circle(x,y,r-2).fill(0x075831);
  g.circle(x,y-2,r-5).fill(0x0a8542);
  g.ellipse(x-r*.12,y-r*.43,r*.68,r*.31).fill({color:0x62f486,alpha:.25});
  parent.addChild(g);
  addText(parent,icon,x,y-5,big?48:34,'#ffe244');
  addText(parent,label,x,y+r+15,18,'#f1f7f3');
}
function createScene() {
  mobile=media.matches;layout=mobile?portraitLayout:desktopLayout;
  if(scene) {app.stage.removeChild(scene);scene.destroy({children:true});}
  scene=new Container();app.stage.addChild(scene);
  if (!mobile) {
    background=sprite('desktop');scene.addChild(background);
  } else {
    background=sprite('mobile-cabinet');scene.addChild(background);
  }
  drawFooter();
  const b=layout.grid;
  reelLayer=new Container();scene.addChild(reelLayer);
  mask=new Graphics().rect(b.x,b.y,b.w,b.h).fill(0xffffff);
  scene.addChild(mask);reelLayer.mask=mask;
  glow=new Graphics();scene.addChild(glow);
  labels=new Container();scene.addChild(labels);
  renderGrid(state.grid);renderLabels();makeControls();
}
function makeSymbol(name,x,y) {
  if(spineSymbols[name]) {
    const object=spineSymbols[name]();object.position.set(x,y);return object;
  }
  const s=sprite(name);s.anchor.set(.5);s.width=mobile?52:60;s.height=mobile?52:60;s.position.set(x,y);return s;
}
function renderGrid(grid) {
  reelLayer.removeChildren().forEach(c=>c.destroy({children:true}));
  const b=layout.grid,cw=b.w/5,ch=b.h/4;
  grid.forEach((name,i)=>reelLayer.addChild(makeSymbol(name,b.x+(i%5+.5)*cw,b.y+(Math.floor(i/5)+.5)*ch)));
}
function drawFooter() {
  const g=new Graphics();
  if(mobile) {
    // Fully cover the baked footer controls from the supplied cabinet image.
    g.rect(0,774,430,57).fill(0x071923);
    g.rect(0,775,430,2).fill(0xf2c51b);
    g.rect(0,777,430,2).fill({color:0x23c66a,alpha:.8});
    g.roundRect(138.7,783,152.6,44,15).fill(0x071f14).stroke({color:0xb99813,width:1});
    g.roundRect(173.7,787,82.6,36,11).fill(0x06150d).stroke({color:0xf6af00,width:1});
    drawBetButton(g,144.3,793,26.6,28);
    drawBetButton(g,263.3,793,26.6,28);
  } else {
    g.rect(0,612,1132,63).fill(0x071923);
    g.rect(0,612,1132,2).fill(0xf2c51b);
    g.rect(0,614,1132,2).fill({color:0x23c66a,alpha:.8});
    g.roundRect(443,619,246,50,16).fill(0x071f14).stroke({color:0xf6af00,width:1});
    g.roundRect(493,624,132,40,11).fill(0x06150d).stroke({color:0xf6af00,width:1});
    drawBetButton(g,450,624,40,40);
    drawBetButton(g,632,624,40,40);
  }
  scene.addChild(g);
}
function drawBetButton(g,x,y,w,h) {
  const radius=mobile?8:11;
  g.roundRect(x,y+3,w,h,radius).fill(0x063317);
  g.roundRect(x,y,w,h,radius).fill({color:0x000000,alpha:.24});
  const emerald=new FillGradient({
    type:'linear',start:{x:0,y:0},end:{x:0,y:1},
    colorStops:[{offset:0,color:0x31da5e},{offset:.48,color:0x26bc5c},{offset:1,color:0x127837}]
  });
  g.roundRect(x,y,w,h,radius).fill(emerald).stroke({color:0xfed700,width:1});
  g.roundRect(x+3,y+3,w-6,Math.max(10,h*.34),Math.max(6,radius-3)).fill({color:0x9bffb0,alpha:.16});
}
function renderLabels() {
  labels.removeChildren().forEach(c=>c.destroy());
  if(!mobile) {
    labels.addChild(new Graphics().circle(78,643,19).fill(0x071629).stroke({color:0xffd500,width:2}));
    addText(labels,'▤',78,643,17,'#ffdb00');
    addText(labels,'COINS',101,630,10,'#b6d5c3',0);
    addText(labels,money(state.balance),101,651,22,'#ffda00',0);
    addText(labels,'BET',540,644,12,'#b8d4c2');
    addText(labels,money(state.bet),575,644,25,'#fed700');
    addText(labels,'−',470,644,23,'#fed700');
    addText(labels,'+',652,644,23,'#fed700');
    addText(labels,'DEMO PLAY',1010,643,11,'#c5e3d0',1);
    addText(labels,'◆',1030,643,9,'#ffda00');
    addText(labels,'NO CASH VALUE',1111,643,11,'#c5e3d0',1);
    addText(labels,state.golden?'GOLDEN BET':state.freeSpins?`FREE SPINS  ◆  ${state.freeSpins}`:'PLACE YOUR BET',574,511,12,'#ffda00');
  } else {
    labels.addChild(new Graphics().circle(36,803,17).fill(0x071629).stroke({color:0xffd500,width:2}));
    addText(labels,'▤',36,803,15,'#ffdb00');
    addText(labels,'COINS',58,793,9,'#b6d5c3',0);
    addText(labels,money(state.balance),58,812,18,'#ffda00',0);
    addText(labels,'BET',191,806,9,'#b8d4c2');
    addText(labels,money(state.bet),214,806,16,'#fed700');
    addText(labels,'−',157.6,806,15,'#fed700');
    addText(labels,'+',276.6,806,15,'#fed700');
    addText(labels,'DEMO PLAY',383,797,8,'#c5e3d0');
    addText(labels,'◆',354,810,7,'#ffda00');
    addText(labels,'NO CASH VALUE',389,810,7,'#c5e3d0');
    addText(labels,state.golden?'GOLDEN BET':state.freeSpins?`FREE SPINS ◆ ${state.freeSpins}`:'PLACE YOUR BET',215,470,11,'#ffda00');
  }
  if(!state.sound) {
    const [x,y,r]=mobile?[218,665,20]:[1049.5,394.5,22];
    labels.addChild(new Graphics().circle(x,y,r).fill(0x07552f).stroke({color:0xd8ad24,width:2}));
    addText(labels,'×',x,y,mobile?30:22,'#ffe244');
  }
  if(state.auto) drawAutoStop(labels);
  else addText(labels,'Autoplay',mobile?349:1049,mobile?608:155,11,'#f1f7f3');
  updateButtons();
}
function drawAutoStop(parent) {
  const x=mobile?349:1049,y=mobile?570:118,r=mobile?23:22;
  const g=new Graphics();
  const green=new FillGradient({type:'linear',start:{x:0,y:0},end:{x:0,y:1},
    colorStops:[{offset:0,color:0x1a5934},{offset:.55,color:0x0d331e},{offset:1,color:0x071a10}]});
  g.circle(x,y,r+3).fill(0x031c13);
  g.circle(x,y,r+1).fill(0xc99500);
  g.circle(x,y,r-2).fill(green).stroke({color:0xffd700,width:2});
  parent.addChild(g);
  const stopMark=mobile?11:10;
  parent.addChild(new Graphics().roundRect(x-stopMark/2,y-stopMark/2,stopMark,stopMark,1).fill(0xffdc00));
  const labelY=y+r+15;
  addText(parent,'STOP',x,labelY,mobile?11:10,'#ffffff',.5,{letterSpacing:.5,stroke:{color:'#071923',width:2}});
}
const names = {'bet-minus':'Decrease bet','bet-plus':'Increase bet',bonus:'Take bonus',auto:'Toggle autoplay',spin:'Spin reels',fast:'Toggle fast spin',
  sound:'Toggle sound',menu:'Open game menu',bet:'Change bet',settings:'Open bet and game settings'};
function makeControls() {
  controls.replaceChildren();controlButtons.clear();
  Object.entries(layout.buttons).forEach(([key,[x,y,w,h]])=>{
    const btn=document.createElement('button');
    btn.className='game-control'+(['bet'].includes(key)?' pill':'')+(['bet-minus','bet-plus'].includes(key)?' bet-step':'');
    btn.type='button';btn.setAttribute('aria-label',names[key]);
    Object.assign(btn.style,{left:`${x/layout.width*100}%`,top:`${y/layout.height*100}%`,
      width:`${w/layout.width*100}%`,height:`${h/layout.height*100}%`});
    btn.addEventListener('click',()=>act(key));controls.append(btn);controlButtons.set(key,btn);
  });
  updateButtons();
}
function updateButtons() {
  for(const [key,btn] of controlButtons) {
    btn.disabled=state.spinning || state.presenting || (state.freeSpins>0 && !['sound','menu','settings'].includes(key));
    if(key==='auto'&&state.auto) btn.disabled=false;
    if(['auto','fast','sound'].includes(key)) btn.setAttribute('aria-pressed',String(
      key==='auto'?state.auto:key==='fast'?state.fast:state.sound));
  }
}
function resize() {
  if(!ready) return;
  if(mobile!==media.matches && !state.spinning && !state.presenting) {
    const target=media.matches?portraitLayout:desktopLayout;
    app.renderer.resize(target.width,target.height);
    createScene();
  }
  const ratio=layout.width/layout.height;
  const width=Math.min(innerWidth,innerHeight*ratio);
  stage.style.width=`${width}px`;stage.style.height=`${width/ratio}px`;
}
function animate(duration,fn) {
  return new Promise(resolve=>{
    const start=performance.now();
    function frame(now) {
      const p=Math.min(1,(now-start)/duration);fn(p);
      if(p<1) requestAnimationFrame(frame);else resolve();
    }
    requestAnimationFrame(frame);
  });
}
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function roll(result) {
  const b=layout.grid,cw=b.w/5,ch=b.h/4;
  reelLayer.removeChildren().forEach(c=>c.destroy());
  const tasks=[];
  for(let col=0;col<5;col++) {
    const strip=new Container();reelLayer.addChild(strip);
    const count=12+col*2;
    for(let row=0;row<count+4;row++) {
      const name=row<4?state.grid[row*5+col]:row>=count?result[(row-count)*5+col]:pickSymbol();
      strip.addChild(makeSymbol(name,b.x+(col+.5)*cw,b.y+(row+.5)*ch));
    }
    tasks.push(animate((state.fast?380:730)+col*(state.fast?65:130),p=>{
      strip.y=-count*ch*(1-Math.pow(1-p,3));
    }).then(()=>sounds.play('stop')));
  }
  await Promise.all(tasks);sounds.stopReels();renderGrid(result);
}
async function dropGrid(result,origins) {
  renderGrid(result);
  const symbols=[...reelLayer.children],ch=layout.grid.h/4;
  const targets=symbols.map(s=>s.y);
  await animate(state.fast?220:370,p=>{
    const ease=1-Math.pow(1-p,3);
    symbols.forEach((s,i)=>{s.y=targets[i]+origins[i]*ch*(1-ease);});
  });
}
function highlight(cells) {
  const b=layout.grid,cw=b.w/5,ch=b.h/4;
  glow.clear();
  cells.forEach(i=>{
    const x=b.x+(i%5)*cw,y=b.y+Math.floor(i/5)*ch;
    glow.roundRect(x+1,y+1,cw-2,ch-2,9).fill({color:0xffb900,alpha:.24})
      .stroke({color:0xffa900,width:6,alpha:.98});
    glow.roundRect(x+7,y+7,cw-14,ch-14,6).fill({color:0xfff7b0,alpha:.12})
      .stroke({color:0xfff6bd,width:2,alpha:.95});
  });
}
async function breakWinningSymbols(cells) {
  const symbols=[...reelLayer.children];
  const pieces=[];
  const duration=state.fast?230:340;
  sounds.play('break');
  await animate(duration,p=>{
    const pulse=.5+.5*Math.sin(p*Math.PI*6);
    highlight(cells);
    glow.alpha=.82+.18*pulse;
    for(const i of cells) {
      const symbol=symbols[i];
      if(!symbol) continue;
      const shake=(1-p)*Math.sin(p*52+i*1.7)*(state.fast?2:3);
      symbol.x=layout.grid.x+(i%5+.5)*layout.grid.w/5+shake;
      symbol.rotation=shake*.003;
      if(p>.68) {
        const shatter=(p-.68)/.32;
        symbol.scale.set(Math.max(.04,1-shatter*.96));
        symbol.alpha=Math.max(0,1-shatter*1.15);
      }
    }
  });
  const b=layout.grid,cw=b.w/5,ch=b.h/4;
  const debris=new Container();scene.addChild(debris);
  for(const index of cells) {
    const cx=b.x+(index%5+.5)*cw,cy=b.y+(Math.floor(index/5)+.5)*ch;
    for(let n=0;n<7;n++) {
      const angle=(n/7)*Math.PI*2+(index%3)*.2;
      const size=3+(n%3)*1.3;
      const shard=new Graphics().poly([-size,0,0,-size,size,0,0,size])
        .fill(n%2?0xffdf45:0xfff4b0).stroke({color:0xb77909,width:1});
      shard.position.set(cx,cy);debris.addChild(shard);
      pieces.push({shard,cx,cy,angle,distance:16+(n%3)*7,spin:(n%2?1:-1)*.18});
    }
  }
  try {
    await animate(state.fast?180:260,p=>{
      pieces.forEach(({shard,cx,cy,angle,distance,spin})=>{
        const travel=1-Math.pow(1-p,2);
        shard.x=cx+Math.cos(angle)*distance*travel;
        shard.y=cy+Math.sin(angle)*distance*travel+14*p*p;
        shard.rotation=spin*p*5;shard.alpha=1-p;shard.scale.set(1-p*.45);
      });
    });
  } finally {
    debris.removeFromParent();debris.destroy({children:true});
  }
}
// Center-stage reveal shown after the total payout is known.
async function showBanner(title, subtitle, cue) {
  state.presenting=true;updateButtons();
  const b=layout.grid;
  const banner=new Container();
  banner.position.set(b.x+b.w/2,b.y+b.h/2);
  scene.addChild(banner);
  banner.eventMode='none';
  const w=mobile?270:422,h=mobile?76:106;
  const frame=new Graphics();
  const outline=[-w/2-20,0,-w/2+5,-h/2,w/2-5,-h/2,w/2+20,0,w/2-5,h/2,-w/2+5,h/2];
  frame.poly(outline.map((v,i)=>i%2?v+6:v)).fill({color:0x000000,alpha:.55});
  frame.poly(outline).fill(0xd9a619).stroke({color:0xffe675,width:2});
  frame.poly([-w/2-10,0,-w/2+11,-h/2+5,w/2-11,-h/2+5,w/2+10,0,w/2-11,h/2-5,-w/2+11,h/2-5])
    .fill(0x073c2b).stroke({color:0x71500b,width:2});
  frame.roundRect(-w/2+22,-h/2+12,w-44,5,2).fill({color:0x6df5a1,alpha:.5});
  banner.addChild(frame);
  const shadow=addText(banner,title,2,mobile?-10:-13,mobile?23:34,'#382500');
  const heading=addText(banner,title,0,mobile?-12:-16,mobile?23:34,'#ffe05b');
  addText(banner,subtitle,0,mobile?17:24,mobile?16:23,'#e5ffdb');
  for(const x of [-w/2+21,w/2-21]) {
    const gem=new Graphics().poly([x-7,0,x,-10,x+7,0,x,10]).fill(0xffdb49)
      .stroke({color:0xfff4ab,width:1});
    banner.addChild(gem);
  }
  const sparks=[];
  for(let i=0;i<14;i++) {
    const a=i*Math.PI*2/14;
    const spark=new Graphics().poly([0,-6,2,-2,6,0,2,2,0,6,-2,2,-6,0,-2,-2])
      .fill(i%2?0xffdd46:0xffffff);
    banner.addChild(spark);sparks.push({spark,a});
  }
  sounds.play(cue);
  announcement.textContent=title+' '+subtitle;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    await animate(state.fast?700:1200,p=>{
      const enter=Math.min(1,p/.22), exit=Math.max(0,(p-.78)/.22);
      const back=1+2.70158*Math.pow(enter-1,3)+1.70158*Math.pow(enter-1,2);
      banner.scale.set(reduced?1:(.65+.35*back)*(1-.08*exit));
      banner.alpha=Math.min(1,p/.08)*(1-exit);
      sparks.forEach(({spark,a},i)=>{
        const travel=reduced?1:Math.min(1,p/.6);
        spark.position.set(Math.cos(a)*(190+travel*70),Math.sin(a)*(48+travel*42));
        spark.scale.set(reduced?.65:.55+.4*Math.sin(p*12+i));
        spark.alpha=(1-exit)*.85;
      });
    });
  } finally {
    banner.removeFromParent();banner.destroy({children:true});
    state.presenting=false;updateButtons();
  }
}
async function spin() {
  if(state.spinning || state.presenting || dialog.open) return;
  const free=state.freeSpins>0,cost=free?0:state.bet*(state.golden?1.25:1);
  if(state.balance<cost) {
    state.auto=false;state.status='LOW COINS ◆ RESET IN MENU';renderLabels();return;
  }
  state.spinning=true;state.balance=round(state.balance-cost);state.spinCount++;
  sounds.play('spin');
  if(free) state.freeSpins--;
  state.status=free?'FREE SPIN':'REELS IN MOTION';renderLabels();
  let multiplier=free?state.bonusMultiplier:1,total=0;
  try {
    const result=Array.from({length:20},()=>pickSymbol(state.golden&&!free));
    const triggered=!free&&result.filter(s=>s==='trophy').length>=3;
    await roll(result);state.grid=result;
    for(let step=0;step<6;step++) {
      const wins=findWins(state.grid);
      if(!wins.length) break;
      const payout=round(wins.reduce((n,w)=>n+w.value,0)*state.bet*multiplier);
      total=round(total+payout);
      const cells=[...new Set(wins.flatMap(w=>w.cells))];
      state.status=`CASCADE ×${multiplier} ◆ +${money(payout)}`;renderLabels();highlight(cells);
      await wait(state.fast?170:340);
      await breakWinningSymbols(cells);glow.clear();
      const next=cascade(state.grid,cells,state.golden&&!free);state.grid=next.grid;
      await dropGrid(next.grid,next.origins);
      multiplier=Math.min(32,multiplier*2);
    }
    state.balance=round(state.balance+total);
    if(free) state.bonusMultiplier=multiplier;
    state.status=total?`TOUCHDOWN! ◆ +${money(total)}`:'NO WIN ◆ TRY AGAIN';
    announcement.textContent=state.status;
    if(total) await showBanner(total>=state.bet*25?'BIG WIN':'WINNER!', '+'+money(total)+' COINS','win');
    if(triggered) await startBonus();
  } finally {
    state.spinning=false;sounds.stopReels();glow.clear();renderLabels();resize();
  }
  if(state.freeSpins||state.auto) scheduleSpin();
}
function scheduleSpin() {
  clearTimeout(busyTimer);
  busyTimer=setTimeout(()=>{if((state.freeSpins||state.auto)&&!dialog.open) void spin();},state.fast?350:850);
}
async function startBonus() {
  state.freeSpins=7;state.bonusMultiplier=1;state.auto=false;
  state.status='BONUS ROUND ◆ 7 FREE SPINS';renderLabels();
  await showBanner('BONUS ROUND','7 FREE SPINS','bonus');
}
function openDialog(title,content,actions=[]) {
  clearTimeout(busyTimer);
  document.querySelector('#dialog-title').textContent=title;
  const body=document.querySelector('#dialog-content'),bar=document.querySelector('#dialog-actions');
  body.replaceChildren();bar.replaceChildren();
  if(typeof content==='string') {const p=document.createElement('p');p.textContent=content;body.append(p);}
  else body.append(content);
  for(const action of [...actions,{label:'Close'}]) {
    const button=document.createElement('button');button.textContent=action.label;
    button.disabled=!!action.disabled;
    button.addEventListener('click',()=>{dialog.close();action.run?.();});bar.append(button);
  }
  dialog.showModal();
}
dialog.addEventListener('close',()=>{if(!state.presenting && (state.freeSpins||state.auto)) scheduleSpin();});
function showBet() {
  const body=document.createElement('div');
  const p=document.createElement('p');p.textContent='Choose your demo coin bet.';body.append(p);
  const options=document.createElement('div');options.className='bet-options';body.append(options);
  for(const bet of [.5,1,2,3,5,10]) {
    const btn=document.createElement('button');btn.textContent=money(bet);
    btn.setAttribute('aria-pressed',String(state.bet===bet));
    btn.onclick=()=>{state.bet=bet;dialog.close();renderLabels();};options.append(btn);
  }
  openDialog('BET SETTINGS',body,[
    {label:state.golden?'Golden bet: ON':'Golden bet: OFF',run:()=>{
      state.golden=!state.golden;state.status=state.golden?'GOLDEN BET ◆ 1.25× COST':'DEMO PLAY ◆ NO CASH VALUE';renderLabels();
    }}
  ]);
}
function act(key) {
  if(key==='auto'&&state.auto) {state.auto=false;clearTimeout(busyTimer);renderLabels();return;}
  if(state.spinning||state.presenting||dialog.open) return;
  if(key!=='sound' && key!=='spin') sounds.play('click');
  switch(key) {
    case 'bet-minus': state.bet=Math.max(.5,round(state.bet-.5));renderLabels();break;
    case 'bet-plus': state.bet=Math.min(10,round(state.bet+.5));renderLabels();break;
    case 'spin': void spin();break;
    case 'auto': state.auto=true;renderLabels();scheduleSpin();break;
    case 'fast': state.fast=!state.fast;renderLabels();break;
    case 'sound':
      if(!sounds.available) {
        openDialog('SOUND','No sound files are installed. Add action sounds using the sounds manifest to enable audio.');
      } else {
        state.sound=sounds.toggle();sounds.play('click');renderLabels();
      }
      break;
    case 'bet': case 'settings': if(!state.freeSpins) showBet();break;
    case 'bonus': {
      if(state.freeSpins) break;
      const cost=round(state.bet*50);
      openDialog('BONUS ROUND',`Three or more trophies trigger 7 free spins. Buy 7 free spins for ${money(cost)} demo coins. Cascades double the multiplier.`,
        [{label:'Buy bonus',disabled:state.balance<cost,run:async()=>{
          state.balance=round(state.balance-cost);await startBonus();scheduleSpin();
        }}]);break;
    }
    case 'menu':
      openDialog('GAME MENU','Match 3 or more symbols from the left on any of 20 paylines. Three, four and five matches pay 3×, 8× and 25×. Quarterbacks are wild. Trophies trigger free spins. Demo coins have no cash value.',[
        {label:'Bet settings',disabled:!!state.freeSpins,run:()=>setTimeout(showBet,0)},
        {label:'Reset coins',disabled:!!state.freeSpins,run:()=>{
          state.balance=113.08;state.status='DEMO COINS RESET';renderLabels();
        }}
      ]);break;
  }
}
async function init() {
  mobile=media.matches;layout=mobile?portraitLayout:desktopLayout;
  updateLoading(4,'Preparing game renderer...');
  await app.init({width:1132,height:675,backgroundAlpha:0,antialias:true,
    resolution:Math.min(devicePixelRatio||1,2),autoDensity:true,preference:'webgl'});
  updateLoading(8,'Loading game assets...');
  document.querySelector('#canvas-host').append(app.canvas);
  const files=[...SYMBOLS,'desktop','mobile-cabinet'];
  textures={};
  let assetsLoaded=0;
  await Promise.all(files.map(async name=>{
    textures[name]=await Assets.load(`/assets/${name}.${name==='portrait-bg'?'jpg':'png'}`);
    assetsLoaded++;
    updateLoading(8+Math.round(72*assetsLoaded/files.length),`Loading game assets... ${assetsLoaded}/${files.length}`);
  }));
  updateLoading(84,'Preparing animations...');
  spineSymbols=await loadSpineSymbols();
  updateLoading(92,'Loading sounds...');
  await sounds.load();
  if(sounds.available) {sounds.enabled=true;state.sound=true;}
  app.renderer.resize(layout.width,layout.height);
  createScene();ready=true;resize();
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',e=>{
    if(e.code==='Space' && !e.repeat && !dialog.open && e.target===document.body) {e.preventDefault();void spin();}
  });
  await finishLoading();
}
init().catch(error=>{
  console.error(error);
  loader.classList.add('is-error');
  updateLoading(100,'Unable to load the game. Please refresh and try again.');
  loadingPercent.textContent='';
});
