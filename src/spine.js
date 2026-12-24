// Optional Spine exports. The supplied artwork contains no skeleton files.
import { Assets, Container } from 'pixi.js';

export async function loadSpineSymbols() {
  const response=await fetch('/assets/spine/manifest.json');
  if(!response.ok) return {};
  const manifest=await response.json();
  if(!Object.keys(manifest).length) return {};
  const { Spine }=await import('@esotericsoftware/spine-pixi-v8');
  const factories={};
  for(const [name,entry] of Object.entries(manifest)) {
    const skeleton=await Assets.load(entry.skeleton);
    const atlas=await Assets.load(entry.atlas);
    // Spine.from resolves the asset keys through Pixi's cache.
    factories[name]=()=>{
      const wrapper=new Container();
      const spine=Spine.from({skeleton:entry.skeleton,atlas:entry.atlas});
      if(entry.animation) spine.state.setAnimation(0,entry.animation,true);
      const bounds=spine.getLocalBounds();
      if(bounds.width>0 && bounds.height>0) {
        spine.pivot.set(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
        spine.scale.set(Math.min(60/bounds.width,60/bounds.height));
      }
      wrapper.addChild(spine);
      return wrapper;
    };
  }
  return factories;
}
