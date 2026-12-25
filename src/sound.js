// Local sound effects, synchronized to game events.
export class GameSounds {
  constructor() {
    this.enabled=false;
    this.clips=new Map();
    this.active=new Set();
    this.reel=null;
    this.levels={click:.35,spin:.38,stop:.34,win:.48,bonus:.55,break:.52};
  }
  async load() {
    try {
      const response=await fetch('/assets/sounds/manifest.json');
      if(!response.ok) return;
      const manifest=await response.json();
      for(const [action,url] of Object.entries(manifest)) {
        if(typeof url!=='string') continue;
        this.clips.set(action,url);
        const preload=new Audio(url);
        preload.preload='auto';preload.load();
      }
    } catch { /* Audio is optional. */ }
  }
  get available() { return this.clips.size>0; }
  toggle() {
    this.enabled=this.available&&!this.enabled;
    if(!this.enabled) {
      this.stopReels(true);
      for(const audio of this.active) audio.pause();
      this.active.clear();
    }
    return this.enabled;
  }
  play(action) {
    if(action==='spin') {this.startReels();return;}
    const url=this.clips.get(action);
    if(!this.enabled||!url) return;
    // Avoid stacking long win and bonus effects over one another.
    if(action==='win'||action==='bonus') {
      for(const audio of this.active) {
        if(audio.dataset.action==='win'||audio.dataset.action==='bonus') {
          audio.pause();this.active.delete(audio);
        }
      }
    }
    const audio=new Audio(url);
    audio.dataset.action=action;
    audio.volume=this.levels[action]??.4;
    this.active.add(audio);
    const cleanup=()=>this.active.delete(audio);
    audio.addEventListener('ended',cleanup,{once:true});
    audio.addEventListener('error',cleanup,{once:true});
    void audio.play().catch(cleanup);
  }
  startReels() {
    this.stopReels(true);
    const url=this.clips.get('spin');
    if(!this.enabled||!url) return;
    const audio=new Audio(url);
    audio.loop=true;audio.volume=this.levels.spin;
    this.reel=audio;
    void audio.play().catch(()=>{if(this.reel===audio)this.reel=null;});
  }
  stopReels(immediate=false) {
    const audio=this.reel;
    if(!audio) return;
    this.reel=null;
    if(immediate) {audio.pause();return;}
    const initial=audio.volume;
    let step=0;
    const fade=setInterval(()=>{
      step++;
      audio.volume=Math.max(0,initial*(1-step/5));
      if(step>=5) {clearInterval(fade);audio.pause();}
    },20);
  }
}
