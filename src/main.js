import { Application, Assets, Container, Graphics, Sprite, Text, Rectangle } from 'pixi.js';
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
const desktopLayout = {
  width:1132,height:675, grid:{x:272,y:185,w:600,h:272},
  buttons:{
    bonus:[34,249,112,112],auto:[1025,94,49,49],spin:[1000,175,99,98],
    fast:[1025,288,49,49],sound:[1025,370,49,49],menu:[1025,452,49,49],
    bet:[430,494,288,34],settings:[1062,621,47,47]
  }
};
const portraitLayout = {
  width:800,height:930, grid:{x:98,y:201,w:600,h:272},
  buttons:{
    bonus:[46,581,108,108],spin:[338,565,124,124],settings:[646,581,108,108],
    auto:[205,723,82,82],fast:[359,723,82,82],sound:[513,723,82,82],
    menu:[671,723,82,82],bet:[257,508,286,38]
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
    background=sprite('portrait-bg');background.width=800;background.height=930;scene.addChild(background);
    const cabinet=sprite('cabinet');cabinet.position.set(2,70);scene.addChild(cabinet);
    circleControl(scene,100,635,53,'★','TAKE BONUS');
    circleControl(scene,400,627,60,'↻','SPIN',true);
    circleControl(scene,700,635,53,'⚙','SETTINGS');
    circleControl(scene,246,764,40,'↻','AUTO');
    circleControl(scene,400,764,40,'ϟ','FAST');
    circleControl(scene,554,764,40,'♫','SOUND');
    circleControl(scene,712,764,40,'☰','MENU');
    const panel=new Graphics().roundRect(257,508,286,38,11).fill(0x071c25).stroke({color:0xd6ab21,width:2});
    scene.addChild(panel);
    const footer=new Graphics().rect(0,860,800,70).fill(0x071b20).rect(0,860,800,2).fill(0xe6bc2c);
    scene.addChild(footer);
    addText(scene,'COINS',25,875,15,'#b6d5c3',0);
    addText(scene,'PLAY',775,875,15,'#b6d5c3',1);
  }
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
  const s=sprite(name);s.anchor.set(.5);s.width=60;s.height=60;s.position.set(x,y);return s;
}
function renderGrid(grid) {
  reelLayer.removeChildren().forEach(c=>c.destroy({children:true}));
  const b=layout.grid,cw=b.w/5,ch=b.h/4;
  grid.forEach((name,i)=>reelLayer.addChild(makeSymbol(name,b.x+(i%5+.5)*cw,b.y+(Math.floor(i/5)+.5)*ch)));
}
function renderLabels() {
  labels.removeChildren().forEach(c=>c.destroy());
  if(!mobile) {
    addText(labels,money(state.balance),75,651,23,'#ffda00',0);
    addText(labels,money(state.bet),1042,651,23,'#ffda00',1);
    addText(labels,state.status,574,645,10,'#c5e3d0');
    addText(labels,state.golden?'GOLDEN BET':state.freeSpins?`FREE SPINS  ◆  ${state.freeSpins}`:'PLACE YOUR BET',574,511,12,'#ffda00');
  } else {
    addText(labels,money(state.balance),25,900,24,'#ffda00',0);
    addText(labels,money(state.bet),775,900,24,'#ffda00',1);
    addText(labels,state.status,400,842,15,'#c5e3d0');
    addText(labels,state.golden?'GOLDEN BET':state.freeSpins?`FREE SPINS ◆ ${state.freeSpins}`:'PLACE YOUR BET',400,527,17,'#ffda00');
  }
  if(!state.sound) {
    const [x,y,r]=mobile?[554,764,38]:[1049.5,394.5,22];
    const muted=new Graphics().circle(x,y,r).fill(0x07552f)
      .stroke({color:0xd8ad24,width:2});
    labels.addChild(muted);
    addText(labels,'×',x,y,mobile?40:27,'#ffe244');
  }
  updateButtons();
}
const names = {bonus:'Take bonus',auto:'Toggle autoplay',spin:'Spin reels',fast:'Toggle fast spin',
  sound:'Toggle sound',menu:'Open game menu',bet:'Change bet',settings:'Open bet and game settings'};
function makeControls() {
  controls.replaceChildren();controlButtons.clear();
  Object.entries(layout.buttons).forEach(([key,[x,y,w,h]])=>{
    const btn=document.createElement('button');
    btn.className='game-control'+(['bet'].includes(key)?' pill':'');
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
  cells.forEach(i=>glow.roundRect(b.x+(i%5)*cw+3,b.y+Math.floor(i/5)*ch+3,cw-6,ch-6,7)
    .fill({color:0xffd631,alpha:.22}).stroke({color:0xffad00,width:3,alpha:.9}));
}
// Center-stage reveal shown after the total payout is known.
async function showBanner(title, subtitle, cue) {
  state.presenting=true;updateButtons();
  const b=layout.grid;
  const banner=new Container();
  banner.position.set(b.x+b.w/2,b.y+b.h/2);
  scene.addChild(banner);
  banner.eventMode='none';
  const w=422,h=106;
  const frame=new Graphics();
  const outline=[-w/2-20,0,-w/2+5,-h/2,w/2-5,-h/2,w/2+20,0,w/2-5,h/2,-w/2+5,h/2];
  frame.poly(outline.map((v,i)=>i%2?v+6:v)).fill({color:0x000000,alpha:.55});
  frame.poly(outline).fill(0xd9a619).stroke({color:0xffe675,width:2});
  frame.poly([-w/2-10,0,-w/2+11,-h/2+5,w/2-11,-h/2+5,w/2+10,0,w/2-11,h/2-5,-w/2+11,h/2-5])
    .fill(0x073c2b).stroke({color:0x71500b,width:2});
  frame.roundRect(-w/2+22,-h/2+12,w-44,5,2).fill({color:0x6df5a1,alpha:.5});
  banner.addChild(frame);
  const shadow=addText(banner,title,2,-13,34,'#382500');
  const heading=addText(banner,title,0,-16,34,'#ffe05b');
  addText(banner,subtitle,0,24,23,'#e5ffdb');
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
      await wait(state.fast?220:500);glow.clear();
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
  await app.init({width:1132,height:675,backgroundAlpha:0,antialias:true,
    resolution:Math.min(devicePixelRatio||1,2),autoDensity:true,preference:'webgl'});
  document.querySelector('#canvas-host').append(app.canvas);
  const files=[...SYMBOLS,'desktop','cabinet','portrait-bg'];
  textures={};
  await Promise.all(files.map(async name=>{
    textures[name]=await Assets.load(`/assets/${name}.${name==='portrait-bg'?'jpg':'png'}`);
  }));
  spineSymbols=await loadSpineSymbols();
  await sounds.load();
  if(sounds.available) {sounds.enabled=true;state.sound=true;}
  app.renderer.resize(layout.width,layout.height);
  createScene();ready=true;resize();
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',e=>{
    if(e.code==='Space' && !e.repeat && !dialog.open && e.target===document.body) {e.preventDefault();void spin();}
  });
}
init().catch(error=>{
  console.error(error);
  stage.textContent='Unable to load the game. Please refresh and try again.';
});
